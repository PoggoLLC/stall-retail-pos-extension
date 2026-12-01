import {
  db,
  fulfillments,
  offline_id,
  orders,
  payments,
  register,
  session,
  taxes,
} from "@use-stall/host";
import type {
  FrontendFulfillmentMethodType,
  FrontendPaymentMethodType,
  HostChargeResult,
  UnifiedOrderType,
  UnifiedPaymentCollectionType,
} from "@use-stall/types";
import config from "../extension.json";
import type { Cart } from "../types";
import { hash } from "../lib/cart";
import { ids_of, sales } from "../lib/ledger";
import { build, fulfillment, line_items, tax_input } from "../lib/order";
import { discard, mutate } from "./carts";

export const find_order = async (cart_id: string) =>
  ((await db.orders.get(cart_id)) ??
    (await db.orders.filter((row) => row.metadata?.stall_offline_id === cart_id).first())) as
    | UnifiedOrderType
    | undefined;

export const payments_of = async (order: UnifiedOrderType | undefined, cart_id: string) =>
  (await db.payments.where("order_id").anyOf(ids_of(order, cart_id)).toArray()) as UnifiedPaymentCollectionType[];

export const locked = async (cart_id: string) => {
  const order = await find_order(cart_id);
  return !!order && sales(await payments_of(order, cart_id)).length > 0;
};

const context = () => {
  const location = session.location();
  const device = session.device();
  return {
    organization_id: String(location?.organization_id ?? ""),
    location_id: String(location?.id ?? ""),
    channel_id: String((location?.sales_channels as string[] | undefined)?.[0] ?? ""),
    device_id: device?.id ?? "",
    staff_id: session.user()?.id ?? "",
    version: config.version,
  };
};

export const quote = (cart: Cart) => taxes.calculate(tax_input(cart));

export const place = async (cart: Cart, method: FrontendFulfillmentMethodType | undefined) => {
  if (!cart.lines.length) throw new Error("The cart is empty");
  const existing = await find_order(cart.id);
  if (existing && sales(await payments_of(existing, cart.id)).length) return existing;

  const tax = await quote(cart);
  const items = line_items(cart, tax);
  const digest = await hash(items.map((item) => ({ variant_id: item.variant_id, quantity: Number(item.quantity) })));
  const order = build(cart, tax, digest, context(), existing);

  const saved = (existing ? await orders.update(existing.id, order) : await orders.create(order)) as UnifiedOrderType;
  const record = fulfillment(saved, cart, method);
  const current = await fulfillments.get(record.id);
  if (current) await fulfillments.update(record.id, record);
  else await fulfillments.create(record);

  await mutate((row) => (row.id === cart.id ? { ...row, ordered: true } : row));
  return saved;
};

export const abandon = async (cart: Cart) => {
  if (cart.ordered) {
    const order = await find_order(cart.id);
    if (order && sales(await payments_of(order, cart.id)).length) throw new Error("This cart has payments");
    if (order) await orders.delete(order.id).catch(() => undefined);
  }
  await discard(cart.id);
};

export type Charge = {
  order: UnifiedOrderType;
  method: FrontendPaymentMethodType;
  amount: number;
  phone: string;
  tendered: number;
  note: string;
};

export const offline = (method: FrontendPaymentMethodType) =>
  method.method.instant_clear && method.method.offline_support;

export const charge = (input: Charge) => {
  const cash = offline(input.method)
    ? { tendered: Math.max(input.tendered, input.amount), change: Math.max(input.tendered - input.amount, 0) }
    : { tendered: 0, change: 0 };
  return payments.charge({
    id: offline_id(),
    order_id: input.order.id,
    method: input.method.id,
    amount: input.amount,
    currency: input.order.currency,
    phone: input.phone,
    cash,
    note: input.note,
  });
};

export const record = async (
  result: HostChargeResult,
  method: FrontendPaymentMethodType,
  order: UnifiedOrderType,
) => {
  if (result.status !== "completed") return;
  await register
    .record({
      type: "sale",
      amount: Number(result.payment.amount?.value) || 0,
      cash: method.method.type === "cash",
      payment_method_id: method.id,
      payment_method_name: method.name,
      payment_id: result.payment.id,
      order_id: order.id,
      note: "",
    })
    .catch(() => undefined);
};

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new Error("Cancelled"));
    });
  });

export const poll = async (id: string, signal: AbortSignal, every = 4000, limit = 75) => {
  for (let attempt = 0; attempt < limit; attempt++) {
    await wait(every, signal);
    const result = await payments.verify(id).catch(() => undefined);
    if (result && result.status !== "pending" && result.status !== "otp") return result;
  }
  return undefined;
};

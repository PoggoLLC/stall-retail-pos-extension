import type {
  FrontendFulfillmentMethodType,
  HostTaxInput,
  HostTaxResult,
  UnifiedFulfillmentType,
  UnifiedLineItemType,
  UnifiedOrderType,
} from "@use-stall/types";
import type { Cart } from "../types";
import { ADDRESS } from "./cart";
import { round } from "./money";

export type Context = {
  organization_id: string;
  location_id: string;
  channel_id: string;
  device_id: string;
  staff_id: string;
  version: string;
};

export const tax_input = (cart: Cart): HostTaxInput => ({
  lines: cart.lines.map((line) => ({
    id: line.id,
    price: line.price,
    quantity: line.quantity,
    tax_class: line.tax_class,
    taxable: line.taxable,
    custom_rate: line.custom_rate,
  })),
  fulfillment_cost: cart.delivery.cost,
});

export const line_items = (cart: Cart, tax: HostTaxResult): UnifiedLineItemType[] =>
  cart.lines.map((line) => {
    const result = tax.lines.find((item) => item.id === line.id);
    const subtotal = result ? result.subtotal : round(line.price * line.quantity);
    const amount = result ? result.tax : 0;
    return {
      id: line.id,
      product_id: line.product_id,
      variant_id: line.variant_id,
      price_id: line.price_id,
      sku: line.sku,
      title: line.variant ? `${line.title} - ${line.variant}` : line.title,
      thumbnail: line.thumbnail,
      quantity: line.quantity,
      price: line.price,
      original_price: line.original_price,
      on_sale: line.on_sale,
      cost_price: 0,
      original_total: round(line.original_price * line.quantity),
      subtotal,
      total: result ? result.total : subtotal,
      tax: amount,
      tax_lines: result ? result.tax_lines : [],
      discount: 0,
      discounts: [],
      weight: "",
      metadata: line.note ? { note: line.note } : {},
    };
  });

export const build = (
  cart: Cart,
  tax: HostTaxResult,
  hash: string,
  context: Context,
  existing: UnifiedOrderType | undefined,
): UnifiedOrderType => {
  const now = new Date().toISOString();
  const created = existing?.created_at || cart.created_at;
  return {
    ...(existing ?? ({} as UnifiedOrderType)),
    id: existing?.id ?? cart.id,
    location_id: context.location_id,
    organization_id: context.organization_id,
    channel_id: context.channel_id,
    sales_channel: context.channel_id,
    device_id: context.device_id,
    staff_id: context.staff_id,
    order_number: existing?.order_number ?? "",
    status: existing?.status ?? "pending",
    created_at: created,
    updated_at: now,
    origin: { name: "flex", id: context.device_id, version: context.version },
    checkout_token: existing?.checkout_token ?? "",
    customer_id: cart.customer.id,
    customer_note: cart.note,
    billing: existing?.billing ?? ADDRESS,
    shipping_address: cart.delivery.method_id ? cart.delivery.address : ADDRESS,
    line_items: line_items(cart, tax),
    currency: cart.currency,
    payment: existing?.payment ?? {
      total_amount: 0,
      balance: tax.total,
      tip_amount: 0,
      overcharge_amount: 0,
      currency: cart.currency,
      date: Date.now(),
      timestamp: now,
      payments: [],
      status: "pending",
    },
    subtotal: tax.subtotal,
    tax: tax.tax,
    tax_lines: tax.tax_lines,
    total: tax.total,
    discount: 0,
    discounts: [],
    shipping: tax.shipping,
    fulfillment: existing?.fulfillment ?? {
      status: "pending",
      fulfillments: [],
      method: "",
      provider: "",
      quote: "",
    },
    refunds: existing?.refunds ?? [],
    metadata: {
      ...(existing?.metadata ?? {}),
      stall_offline_id: cart.id,
      stall_offline_created_at: created,
      stall_offline_updated_at: now,
      stall_offline_deleted_at: "",
      cart_hash: hash,
    },
  };
};

export const fulfillment = (
  order: UnifiedOrderType,
  cart: Cart,
  method: FrontendFulfillmentMethodType | undefined,
): UnifiedFulfillmentType => {
  const now = new Date().toISOString();
  const id = `${order.id}-fulfillment`;
  return {
    id,
    order_id: order.id,
    sales_channel: order.sales_channel,
    tracking_number: "",
    method: method?.method.id ?? "pickup",
    provider: method?.provider.id ?? "",
    config_id: method?.provider.config_id ?? "",
    status: "pending",
    created_at: now,
    updated_at: now,
    delivered_at: "",
    line_items: order.line_items.map((item) => ({
      id: item.id,
      variant_id: item.variant_id,
      sku: item.sku,
      name: item.title,
      quantity: Number(item.quantity),
      amount: Number(item.total),
      weight: 0,
      weight_unit: "kg",
      dimensions: { length: 0, width: 0, height: 0, unit: "cm" },
    })),
    shipment: {
      id: "",
      quote_id: cart.delivery.quote_id,
      carrier: "",
      service_code: "",
      service_name: "",
      label_url: "",
      tracking_url: "",
      booked_at: "",
    },
    events: [],
    fees: { subtotal: cart.delivery.cost, total: cart.delivery.cost, currency: cart.currency },
    address: { destination: cart.delivery.address, departure: ADDRESS },
    metadata: {
      stall_offline_id: id,
      stall_offline_created_at: now,
      stall_offline_updated_at: now,
      stall_offline_deleted_at: "",
      quote: cart.delivery.quote_id,
    },
  };
};

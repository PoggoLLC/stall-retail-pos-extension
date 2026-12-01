import React from "react";
import { db, session, useLiveQuery } from "@use-stall/host";
import { Button } from "@use-stall/ui";
import { StArrowBack } from "@use-stall/icons";
import type {
  FrontendFulfillmentMethodType,
  FrontendPaymentMethodType,
  HostChargeResult,
  RuntimeProps,
  UnifiedOrderType,
  UnifiedPaymentCollectionType,
} from "@use-stall/types";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { CENT, num, round } from "../../lib/money";
import { paid_of, sales } from "../../lib/ledger";
import { next_share, progress } from "../../lib/split";
import { discard, useCart } from "../../data/carts";
import { charge, find_order, offline, payments_of, place, record } from "../../data/checkout";
import { useTotals } from "../../data/totals";
import Review from "./review";
import { Cash, Done, Otp, Phone, Pick, Wait } from "./steps";

const MotionButton = motion.create(Button);

const variants = {
  initial: { opacity: 0, x: 16 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 16 },
};

type Step =
  | { kind: "review" }
  | { kind: "pay" }
  | { kind: "cash"; method: FrontendPaymentMethodType }
  | { kind: "phone"; method: FrontendPaymentMethodType }
  | { kind: "otp"; method: FrontendPaymentMethodType; id: string }
  | { kind: "wait"; method: FrontendPaymentMethodType; id: string; link: string }
  | { kind: "done" };

const SELL = "/extensions/retail-pos/sell";

const message = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

const CheckoutPage = ({ base_currency }: RuntimeProps) => {
  const navigate = useNavigate();
  const cart = useCart();
  const totals = useTotals(cart ?? undefined);
  const [step, set_step] = React.useState<Step | null>(null);
  const [busy, set_busy] = React.useState(false);
  const [change, set_change] = React.useState(0);
  const [amount_due, set_amount] = React.useState(0);

  const data = useLiveQuery(
    async () => {
      if (!cart) return null;
      const order = cart.ordered ? await find_order(cart.id) : undefined;
      const [rows, methods, delivery] = await Promise.all([
        payments_of(order, cart.id),
        db.payment_methods.toArray(),
        db.fulfillment_methods.toArray(),
      ]);
      return {
        order,
        payments: rows as UnifiedPaymentCollectionType[],
        methods: methods as FrontendPaymentMethodType[],
        delivery: (delivery as FrontendFulfillmentMethodType[]).filter((item) => item.method.type !== "pickup"),
      };
    },
    [cart?.id, cart?.ordered],
  );

  const currency = cart?.currency || session.currency() || base_currency;
  const order = data?.order;
  const total = order ? num(order.total) : totals.total;
  const paid = paid_of(order, data?.payments ?? [], session.rates(), session.currency());
  const due = round(Math.max(total - paid, 0));
  const started = sales(data?.payments ?? []).length > 0;
  const split = cart?.split ?? { mode: "none" as const, ways: 2, amounts: [] };
  const amount = next_share(split, total, paid);
  const methods = (data?.methods ?? []).filter(
    (item) => !item.method.currencies?.length || item.method.currencies.includes(currency),
  );

  React.useEffect(() => {
    if (!data || step) return;
    if (order && started && due <= CENT) set_step({ kind: "done" });
    else if (order && started) set_step({ kind: "pay" });
    else set_step({ kind: "review" });
  }, [data, step]);

  React.useEffect(() => {
    if (!step || step.kind === "done" || !order || !started || due > CENT) return;
    set_step({ kind: "done" });
  }, [due, started, order?.id]);

  if (cart === null || (cart && !cart.lines.length && step?.kind !== "done"))
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-5 text-center">
        <p className="text-sm text-muted-foreground">There's nothing to check out.</p>
        <Button onClick={() => navigate(SELL)}>Back to sell</Button>
      </div>
    );

  if (cart === undefined || !data || !step)
    return <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Loading…</div>;

  const proceed = async () => {
    const method = data?.delivery.find((item) => item.id === cart.delivery.method_id);
    set_busy(true);
    try {
      await place(cart, method);
      set_step({ kind: "pay" });
    } catch (error) {
      toast.error(message(error, "Couldn't save the order"));
    } finally {
      set_busy(false);
    }
  };

  const settle = async (result: HostChargeResult, method: FrontendPaymentMethodType, current: UnifiedOrderType) => {
    if (result.status === "completed") {
      await record(result, method, current);
      const left = round(due - num(result.payment.amount?.value));
      if (left > CENT) {
        toast.success(`Paid. ${left.toFixed(2)} ${currency} left`);
        set_step({ kind: "pay" });
      } else set_step({ kind: "done" });
      return;
    }
    if (result.status === "otp") return set_step({ kind: "otp", method, id: result.payment.id });
    if (result.status === "pending")
      return set_step({ kind: "wait", method, id: result.payment.id, link: result.consumer_url });
    toast.error("The payment failed. Try again or use another method.");
    set_step({ kind: "pay" });
  };

  const take = async (method: FrontendPaymentMethodType, phone: string, tendered: number) => {
    const current = order ?? (await find_order(cart.id));
    if (!current) return toast.error("The order isn't saved yet");
    set_busy(true);
    try {
      set_amount(amount);
      const result = await charge({ order: current, method, amount, phone, tendered, note: "" });
      set_change(method.method.type === "cash" ? round(Math.max(tendered - amount, 0)) : 0);
      await settle(result, method, current);
    } catch (error) {
      toast.error(message(error, "The payment didn't go through"));
    } finally {
      set_busy(false);
    }
  };

  const pick = (method: FrontendPaymentMethodType) => {
    if (offline(method) && method.method.type === "cash") return set_step({ kind: "cash", method });
    if (method.method.type === "mobile_money") return set_step({ kind: "phone", method });
    void take(method, "", amount);
  };

  const after = (result: HostChargeResult) => {
    if (step.kind !== "otp" && step.kind !== "wait") return;
    const current = order;
    if (!current) return;
    void settle(result, step.method, current);
  };

  const finish = async () => {
    await discard(cart.id);
    navigate(SELL);
  };

  const back = () => {
    if (step.kind === "review" || step.kind === "done") return navigate(SELL);
    if (step.kind === "pay") return started ? navigate(SELL) : set_step({ kind: "review" });
    set_step({ kind: "pay" });
  };

  const title =
    step.kind === "review" ? "Checkout" : step.kind === "done" ? "Done" : step.kind === "pay" ? "Take payment" : "";

  return (
    <motion.div
      variants={variants}
      initial="initial"
      animate="animate"
      exit="exit"
      key="checkout"
      className="flex h-full w-full justify-center overflow-hidden overflow-y-auto p-5"
    >
      <div className="grid h-fit min-h-full w-full max-w-2xl content-start gap-4 pb-6">
        <div className="sticky -top-5 z-10 flex items-center gap-3 py-2 backdrop-blur-sm">
          {step.kind !== "done" && (
            <MotionButton layoutId="extension-runtime-back" variant="outline" size="icon" aria-label="Back" onClick={back} className="size-10">
              <StArrowBack size={18} color="currentColor" />
            </MotionButton>
          )}
          <h1 className="text-lg font-semibold">{title}</h1>
        </div>

        {step.kind === "review" && (
          <Review cart={cart} methods={data?.delivery ?? []} totals={totals} busy={busy} next={proceed} />
        )}
        {step.kind === "pay" && (
          <Pick
            methods={methods}
            currency={currency}
            amount={amount}
            due={due}
            total={total}
            paid={paid}
            parts={split.mode === "none" ? [] : progress(split, total, paid)}
            busy={busy}
            pick={pick}
          />
        )}
        {step.kind === "cash" && (
          <Cash
            amount={amount}
            currency={currency}
            busy={busy}
            back={() => set_step({ kind: "pay" })}
            submit={(tendered) => void take(step.method, "", tendered)}
          />
        )}
        {step.kind === "phone" && (
          <Phone
            amount={amount}
            currency={currency}
            busy={busy}
            back={() => set_step({ kind: "pay" })}
            submit={(phone) => void take(step.method, phone, amount)}
          />
        )}
        {step.kind === "otp" && <Otp id={step.id} back={() => set_step({ kind: "pay" })} settle={after} />}
        {step.kind === "wait" && (
          <Wait
            id={step.id}
            link={step.link}
            amount={amount_due}
            currency={currency}
            back={() => set_step({ kind: "pay" })}
            settle={after}
          />
        )}
        {step.kind === "done" && (
          <Done
            number={order?.order_number ?? ""}
            total={total}
            change={change}
            currency={currency}
            view={() => navigate(`/extensions/orders/order?id=${order?.id ?? cart.id}`)}
            again={finish}
          />
        )}
      </div>
    </motion.div>
  );
};

export default React.memo(CheckoutPage);

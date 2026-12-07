import React from "react";
import { host } from "@use-stall/extensions/host";
import { Button } from "@use-stall/ui";
import { StArrowBack } from "@use-stall/icons";
import type {
  FrontendFulfillmentMethodType,
  RuntimeProps,
  UnifiedOrderType,
  UnifiedPaymentCollectionType,
} from "@use-stall/types";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { CENT, money, num, round } from "../../lib/money";
import { paid_of, sales } from "../../lib/ledger";
import { discard, useCart } from "../../data/carts";
import { find_order, payments_of, place } from "../../data/checkout";
import { useTotals } from "../../data/totals";
import Review from "./review";

const { db, pay, session, useLiveQuery } = host;

const MotionButton = motion.create(Button);

const variants = {
  initial: { opacity: 0, x: 16 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 16 },
};

const SELL = "/extensions/retail-pos/sell";

const HOME = "/";

const message = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

const CheckoutPage = ({ base_currency }: RuntimeProps) => {
  const navigate = useNavigate();
  const cart = useCart();
  const totals = useTotals(cart ?? undefined);
  const [busy, set_busy] = React.useState(false);
  const leaving = React.useRef(false);

  const data = useLiveQuery(
    async () => {
      if (!cart) return null;
      const order = cart.ordered ? await find_order(cart.id) : undefined;
      const [rows, delivery] = await Promise.all([payments_of(order, cart.id), db.fulfillment_methods.toArray()]);
      return {
        order,
        payments: rows as UnifiedPaymentCollectionType[],
        delivery: (delivery as FrontendFulfillmentMethodType[]).filter((item) => item.method.type !== "pickup"),
      };
    },
    [cart?.id, cart?.ordered],
  );

  const currency = cart?.currency || session.active_currency() || base_currency;
  const order = data?.order;
  const total = order ? num(order.total) : totals.total;
  const paid = paid_of(order, data?.payments ?? [], session.rates(), session.currency());
  const due = round(Math.max(total - paid, 0));
  const started = sales(data?.payments ?? []).length > 0;
  const placed = !!order && cart?.ordered;

  if (cart === null || (cart && !cart.lines.length))
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-5 text-center">
        <p className="text-sm text-muted-foreground">There's nothing to check out.</p>
        <Button onClick={() => navigate(SELL)}>Back to sell</Button>
      </div>
    );

  if (cart === undefined || !data)
    return <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Loading…</div>;

  const collect = async (current: UnifiedOrderType, amount: number) => {
    const result = await pay({
      order_id: current.id,
      amount,
      currency: current.currency || currency,
      note: "",
      done: () => {
        leaving.current = true;
        navigate(HOME);
      },
    });
    if (result.status !== "completed") return;
    await discard(cart.id);
    if (!leaving.current) navigate(SELL);
  };

  const proceed = async () => {
    const method = data.delivery.find((item) => item.id === cart.delivery.method_id);
    set_busy(true);
    try {
      const saved = await place(cart, method);
      set_busy(false);
      await collect(saved, round(num(saved.total) - paid));
    } catch (error) {
      toast.error(message(error, "Couldn't save the order"));
      set_busy(false);
    }
  };

  const resume = () => {
    if (!order) return;
    collect(order, due).catch((error) => toast.error(message(error, "Couldn't take payment")));
  };

  const finish = async () => {
    await discard(cart.id);
    navigate(SELL);
  };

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
          <MotionButton
            layoutId="extension-runtime-back"
            variant="outline"
            size="icon"
            aria-label="Back"
            onClick={() => navigate(SELL)}
            className="size-10"
          >
            <StArrowBack size={18} color="currentColor" />
          </MotionButton>
          <h1 className="text-lg font-semibold">{placed && started ? "Take payment" : "Checkout"}</h1>
        </div>

        {placed && started ? (
          <section className="grid justify-items-center gap-2 rounded-2xl border border-border bg-background p-8 text-center">
            <p className="text-sm text-muted-foreground">{due > CENT ? "Amount due" : "Paid in full"}</p>
            <p className="text-4xl font-semibold tabular-nums">{money(due > CENT ? due : total, currency)}</p>
            <p className="text-sm text-muted-foreground tabular-nums">
              Paid {money(paid, currency)} of {money(total, currency)}
            </p>
            <Button size="lg" className="mt-4 w-full max-w-xs" onClick={due > CENT ? resume : finish}>
              {due > CENT ? "Take payment" : "New sale"}
            </Button>
          </section>
        ) : (
          <Review cart={cart} methods={data.delivery} totals={totals} busy={busy} next={proceed} />
        )}
      </div>
    </motion.div>
  );
};

export default React.memo(CheckoutPage);

import React from "react";
import { motion } from "framer-motion";
import { orders } from "@use-stall/core";
import { useLiveQuery } from "dexie-react-hooks";
import { local_db } from "@use-stall/core";
import type { RuntimeProps, UnifiedOrderType } from "@use-stall/types";
import { useNavigate, useSearchParams } from "react-router-dom";
import { format_currency, safe_to_string } from "../../utils";

const page_transition_variants = {
  initial: { opacity: 0, x: 16 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 16 },
};

const CheckoutPage = ({ stall, base_currency }: RuntimeProps) => {
  const navigate = useNavigate();
  const [search_params] = useSearchParams();
  const order_id = search_params.get("order_id") ?? "";

  const order = useLiveQuery(
    () => (order_id ? local_db.orders.get(order_id as never) : Promise.resolve(undefined)),
    [order_id],
  ) as UnifiedOrderType | undefined;

  const [loading, set_loading] = React.useState(false);
  const [error_message, set_error_message] = React.useState<string | null>(null);

  const handle_complete = async () => {
    if (!order) return;

    set_loading(true);
    set_error_message(null);

    try {
      await orders.update({
        sdk: stall,
        id: order.id,
        data: {
          status: "completed",
          updated_at: new Date().toISOString(),
        },
      });

      navigate(`/extensions/orders/order?id=${order.id}`);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to complete checkout";
      set_error_message(message);
    } finally {
      set_loading(false);
    }
  };

  return (
    <motion.div
      variants={page_transition_variants}
      initial="initial"
      animate="animate"
      exit="exit"
      key="checkout"
      className="h-full w-full overflow-hidden overflow-y-auto p-5 flex justify-center"
    >
      <div className="w-full max-w-3xl min-h-full h-fit pb-6 grid gap-4">
        <div className="sticky -top-5 z-10 backdrop-blur-sm py-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="h-9 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted"
          >
            Back
          </button>
        </div>

        <section className="rounded-xl border border-border bg-background p-4">
          <h1 className="text-lg font-semibold">Checkout</h1>
          {order ? (
            <div className="mt-3 grid gap-2 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">Order</span>
                <span className="font-medium">#{safe_to_string(order.order_number)}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">Status</span>
                <span className="font-medium">{safe_to_string(order.status)}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">Total</span>
                <span className="font-semibold">
                  {format_currency(order.total, order.currency || base_currency || "USD")}
                </span>
              </div>

              {error_message && <p className="text-sm text-destructive">{error_message}</p>}

              <button
                type="button"
                onClick={handle_complete}
                disabled={loading}
                className="mt-2 h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-70"
              >
                {loading ? "Completing..." : "Complete Checkout"}
              </button>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              No order selected for checkout.
            </p>
          )}
        </section>
      </div>
    </motion.div>
  );
};

export default React.memo(CheckoutPage);

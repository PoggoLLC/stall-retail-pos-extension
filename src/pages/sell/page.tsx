import React from "react";
import { motion } from "framer-motion";
import { useLiveQuery } from "dexie-react-hooks";
import { local_db } from "@use-stall/core";
import type { RuntimeProps, UnifiedOrderType } from "@use-stall/types";
import { useNavigate, useSearchParams } from "react-router-dom";
import { format_currency, safe_to_string, to_array } from "../../utils";

const page_transition_variants = {
  initial: { opacity: 0, x: 16 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 16 },
};

const SellPage = ({ base_currency }: RuntimeProps) => {
  const navigate = useNavigate();
  const [search_params] = useSearchParams();
  const parked_order_id = search_params.get("parked_order_id") ?? "";

  const parked_order = useLiveQuery(
    () =>
      parked_order_id
        ? local_db.orders.get(parked_order_id as never)
        : Promise.resolve(undefined),
    [parked_order_id],
  ) as UnifiedOrderType | undefined;

  const line_items = to_array<UnifiedOrderType["line_items"][number]>(
    parked_order?.line_items,
  );

  return (
    <motion.div
      variants={page_transition_variants}
      initial="initial"
      animate="animate"
      exit="exit"
      key="sell"
      className="h-full w-full overflow-hidden overflow-y-auto p-5 flex justify-center"
    >
      <div className="w-full max-w-5xl min-h-full h-fit pb-6 grid gap-4">
        <section className="rounded-xl border border-border bg-background p-4">
          <h1 className="text-xl font-semibold">Retail POS</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Sell workflow entrypoint for retail transactions.
          </p>
        </section>

        <section className="rounded-xl border border-border bg-background p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">Active Cart</h2>
            <button
              type="button"
              onClick={() =>
                navigate(
                  parked_order_id
                    ? `/extensions/retail-pos/checkout?order_id=${parked_order_id}`
                    : "/extensions/retail-pos/checkout",
                )
              }
              className="h-9 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground"
            >
              Go To Checkout
            </button>
          </div>

          {parked_order ? (
            <>
              <p className="mt-2 text-xs text-muted-foreground">
                Parked order: {safe_to_string(parked_order.order_number)}
              </p>

              <div className="mt-3 grid gap-2">
                {line_items.length > 0 ? (
                  line_items.map((item) => (
                    <div key={item.id} className="rounded-md border border-border p-3 text-sm">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-medium break-words">{safe_to_string(item.title)}</p>
                        <p className="text-xs text-muted-foreground">x{safe_to_string(item.quantity)}</p>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {format_currency(
                          item.total,
                          parked_order.currency || base_currency || "USD",
                        )}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground">No line items in parked order.</p>
                )}
              </div>
            </>
          ) : (
            <p className="mt-3 text-xs text-muted-foreground">
              No parked order loaded. Use Lookup to continue a parked order.
            </p>
          )}
        </section>
      </div>
    </motion.div>
  );
};

export default React.memo(SellPage);

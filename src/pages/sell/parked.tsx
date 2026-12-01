import React from "react";
import { Button } from "@use-stall/ui";
import { StInvoice2 } from "@use-stall/icons";
import { toast } from "sonner";
import { count, gross } from "../../lib/cart";
import { money } from "../../lib/money";
import { resume, useParked } from "../../data/carts";
import { abandon } from "../../data/checkout";
import Side from "../../components/side";

const when = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
};

export const ParkedSheet = ({ close }: { close: () => void }) => {
  const parked = useParked();
  const [removing, set_removing] = React.useState("");

  const open = async (id: string) => {
    try {
      await resume(id);
      close();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't resume this cart");
    }
  };

  const drop = async (id: string) => {
    const cart = parked.find((row) => row.id === id);
    if (!cart) return;
    try {
      await abandon(cart);
      set_removing("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't remove this cart");
    }
  };

  return (
    <Side open close={close} title="Parked" description="Carts kept on this device." footer={null}>
      {parked.length ? (
        <div className="grid gap-2">
          {parked.map((cart) => (
            <div key={cart.id} className="grid gap-3 rounded-xl border border-border p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{cart.customer.name || "Guest"}</p>
                  <p className="text-xs text-muted-foreground">
                    {count(cart)} items · {when(cart.parked_at)}
                  </p>
                  {cart.note && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{cart.note}</p>}
                </div>
                <p className="text-sm font-semibold tabular-nums">{money(gross(cart), cart.currency)}</p>
              </div>
              {removing === cart.id ? (
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" size="sm" onClick={() => set_removing("")}>
                    Keep
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => drop(cart.id)}>
                    Delete
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" size="sm" onClick={() => set_removing(cart.id)}>
                    Delete
                  </Button>
                  <Button size="sm" onClick={() => open(cart.id)}>
                    Resume
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground">
          <StInvoice2 size={28} color="currentColor" />
          <p className="text-sm">No parked carts</p>
        </div>
      )}
    </Side>
  );
};

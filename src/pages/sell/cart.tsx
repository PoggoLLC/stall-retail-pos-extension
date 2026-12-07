import React from "react";
import { host } from "@use-stall/extensions/host";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  ScrollArea,
  cn,
} from "@use-stall/ui";
import { StBasketAdd, StCancel, StNote, StUserAdd } from "@use-stall/icons";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import type { Cart } from "../../types";
import { reprice } from "../../lib/cart";
import { money } from "../../lib/money";
import { mutate, park, rate_of } from "../../data/carts";
import { abandon } from "../../data/checkout";
import { useTotals } from "../../data/totals";
import Thumb from "../../components/thumb";
import { useSell } from "../../state";

const { session } = host;

type Props = {
  cart: Cart | undefined;
  locked: boolean;
};

const CHECKOUT = "/extensions/retail-pos/checkout";

const Row = ({ label, value, strong }: { label: string; value: string; strong: boolean }) => (
  <div className={cn("flex items-center justify-between text-sm", strong ? "font-semibold" : "text-muted-foreground")}>
    <span>{label}</span>
    <span className="tabular-nums">{value}</span>
  </div>
);

const CartPanel = ({ cart, locked }: Props) => {
  const navigate = useNavigate();
  const open = useSell((state) => state.open);
  const totals = useTotals(cart);
  const [clearing, set_clearing] = React.useState(false);
  const lines = cart?.lines ?? [];
  const currency = cart?.currency || session.active_currency();
  const currencies = [session.currency(), ...Object.keys(session.rates())].filter(
    (code, index, list) => code && list.indexOf(code) === index,
  );

  const do_park = async () => {
    await park();
    toast.success("Cart parked");
  };

  const do_clear = async () => {
    if (cart) await abandon(cart);
    set_clearing(false);
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <button
        type="button"
        disabled={locked}
        onClick={() => open({ kind: "customer" })}
        className="flex h-14 shrink-0 items-center gap-3 rounded-xl border border-border px-3 text-left hover:bg-muted/60"
      >
        <div className="flex size-9 items-center justify-center rounded-full bg-muted">
          <StUserAdd size={18} color="currentColor" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{cart?.customer.name || "Guest"}</p>
          <p className="truncate text-xs text-muted-foreground">
            {cart?.customer.id ? cart.customer.email || cart.customer.phone || "Customer" : "Add a customer"}
          </p>
        </div>
        {cart?.customer.id && !locked && (
          <span
            role="button"
            aria-label="Remove customer"
            onClick={(event) => {
              event.stopPropagation();
              void mutate((row) => ({ ...row, customer: { id: "", name: "", email: "", phone: "" } }));
            }}
            className="flex size-8 items-center justify-center rounded-full hover:bg-muted"
          >
            <StCancel size={16} color="currentColor" />
          </span>
        )}
      </button>

      <ScrollArea className="min-h-0 flex-1">
        {lines.length ? (
          <div className="grid gap-1">
            {lines.map((line) => (
              <button
                key={line.id}
                type="button"
                disabled={locked}
                onClick={() => open({ kind: "line", id: line.id })}
                className="flex min-h-14 items-center gap-3 rounded-lg px-1 py-1.5 text-left hover:bg-muted/60"
              >
                <Thumb src={line.thumbnail} label={line.title} className="size-10" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{line.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[line.variant, line.kind === "custom" ? "Custom" : `× ${line.quantity}`, line.note]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-sm font-medium">{money(line.price * line.quantity, currency)}</p>
                  {line.on_sale && (
                    <p className="text-xs text-muted-foreground line-through">
                      {money(line.original_price * line.quantity, currency)}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 text-muted-foreground">
            <StBasketAdd size={28} color="currentColor" />
            <p className="text-sm">Tap a tile or scan to add items</p>
          </div>
        )}
      </ScrollArea>

      {cart?.note && (
        <button
          type="button"
          onClick={() => open({ kind: "note" })}
          className="flex shrink-0 items-start gap-2 rounded-lg bg-muted/60 px-3 py-2 text-left text-xs text-muted-foreground"
        >
          <StNote size={14} color="currentColor" />
          <span className="line-clamp-2">{cart.note}</span>
        </button>
      )}

      <div className="grid shrink-0 gap-1 border-t border-dashed border-border pt-3">
        <Row label="Subtotal" value={money(totals.subtotal, currency)} strong={false} />
        <Row label="Tax" value={totals.ready ? money(totals.tax, currency) : "…"} strong={false} />
        <Row label="Total" value={money(totals.total, currency)} strong />
      </div>

      {locked ? (
        <Button size="lg" className="h-12 shrink-0" onClick={() => navigate(CHECKOUT)}>
          Continue checkout
        </Button>
      ) : (
        <React.Fragment>
          {clearing ? (
            <div className="grid shrink-0 grid-cols-2 gap-2 rounded-xl border border-destructive/40 p-2">
              <p className="col-span-2 px-1 text-sm">Clear every item from this cart?</p>
              <Button variant="outline" size="sm" onClick={() => set_clearing(false)}>
                Keep
              </Button>
              <Button variant="destructive" size="sm" onClick={do_clear}>
                Clear
              </Button>
            </div>
          ) : (
            <div className="grid shrink-0 grid-cols-4 gap-2">
              <Button variant="outline" size="sm" onClick={() => open({ kind: "note" })}>
                Note
              </Button>
              <Button variant="outline" size="sm" disabled={!lines.length} onClick={do_park}>
                Park
              </Button>
              <Button variant="outline" size="sm" disabled={!lines.length} onClick={() => set_clearing(true)}>
                Clear
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" disabled={currencies.length < 2}>
                    {currency}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {currencies.map((code) => (
                    <DropdownMenuItem
                      key={code}
                      onSelect={() => void mutate((row) => reprice(row, code, rate_of(code)))}
                    >
                      {code}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
          <Button
            size="lg"
            className="h-12 shrink-0 text-base font-semibold"
            disabled={!lines.length}
            onClick={() => navigate(CHECKOUT)}
          >
            Charge {lines.length ? money(totals.total, currency) : ""}
          </Button>
        </React.Fragment>
      )}
    </div>
  );
};

export default CartPanel;

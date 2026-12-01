import React from "react";
import { fulfillments, session } from "@use-stall/host";
import { Button, Input, Label, cn } from "@use-stall/ui";
import { StAdd, StDeleteIcon2 } from "@use-stall/icons";
import type { FrontendFulfillmentMethodType, UnifiedFulfillmentQuote } from "@use-stall/types";
import { toast } from "sonner";
import type { Cart, Split } from "../../types";
import { ADDRESS, NO_DELIVERY } from "../../lib/cart";
import { money, round } from "../../lib/money";
import { shares } from "../../lib/split";
import { mutate } from "../../data/carts";

type Totals = { subtotal: number; tax: number; total: number; ready: boolean };

type Props = {
  cart: Cart;
  methods: FrontendFulfillmentMethodType[];
  totals: Totals;
  busy: boolean;
  next: () => void;
};

const Line = ({ label, value, strong }: { label: string; value: string; strong: boolean }) => (
  <div className={cn("flex justify-between text-sm", strong ? "text-base font-semibold" : "text-muted-foreground")}>
    <span>{label}</span>
    <span className="tabular-nums">{value}</span>
  </div>
);

const Choice = ({ active, title, sub, press }: { active: boolean; title: string; sub: string; press: () => void }) => (
  <button
    type="button"
    onClick={press}
    className={cn(
      "flex min-h-14 flex-col justify-center rounded-xl border px-3 py-2 text-left transition-colors",
      active ? "border-foreground bg-muted/60" : "border-border hover:bg-muted/40",
    )}
  >
    <span className="text-sm font-semibold">{title}</span>
    {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
  </button>
);

const set_split = (split: Split) => mutate((row) => ({ ...row, split }));

const Review = ({ cart, methods, totals, busy, next }: Props) => {
  const method = methods.find((item) => item.id === cart.delivery.method_id);
  const [quotes, set_quotes] = React.useState<UnifiedFulfillmentQuote[]>([]);
  const [quoting, set_quoting] = React.useState(false);
  const address = cart.delivery.address;
  const needs_address = !!method?.method.requires_address;
  const needs_quote = !!method?.method.quote;
  const address_ok = !needs_address || (address.address_1.trim() && address.city.trim() && address.country_code.trim());
  const quote_ok = !needs_quote || !!cart.delivery.quote_id;
  const customer_ok = !needs_address || !!cart.customer.id;
  const split = cart.split;
  const parts = shares(split, totals.total);
  const custom_sum = round(split.amounts.reduce((sum, value) => sum + value, 0));
  const split_ok = split.mode !== "custom" || custom_sum <= totals.total + 0.005;
  const ready = totals.ready && address_ok && quote_ok && customer_ok && split_ok;

  const choose = (id: string) => {
    set_quotes([]);
    void mutate((row) => ({ ...row, delivery: id ? { ...NO_DELIVERY, method_id: id, address: row.delivery.address } : NO_DELIVERY }));
  };

  const set_address = (key: "address_1" | "city" | "province" | "postal_code" | "country_code", value: string) =>
    mutate((row) => ({
      ...row,
      delivery: { ...row.delivery, quote_id: "", cost: 0, address: { ...(row.delivery.address ?? ADDRESS), [key]: value } },
    }));

  const fetch_quotes = async () => {
    if (!method) return;
    set_quoting(true);
    try {
      const rows = await fulfillments.quote({
        provider_id: method.provider.id,
        config_id: method.provider.config_id,
        method_id: method.method.id,
        location_id: String(session.location()?.id ?? ""),
        destination: address,
        line_items: cart.lines.map((line) => ({
          id: line.id,
          variant_id: line.variant_id,
          sku: line.sku,
          name: line.title,
          quantity: line.quantity,
          amount: round(line.price * line.quantity),
          weight: 0,
          weight_unit: "kg",
          dimensions: { length: 0, width: 0, height: 0, unit: "cm" },
        })),
        currency: cart.currency,
      });
      set_quotes(rows);
      if (!rows.length) toast.error("No rates for this address");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't get rates. Check the connection.");
    } finally {
      set_quoting(false);
    }
  };

  return (
    <div className="grid gap-5">
      <section className="grid gap-3 rounded-2xl border border-border bg-background p-4">
        <h2 className="text-sm font-semibold">Items</h2>
        <div className="grid gap-2">
          {cart.lines.map((line) => (
            <div key={line.id} className="flex justify-between gap-3 text-sm">
              <span className="min-w-0 truncate">
                {line.quantity} × {line.title}
                {line.variant && <span className="text-muted-foreground"> · {line.variant}</span>}
              </span>
              <span className="tabular-nums">{money(line.price * line.quantity, cart.currency)}</span>
            </div>
          ))}
        </div>
        <div className="grid gap-1 border-t border-dashed border-border pt-3">
          <Line label="Subtotal" value={money(totals.subtotal, cart.currency)} strong={false} />
          {cart.delivery.cost > 0 && <Line label="Delivery" value={money(cart.delivery.cost, cart.currency)} strong={false} />}
          <Line label="Tax" value={totals.ready ? money(totals.tax, cart.currency) : "…"} strong={false} />
          <Line label="Total" value={money(totals.total, cart.currency)} strong />
        </div>
      </section>

      <section className="grid gap-3">
        <h2 className="text-sm font-semibold">Fulfillment</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Choice active={!method} title="In store" sub="Customer takes it now" press={() => choose("")} />
          {methods.map((item) => (
            <Choice key={item.id} active={method?.id === item.id} title={item.name} sub={item.provider.name} press={() => choose(item.id)} />
          ))}
        </div>

        {needs_address && (
          <div className="grid gap-3 rounded-2xl border border-border p-4">
            {!cart.customer.id && <p className="text-xs text-destructive">Add a customer to the cart for delivery.</p>}
            <div className="grid gap-1.5">
              <Label htmlFor="address-1">Address</Label>
              <Input id="address-1" value={address.address_1} onChange={(event) => set_address("address_1", event.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="address-city">City</Label>
                <Input id="address-city" value={address.city} onChange={(event) => set_address("city", event.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="address-province">Province</Label>
                <Input id="address-province" value={address.province} onChange={(event) => set_address("province", event.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="address-postal">Postal code</Label>
                <Input id="address-postal" value={address.postal_code} onChange={(event) => set_address("postal_code", event.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="address-country">Country code</Label>
                <Input
                  id="address-country"
                  maxLength={2}
                  value={address.country_code}
                  onChange={(event) => set_address("country_code", event.target.value.toUpperCase())}
                />
              </div>
            </div>
            {needs_quote && (
              <div className="grid gap-2">
                <Button variant="outline" disabled={!address_ok || quoting} onClick={fetch_quotes}>
                  {quoting ? "Getting rates…" : "Get rates"}
                </Button>
                {quotes.map((item) => (
                  <Choice
                    key={item.id}
                    active={cart.delivery.quote_id === item.id}
                    title={`${item.service_name || item.carrier} · ${money(item.amount, cart.currency)}`}
                    sub={item.estimated_days ? `${item.estimated_days} days` : item.carrier}
                    press={() =>
                      void mutate((row) => ({ ...row, delivery: { ...row.delivery, quote_id: item.id, cost: round(item.amount) } }))
                    }
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      <section className="grid gap-3">
        <h2 className="text-sm font-semibold">Payment</h2>
        <div className="grid grid-cols-3 gap-2">
          <Choice active={split.mode === "none"} title="One payment" sub="" press={() => void set_split({ ...split, mode: "none" })} />
          <Choice active={split.mode === "equal"} title="Split evenly" sub="" press={() => void set_split({ ...split, mode: "equal" })} />
          <Choice active={split.mode === "custom"} title="Custom split" sub="" press={() => void set_split({ ...split, mode: "custom" })} />
        </div>

        {split.mode === "equal" && (
          <div className="flex items-center justify-between rounded-2xl border border-border p-3">
            <span className="text-sm">Ways</span>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="icon-sm"
                disabled={split.ways <= 2}
                onClick={() => void set_split({ ...split, ways: split.ways - 1 })}
              >
                −
              </Button>
              <span className="w-6 text-center font-semibold tabular-nums">{split.ways}</span>
              <Button
                variant="outline"
                size="icon-sm"
                disabled={split.ways >= 20}
                onClick={() => void set_split({ ...split, ways: split.ways + 1 })}
              >
                +
              </Button>
            </div>
          </div>
        )}

        {split.mode === "custom" && (
          <div className="grid gap-2 rounded-2xl border border-border p-3">
            {split.amounts.map((value, index) => (
              <div key={`${index}:${value}`} className="flex items-center gap-2">
                <span className="w-16 text-xs text-muted-foreground">Part {index + 1}</span>
                <Input
                  inputMode="decimal"
                  defaultValue={value ? String(value) : ""}
                  onBlur={(event) => {
                    const amounts = [...split.amounts];
                    amounts[index] = round(Math.max(Number(event.target.value) || 0, 0));
                    void set_split({ ...split, amounts });
                  }}
                  className="tabular-nums"
                />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Remove part"
                  onClick={() => void set_split({ ...split, amounts: split.amounts.filter((_, at) => at !== index) })}
                >
                  <StDeleteIcon2 size={14} color="currentColor" />
                </Button>
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              disabled={split.amounts.length >= 19}
              onClick={() => void set_split({ ...split, amounts: [...split.amounts, 0] })}
            >
              <StAdd size={14} color="currentColor" />
              Add part
            </Button>
            {!split_ok && <p className="text-xs text-destructive">The parts add up to more than the total.</p>}
          </div>
        )}

        {split.mode !== "none" && totals.ready && (
          <div className="flex flex-wrap gap-2">
            {parts.map((value, index) => (
              <span key={index} className="rounded-full bg-muted px-3 py-1 text-xs font-medium tabular-nums">
                {money(value, cart.currency)}
              </span>
            ))}
          </div>
        )}
      </section>

      <Button size="lg" className="h-12 text-base font-semibold" disabled={!ready || busy} onClick={next}>
        {busy ? "Saving order…" : `Continue · ${money(totals.total, cart.currency)}`}
      </Button>
    </div>
  );
};

export default Review;

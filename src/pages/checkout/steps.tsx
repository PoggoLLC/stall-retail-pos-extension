import React from "react";
import { payments, session } from "@use-stall/host";
import { Button, NumPad, OtpInput, PhoneNumberInput, cn } from "@use-stall/ui";
import { StCheckMarkCircle, StCash, StCreditCard, StMobilePhone } from "@use-stall/icons";
import type { FrontendPaymentMethodType, HostChargeResult } from "@use-stall/types";
import { money, round } from "../../lib/money";
import { key, suggestions } from "../../lib/tender";
import { poll } from "../../data/checkout";

const ICON = { cash: StCash, mobile_money: StMobilePhone } as Record<string, typeof StCash>;

type PickProps = {
  methods: FrontendPaymentMethodType[];
  currency: string;
  amount: number;
  due: number;
  total: number;
  paid: number;
  parts: { amount: number; paid: boolean }[];
  busy: boolean;
  pick: (method: FrontendPaymentMethodType) => void;
};

export const Pick = ({ methods, currency, amount, due, total, paid, parts, busy, pick }: PickProps) => (
  <div className="grid gap-5">
    <section className="grid gap-1 rounded-2xl border border-border bg-background p-5 text-center">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {amount < due ? "This payment" : "Amount due"}
      </p>
      <p className="text-4xl font-semibold tabular-nums">{money(amount, currency)}</p>
      {paid > 0 && (
        <p className="text-sm text-muted-foreground tabular-nums">
          Paid {money(paid, currency)} of {money(total, currency)} · {money(due, currency)} left
        </p>
      )}
      {parts.length > 1 && (
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {parts.map((part, index) => (
            <span
              key={index}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium tabular-nums",
                part.paid ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-muted",
              )}
            >
              {money(part.amount, currency)}
            </span>
          ))}
        </div>
      )}
    </section>

    <section className="grid gap-2">
      <h2 className="text-sm font-semibold">Pay with</h2>
      {methods.length ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {methods.map((method) => {
            const Icon = ICON[method.method.type] ?? StCreditCard;
            return (
              <button
                key={method.id}
                type="button"
                disabled={busy}
                onClick={() => pick(method)}
                className="flex h-16 items-center gap-3 rounded-xl border border-border px-3 text-left hover:bg-muted/60 disabled:opacity-50"
              >
                {method.method.logo || method.provider.logo ? (
                  <img src={method.method.logo || method.provider.logo} alt="" className="size-9 rounded-lg object-contain" />
                ) : (
                  <div className="flex size-9 items-center justify-center rounded-lg bg-muted">
                    <Icon size={18} color="currentColor" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{method.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{method.provider.name || method.method.title}</p>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          No payment methods on this device take {currency}.
        </p>
      )}
    </section>
  </div>
);

type CashProps = {
  amount: number;
  currency: string;
  busy: boolean;
  back: () => void;
  submit: (tendered: number) => void;
};

export const Cash = ({ amount, currency, busy, back, submit }: CashProps) => {
  const [value, set_value] = React.useState("");
  const tendered = value ? round(Number(value) || 0) : amount;
  const change = round(tendered - amount);
  const quick = [amount, ...suggestions(amount, amount * 3)].filter(
    (item, index, list) => list.indexOf(item) === index,
  );

  return (
    <div className="grid gap-4">
      <section className="grid gap-1 rounded-2xl border border-border bg-background p-5 text-center">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Tendered</p>
        <p className="text-4xl font-semibold tabular-nums">{money(tendered, currency)}</p>
        <p className={cn("text-sm tabular-nums", change < 0 ? "text-destructive" : "text-muted-foreground")}>
          {change < 0 ? `${money(-change, currency)} short` : `Change ${money(change, currency)}`} · Due {money(amount, currency)}
        </p>
      </section>

      <div className="grid grid-cols-4 gap-2">
        {quick.slice(0, 4).map((item) => (
          <Button key={item} variant="outline" onClick={() => set_value(item.toFixed(2))} className="tabular-nums">
            {item === amount ? "Exact" : money(item, currency)}
          </Button>
        ))}
      </div>

      <div className="h-64 overflow-hidden rounded-2xl border border-border">
        <NumPad
          value={value}
          allowDot
          hide_values
          length={12}
          onChange={(next) => set_value((current) => (next.length < current.length ? key(current, "back") : key(current, next.slice(-1))))}
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" size="lg" onClick={back} disabled={busy}>
          Back
        </Button>
        <Button size="lg" disabled={busy || change < 0} onClick={() => submit(tendered)}>
          {busy ? "Recording…" : "Take cash"}
        </Button>
      </div>
    </div>
  );
};

type PhoneProps = { amount: number; currency: string; busy: boolean; back: () => void; submit: (phone: string) => void };

export const Phone = ({ amount, currency, busy, back, submit }: PhoneProps) => {
  const [phone, set_phone] = React.useState("");
  const country = String(session.location()?.country ?? "");
  const valid = phone.replace(/\D/g, "").length >= 9;

  return (
    <div className="grid gap-4">
      <section className="grid gap-1 rounded-2xl border border-border bg-background p-5 text-center">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Mobile money</p>
        <p className="text-4xl font-semibold tabular-nums">{money(amount, currency)}</p>
        <p className="text-sm text-muted-foreground">The customer approves the payment on their phone.</p>
      </section>
      <PhoneNumberInput
        value={phone}
        onChange={(value: string | undefined) => set_phone(value ?? "")}
        defaultCountry={country.length === 2 ? (country.toUpperCase() as never) : undefined}
        placeholder="Customer's number"
      />
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" size="lg" onClick={back} disabled={busy}>
          Back
        </Button>
        <Button size="lg" disabled={busy || !valid} onClick={() => submit(phone)}>
          {busy ? "Sending…" : "Send request"}
        </Button>
      </div>
    </div>
  );
};

type OtpProps = { id: string; back: () => void; settle: (result: HostChargeResult) => void };

export const Otp = ({ id, back, settle }: OtpProps) => {
  const [code, set_code] = React.useState("");
  const [busy, set_busy] = React.useState(false);
  const [error, set_error] = React.useState("");

  const submit = async () => {
    set_busy(true);
    set_error("");
    try {
      const result = await payments.otp(id, code);
      if (result.status === "failed") {
        set_code("");
        set_error("That code didn't work. Try again.");
        return;
      }
      settle(result);
    } catch (error) {
      set_error(error instanceof Error ? error.message : "Couldn't confirm the code");
    } finally {
      set_busy(false);
    }
  };

  return (
    <div className="grid gap-4">
      <section className="grid gap-2 rounded-2xl border border-border bg-background p-5 text-center">
        <p className="text-lg font-semibold">Enter the code</p>
        <p className="text-sm text-muted-foreground">The customer received a one-time code on their phone.</p>
        <div className="flex justify-center pt-2">
          <OtpInput value={code} onChange={set_code} disabled={busy} />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </section>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" size="lg" onClick={back} disabled={busy}>
          Cancel
        </Button>
        <Button size="lg" disabled={busy || code.length < 4} onClick={submit}>
          {busy ? "Checking…" : "Confirm"}
        </Button>
      </div>
    </div>
  );
};

type WaitProps = {
  id: string;
  link: string;
  amount: number;
  currency: string;
  back: () => void;
  settle: (result: HostChargeResult) => void;
};

export const Wait = ({ id, link, amount, currency, back, settle }: WaitProps) => {
  const [attempt, set_attempt] = React.useState(0);
  const [expired, set_expired] = React.useState(false);

  React.useEffect(() => {
    const control = new AbortController();
    set_expired(false);
    poll(id, control.signal)
      .then((result) => (result ? settle(result) : set_expired(true)))
      .catch(() => undefined);
    return () => control.abort();
  }, [id, attempt]);

  return (
    <div className="grid gap-4">
      <section className="grid gap-2 rounded-2xl border border-border bg-background p-6 text-center">
        <p className="text-4xl font-semibold tabular-nums">{money(amount, currency)}</p>
        <p className="text-sm text-muted-foreground">
          {expired ? "Still no answer from the provider." : "Waiting for the customer to complete the payment…"}
        </p>
        {link && (
          <a href={link} target="_blank" rel="noreferrer" className="text-sm font-medium text-primary underline">
            Open payment link
          </a>
        )}
      </section>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" size="lg" onClick={back}>
          Cancel
        </Button>
        <Button size="lg" variant={expired ? "default" : "outline"} onClick={() => set_attempt((value) => value + 1)}>
          Check again
        </Button>
      </div>
    </div>
  );
};

type DoneProps = {
  number: string;
  total: number;
  change: number;
  currency: string;
  view: () => void;
  again: () => void;
};

export const Done = ({ number, total, change, currency, view, again }: DoneProps) => (
  <div className="grid gap-5">
    <section className="grid justify-items-center gap-2 rounded-2xl border border-border bg-background p-8 text-center">
      <StCheckMarkCircle size={48} color="#16a34a" />
      <h1 className="text-xl font-semibold">Sale complete</h1>
      <p className="text-sm text-muted-foreground">
        {number ? `Order #${number}` : "Saved on this device. It syncs when online."} · {money(total, currency)}
      </p>
      {change > 0 && (
        <p className="mt-2 rounded-xl bg-muted px-4 py-2 text-lg font-semibold tabular-nums">
          Change {money(change, currency)}
        </p>
      )}
    </section>
    <div className="grid grid-cols-2 gap-2">
      <Button variant="outline" size="lg" onClick={view}>
        View order
      </Button>
      <Button size="lg" onClick={again}>
        New sale
      </Button>
    </div>
  </div>
);

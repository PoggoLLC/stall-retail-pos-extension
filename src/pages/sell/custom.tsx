import React from "react";
import { host } from "@use-stall/extensions/host";
import { Button, Input, Label, Switch } from "@use-stall/ui";
import { add, custom_of } from "../../lib/cart";
import { money } from "../../lib/money";
import { mutate, rate_of } from "../../data/carts";
import Side from "../../components/side";
import { editable } from "./actions";

const { offline_id } = host;

type Props = { currency: string; close: () => void };

const decimal = (raw: string) => {
  const [whole = "", ...rest] = raw.replace(/[^\d.]/g, "").split(".");
  return rest.length ? `${whole}.${rest.join("").slice(0, 2)}` : whole;
};

export const CustomSheet = ({ currency, close }: Props) => {
  const [title, set_title] = React.useState("");
  const [amount, set_amount] = React.useState("");
  const [taxable, set_taxable] = React.useState(true);
  const [rate, set_rate] = React.useState("");
  const value = Number(amount) || 0;
  const percent = Math.min(Math.max(Number(rate) || 0, 0), 100);

  const submit = async () => {
    if (value <= 0 || !(await editable())) return;
    await mutate((row) =>
      add(row, custom_of(offline_id(), { title, price: value, taxable, rate: percent, note: "" }, rate_of(row.currency))),
    );
    close();
  };

  return (
    <Side
      open
      close={close}
      title="Custom item"
      description="Sell something that isn't in the catalog."
      footer={
        <React.Fragment>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={value <= 0}>
            Add {value > 0 ? money(value, currency) : ""}
          </Button>
        </React.Fragment>
      }
    >
      <div className="grid gap-5">
        <div className="grid gap-2">
          <Label htmlFor="custom-title">Name</Label>
          <Input
            id="custom-title"
            maxLength={60}
            value={title}
            onChange={(event) => set_title(event.target.value)}
            placeholder="Custom item"
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="custom-amount">Price ({currency})</Label>
          <Input
            id="custom-amount"
            inputMode="decimal"
            value={amount}
            onChange={(event) => set_amount(decimal(event.target.value))}
            placeholder="0.00"
            className="h-12 text-lg tabular-nums"
          />
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
          <div>
            <p className="text-sm font-medium">Charge tax</p>
            <p className="text-xs text-muted-foreground">A flat rate for this item only</p>
          </div>
          <Switch checked={taxable} onCheckedChange={set_taxable} />
        </div>

        {taxable && (
          <div className="grid gap-2">
            <Label htmlFor="custom-rate">Tax rate (%)</Label>
            <Input
              id="custom-rate"
              inputMode="decimal"
              value={rate}
              onChange={(event) => set_rate(decimal(event.target.value))}
              placeholder="0"
            />
          </div>
        )}
      </div>
    </Side>
  );
};

import React from "react";
import { host } from "@use-stall/extensions/host";
import { Button, Input, Label, Textarea } from "@use-stall/ui";
import { StAdd, StMinus } from "@use-stall/icons";
import type { UnifiedCatalogType } from "@use-stall/types";
import { toast } from "sonner";
import type { Cart } from "../../types";
import { remove, set_note, set_quantity } from "../../lib/cart";
import { money } from "../../lib/money";
import { mutate } from "../../data/carts";
import Side from "../../components/side";
import Thumb from "../../components/thumb";

const { db } = host;

type Props = { cart: Cart | undefined; id: string; close: () => void };

export const LineSheet = ({ cart, id, close }: Props) => {
  const line = cart?.lines.find((item) => item.id === id);
  const [quantity, set_value] = React.useState("1");
  const [note, set_text] = React.useState("");
  const [max, set_max] = React.useState(999999);

  React.useEffect(() => {
    if (!line) return;
    set_value(String(line.quantity));
    set_text(line.note);
    if (!line.track) return set_max(999999);
    db.catalog
      .get(line.product_id)
      .then((row) => {
        const variant = (row as UnifiedCatalogType | undefined)?.variants.find((item) => item.id === line.variant_id);
        set_max(Math.max(1, variant?.inventory.in_stock ?? 999999));
      })
      .catch(() => undefined);
  }, [line?.id]);

  if (!line) return null;
  const custom = line.kind === "custom";
  const value = Math.min(Number(quantity) || 0, max);
  const step = (by: number) => set_value(String(Math.min(Math.max(1, value + by), max)));

  const save = async () => {
    if (value <= 0) return;
    await mutate((row) => set_note(set_quantity(row, line.id, value), line.id, note.trim()));
    close();
  };

  const drop = async () => {
    await mutate((row) => remove(row, line.id));
    toast.success(`Removed ${line.title}`);
    close();
  };

  return (
    <Side
      open
      close={close}
      title={line.title}
      description={[line.variant, money(line.price, cart!.currency)].filter(Boolean).join(" · ")}
      footer={
        <React.Fragment>
          <Button variant="destructive-outline" onClick={drop}>
            Remove
          </Button>
          <Button onClick={save} disabled={value <= 0}>
            Update
          </Button>
        </React.Fragment>
      }
    >
      <div className="grid gap-5">
        <div className="flex items-center gap-3">
          <Thumb src={line.thumbnail} label={line.title} className="size-14" />
          <p className="text-2xl font-semibold tabular-nums">{money(line.price * value, cart!.currency)}</p>
        </div>

        {!custom && (
          <div className="grid gap-3">
            <div className="flex items-center justify-center gap-6">
              <Button variant="outline" size="icon-lg" aria-label="Less" onClick={() => step(-1)} disabled={value <= 1}>
                <StMinus size={18} color="currentColor" />
              </Button>
              <Input
                aria-label="Quantity"
                inputMode="numeric"
                value={quantity}
                onChange={(event) => {
                  const next = event.target.value.replace(/\D/g, "").slice(0, 6);
                  if ((Number(next) || 0) <= max) set_value(next);
                }}
                className="h-12 w-24 text-center text-2xl font-semibold tabular-nums"
              />
              <Button variant="outline" size="icon-lg" aria-label="More" onClick={() => step(1)} disabled={value >= max}>
                <StAdd size={18} color="currentColor" />
              </Button>
            </div>
            {line.track && <p className="text-center text-xs text-muted-foreground">{max} in stock</p>}
          </div>
        )}

        <div className="grid gap-2">
          <Label>Note</Label>
          <Textarea value={note} maxLength={200} onChange={(event) => set_text(event.target.value)} placeholder="e.g. Gift wrap" />
        </div>
      </div>
    </Side>
  );
};

export const NoteSheet = ({ cart, close }: { cart: Cart | undefined; close: () => void }) => {
  const [note, set_text] = React.useState(cart?.note ?? "");

  const save = async () => {
    await mutate((row) => ({ ...row, note: note.trim(), updated_at: new Date().toISOString() }));
    close();
  };

  return (
    <Side
      open
      close={close}
      title="Order note"
      description="Saved on the order as the customer note."
      footer={
        <React.Fragment>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button onClick={save}>Save</Button>
        </React.Fragment>
      }
    >
      <Textarea
        autoFocus
        rows={6}
        maxLength={500}
        value={note}
        onChange={(event) => set_text(event.target.value)}
        placeholder="Type your note here"
      />
    </Side>
  );
};

import React from "react";
import { host } from "@use-stall/extensions/host";
import { Button, Input, Label, ScrollArea } from "@use-stall/ui";
import { StUserAdd } from "@use-stall/icons";
import type { UnifiedCustomerType } from "@use-stall/types";
import { toast } from "sonner";
import { ADDRESS } from "../../lib/cart";
import { mutate } from "../../data/carts";
import Side from "../../components/side";
import Thumb from "../../components/thumb";

const { customers, db, offline_id, useLiveQuery } = host;

const name_of = (row: UnifiedCustomerType) =>
  [row.first_name, row.last_name].filter(Boolean).join(" ") || row.company_name || row.email || row.phone || "Customer";

const LIMIT = 60;

const choose = (row: UnifiedCustomerType) =>
  mutate((cart) => ({
    ...cart,
    customer: { id: row.id, name: name_of(row), email: row.email, phone: row.phone },
    updated_at: new Date().toISOString(),
  }));

type Form = { first_name: string; last_name: string; phone: string; email: string };

const BLANK: Form = { first_name: "", last_name: "", phone: "", email: "" };

export const CustomerSheet = ({ close }: { close: () => void }) => {
  const [query, set_query] = React.useState("");
  const [form, set_form] = React.useState<Form | null>(null);
  const [saving, set_saving] = React.useState(false);

  const rows = useLiveQuery(
    async () => {
      const term = query.trim().toLowerCase();
      const all = (await db.customers.toArray()) as UnifiedCustomerType[];
      return all
        .filter((row) => !row.deleted_at)
        .filter(
          (row) => !term || `${name_of(row)} ${row.email} ${row.phone} ${row.company_name}`.toLowerCase().includes(term),
        )
        .sort((a, b) => name_of(a).localeCompare(name_of(b)))
        .slice(0, LIMIT);
    },
    [query],
    [] as UnifiedCustomerType[],
  );

  const pick = async (row: UnifiedCustomerType) => {
    await choose(row);
    close();
  };

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form || (!form.first_name.trim() && !form.phone.trim() && !form.email.trim())) return;
    set_saving(true);
    try {
      const id = offline_id();
      const now = new Date().toISOString();
      const row = (await customers.create({
        id,
        email: form.email.trim(),
        company_name: "",
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        phone: form.phone.trim(),
        billing_address: ADDRESS,
        shipping_address: ADDRESS,
        metadata: {
          stall_offline_id: id,
          stall_offline_created_at: now,
          stall_offline_updated_at: now,
          stall_offline_deleted_at: "",
        },
        created_at: now,
        updated_at: now,
        deleted_at: "",
      } satisfies UnifiedCustomerType)) as UnifiedCustomerType;
      await pick(row);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't add the customer");
    } finally {
      set_saving(false);
    }
  };

  const field = (key: keyof Form, label: string, type: string) => (
    <div className="grid gap-1.5">
      <Label htmlFor={`customer-${key}`}>{label}</Label>
      <Input
        id={`customer-${key}`}
        type={type}
        value={form?.[key] ?? ""}
        onChange={(event) => set_form((current) => ({ ...(current ?? BLANK), [key]: event.target.value }))}
      />
    </div>
  );

  if (form)
    return (
      <Side open close={close} title="New customer" description="Saved offline and synced when online." footer={null}>
        <form onSubmit={create} className="grid gap-4">
          {field("first_name", "First name", "text")}
          {field("last_name", "Last name", "text")}
          {field("phone", "Phone", "tel")}
          {field("email", "Email", "email")}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => set_form(null)}>
              Back
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Add customer"}
            </Button>
          </div>
        </form>
      </Side>
    );

  return (
    <Side open close={close} title="Customer" description="Attach a customer to this sale." footer={null}>
      <div className="grid gap-3">
        <div className="flex gap-2">
          <Input autoFocus value={query} onChange={(event) => set_query(event.target.value)} placeholder="Search name, email or phone" />
          <Button variant="outline" aria-label="New customer" onClick={() => set_form(BLANK)}>
            <StUserAdd size={16} color="currentColor" />
            New
          </Button>
        </div>
        <ScrollArea className="h-[60vh]">
          <div className="grid gap-1">
            {rows.map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={() => pick(row)}
                className="flex h-14 items-center gap-3 rounded-lg px-2 text-left hover:bg-muted/60"
              >
                <Thumb src="" label={name_of(row)} className="size-9 rounded-full" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{name_of(row)}</p>
                  <p className="truncate text-xs text-muted-foreground">{row.email || row.phone}</p>
                </div>
              </button>
            ))}
            {!rows.length && (
              <p className="py-10 text-center text-sm text-muted-foreground">
                {query ? "No customers match" : "No customers yet"}
              </p>
            )}
          </div>
        </ScrollArea>
      </div>
    </Side>
  );
};

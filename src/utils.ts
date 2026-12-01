import type { ExtensionLookupActionArgs, ExtensionLookupFetchArgs } from "@use-stall/types";
import { toast } from "sonner";
import { count, gross } from "./lib/cart";
import { carts, resume } from "./data/carts";
import { abandon } from "./data/checkout";

const SELL = "/extensions/retail-pos/sell";

export const parked_rows = async ({ search_query }: ExtensionLookupFetchArgs) => {
  const term = search_query.trim().toLowerCase();
  const rows = await carts().where((row) => row.parked).toArray();
  return rows
    .map((row) => ({
      id: row.id,
      image: "",
      name: row.customer.name || "Guest",
      summary: `${count(row)} items${row.note ? ` · ${row.note}` : ""}`,
      total: gross(row),
      currency: row.currency,
      parked_at: row.parked_at,
    }))
    .filter((row) => !term || `${row.name} ${row.summary}`.toLowerCase().includes(term))
    .sort((a, b) => b.parked_at.localeCompare(a.parked_at));
};

export const resume_parked = async ({ item, helpers }: ExtensionLookupActionArgs) => {
  if (!item?.id) return;
  try {
    await resume(item.id);
    helpers.navigate(SELL);
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Couldn't resume this cart");
  }
};

export const remove_parked = async ({ item }: ExtensionLookupActionArgs) => {
  if (!item?.id) return;
  const cart = await carts().get(item.id);
  if (!cart) return;
  try {
    await abandon(cart);
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Couldn't remove this cart");
  }
};

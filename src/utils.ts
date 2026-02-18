/* eslint-disable @typescript-eslint/no-explicit-any */
import { local_db } from "@use-stall/core";

export const continue_parked_order = ({ item, helpers }: any) => {
  if (!item?.id) return;
  helpers.navigate(`/extensions/retail-pos/sell?parked_order_id=${item.id}`);
};

export const remove_parked_order = async ({ item }: any) => {
  if (!item?.id) return;

  try {
    await local_db.orders.delete(item.id as never);
  } catch {
    // noop
  }
};

export const safe_to_string = (value: unknown): string => {
  if (value === null || value === undefined) return "-";
  const output = String(value).trim();
  return output.length > 0 ? output : "-";
};

export const safe_to_number = (value: unknown): number => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.replace(/,/g, "").trim();
    if (!normalized) return 0;
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
};

export const format_currency = (
  value: unknown,
  currency = "USD",
  locale = "en-US",
): string => {
  const amount = safe_to_number(value);

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currency.toUpperCase(),
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency.toUpperCase()}`;
  }
};

export const to_array = <T>(value: unknown): T[] => {
  return Array.isArray(value) ? (value as T[]) : [];
};

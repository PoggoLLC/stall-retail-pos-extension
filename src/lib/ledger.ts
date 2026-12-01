import type { UnifiedOrderType, UnifiedPaymentCollectionType } from "@use-stall/types";
import { num, round } from "./money";

export const ids_of = (order: UnifiedOrderType | undefined, cart_id: string) =>
  [...new Set([cart_id, order?.id ?? "", order?.metadata?.stall_offline_id ?? ""])].filter(Boolean);

const value_in = (payment: UnifiedPaymentCollectionType, currency: string, rates: Record<string, number>, base: string) => {
  const value = Math.abs(num(payment.amount?.value));
  if (payment.amount?.currency === currency) return value;
  const rate = currency === base ? 1 : (rates[currency] ?? 1);
  return (value / (num(payment.amount?.rate) || 1)) * rate;
};

export const sales = (payments: UnifiedPaymentCollectionType[]) =>
  payments.filter((payment) => payment.type === "sale" && payment.status === "completed");

export const paid_of = (
  order: UnifiedOrderType | undefined,
  payments: UnifiedPaymentCollectionType[],
  rates: Record<string, number>,
  base: string,
) => {
  if (!order) return 0;
  const local = round(sales(payments).reduce((sum, payment) => sum + value_in(payment, order.currency, rates, base), 0));
  const total = num(order.total);
  return Math.max(local, num(order.payment?.total_amount), order.payment?.status === "paid" ? total : 0);
};

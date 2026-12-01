export const CENT = 0.005;

export const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export const num = (value: unknown) => {
  const parsed = typeof value === "string" ? Number(value.replace(/,/g, "")) : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const money = (value: unknown, currency: string) => {
  const amount = num(value);
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: (currency || "USD").toUpperCase(),
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency.toUpperCase()}`;
  }
};

export const convert = (base: number, rate: number) => round(base * (rate || 1));

import { CENT, round } from "./money";
import type { Split } from "../types";

export const NO_SPLIT: Split = { mode: "none", ways: 2, amounts: [] };

export const equal = (total: number, ways: number) => {
  const count = Math.max(1, Math.floor(ways));
  const cents = Math.round(total * 100);
  const share = Math.floor(cents / count);
  const extra = cents - share * count;
  return Array.from({ length: count }, (_, index) => (share + (index < extra ? 1 : 0)) / 100);
};

export const shares = (split: Split, total: number) => {
  if (split.mode === "equal") return equal(total, split.ways);
  if (split.mode === "custom") {
    const set = split.amounts.map(round).filter((amount) => amount > 0);
    const rest = round(total - set.reduce((sum, amount) => sum + amount, 0));
    return rest > CENT ? [...set, rest] : set;
  }
  return [round(total)];
};

export const next_share = (split: Split, total: number, paid: number) => {
  const due = round(total - paid);
  if (due <= CENT) return 0;
  let covered = 0;
  for (const share of shares(split, total)) {
    covered = round(covered + share);
    if (covered - paid > CENT) return round(Math.min(covered - paid, due));
  }
  return due;
};

export const progress = (split: Split, total: number, paid: number) => {
  const list = shares(split, total);
  let covered = 0;
  return list.map((amount) => {
    covered = round(covered + amount);
    return { amount, paid: covered - paid <= CENT };
  });
};

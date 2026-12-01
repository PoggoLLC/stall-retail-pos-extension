import { round } from "./money";

const nice = (value: number) => (value <= 1.5 ? 1 : value <= 3.5 ? 2 : value <= 7.5 ? 5 : 10);

export const suggestions = (min: number, max: number, limit = 3) => {
  const range = max - min;
  if (min <= 0 || range <= 0) return [];
  const power = Math.floor(Math.log10(range));
  const step = nice(range / 10 ** power) * 10 ** (power - 1);
  const out: number[] = [];
  let value = Math.ceil(min / step) * step;
  if (round(value) <= round(min)) value += step;
  while (out.length < limit && value <= max) {
    out.push(round(value));
    value += step;
  }
  return out;
};

export const key = (current: string, input: string) => {
  if (input === "back") return current.slice(0, -1);
  if (input === "clear") return "";
  if (input === ".") {
    if (current.includes(".")) return current;
    return current ? `${current}.` : "0.";
  }
  if (!/^\d$/.test(input)) return current;
  const [, decimals = ""] = current.split(".");
  if (current.includes(".") && decimals.length >= 2) return current;
  if (current === "0") return input;
  if (current.replace(".", "").length >= 9) return current;
  return current + input;
};

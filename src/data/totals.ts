import React from "react";
import type { HostTaxResult } from "@use-stall/types";
import type { Cart } from "../types";
import { gross } from "../lib/cart";
import { quote } from "./checkout";

export const useTotals = (cart: Cart | undefined) => {
  const [result, set_result] = React.useState<HostTaxResult | null>(null);
  const key = cart
    ? `${cart.currency}|${cart.delivery.cost}|${cart.lines.map((line) => `${line.id}:${line.quantity}:${line.price}:${line.custom_rate}`).join(",")}`
    : "";

  React.useEffect(() => {
    if (!cart || !cart.lines.length) {
      set_result(null);
      return;
    }
    let live = true;
    const timer = setTimeout(() => {
      quote(cart)
        .then((value) => live && set_result(value))
        .catch(() => live && set_result(null));
    }, 150);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [key]);

  const fallback = cart ? gross(cart) : 0;
  return {
    subtotal: result?.subtotal ?? fallback,
    tax: result?.tax ?? 0,
    total: result?.total ?? fallback,
    ready: !!result || !cart?.lines.length,
  };
};

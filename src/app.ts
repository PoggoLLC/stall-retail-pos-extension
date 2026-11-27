import type { StallExtension } from "@use-stall/types";
import { LOOK_UP } from "./look-up";

const app: StallExtension = {
  pages: [
    {
      index: true,
      id: "sell",
      title: "Sell",
      description: "Main Sell Page",
      ui: "sell_page",
    },
    {
      index: false,
      id: "checkout",
      title: "Checkout",
      description: "Checkout Page",
      ui: "checkout_page",
    },
  ],
  lookup: LOOK_UP,
};

export default app;

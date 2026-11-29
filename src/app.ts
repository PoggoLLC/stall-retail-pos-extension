import type { StallExtension } from "@use-stall/types";
import { LOOK_UP } from "./look-up";

const app: StallExtension = {
  pages: [
    {
      index: true,
      id: "sell",
      ui: "sell_page",
    },
    {
      index: false,
      id: "checkout",
      ui: "checkout_page",
    },
  ],
  lookup: LOOK_UP,
  handlers: {},
};

export default app;

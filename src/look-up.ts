import type { ExtensionLookupGroup } from "@use-stall/types";
import { continue_parked_order, remove_parked_order } from "./utils";

export const LOOK_UP: ExtensionLookupGroup[] = [
  {
    id: "parked-orders",
    title: "Parked Orders",
    description: "A list of all your parked orders",
    data_origin: "local",
    filters: [],
    sorting: {
      key: "created_at",
      order: "desc",
    },
    source: "parked_orders",
    keys: {
      id: "id",
      image: "profile",
      fallback: "./assets/icon.png",
      title: {
        value: "{{metadata.customer.customer_name}}",
        format: "string",
        className: "capitalize",
      },
      description: {
        value: "{{total}}",
        format: "price",
      },
      right: {
        value: "{{created_at}}",
        format: "date",
      },
    },
    actions: [
      {
        id: "continue-parked-order",
        label: "Continue",
        close_on_complete: true,
        run: continue_parked_order,
      },
      {
        id: "remove-parked-order",
        label: "Delete",
        close_on_complete: true,
        run: remove_parked_order,
      },
    ],
  },
];

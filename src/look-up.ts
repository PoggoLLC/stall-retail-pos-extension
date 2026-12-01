import type { ExtensionLookupGroup } from "@use-stall/types";
import { parked_rows, remove_parked, resume_parked } from "./utils";

export const LOOK_UP: ExtensionLookupGroup[] = [
  {
    id: "parked",
    title: "Parked carts",
    data_origin: "remote",
    source: "parked",
    fetch: parked_rows,
    filters: [],
    sorting: {
      key: "parked_at",
      order: "desc",
    },
    keys: {
      id: "id",
      image: "image",
      fallback: "./assets/icon.png",
      title: {
        value: "{{name}}",
        format: "string",
        className: "capitalize",
      },
      description: {
        value: "{{summary}}",
        format: "string",
      },
      right: {
        value: "{{total}}",
        format: "price",
      },
    },
    actions: [
      {
        id: "resume",
        label: "Resume",
        close_on_complete: true,
        run: resume_parked,
      },
      {
        id: "delete",
        label: "Delete",
        close_on_complete: false,
        run: remove_parked,
      },
    ],
  },
];

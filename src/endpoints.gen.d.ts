// Generated from src/extension.json by `stall-extensions types`. Don't edit.

export type Layout = {
  data: {
    id: string;
    scope: "staff" | "global";
    pages: Page[];
    updated_at?: string;
    updated_by?: string;
  };
};

export type Page = {
  id: string;
  title: string;
  locked?: boolean;
  view?: "grid" | "list";
  tiles?: Tile[];
};

export type Tile = {
  id: string;
  position: number;
  type: "product" | "category" | "collection" | "action" | "custom";
  ref_id?: string;
  label?: string;
  color?: string;
  image?: {
    type: "icon" | "image";
    src: string;
  };
};

export type Pages = {
  pages: Page[];
};

declare module "@use-stall/extensions" {
  interface Endpoints {
    tiles: {
      get(path: "/tiles"): Promise<Layout>;
      put(path: "/tiles", init: { body: Pages }): Promise<Layout>;
      put(path: "/tiles/global", init: { body: Pages }): Promise<Layout>;
      delete(path: "/tiles"): Promise<Layout>;
    };
  }
}

export {};

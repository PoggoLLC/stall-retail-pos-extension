import { create } from "zustand";
import type { Page } from "./types";

export type Panel =
  | { kind: "none" }
  | { kind: "product"; id: string }
  | { kind: "custom" }
  | { kind: "customer" }
  | { kind: "parked" }
  | { kind: "line"; id: string }
  | { kind: "note" }
  | { kind: "cart" };

export type View =
  | { kind: "products" }
  | { kind: "categories" }
  | { kind: "collections" }
  | { kind: "category"; id: string; title: string }
  | { kind: "collection"; id: string; title: string };

type Sell = {
  panel: Panel;
  page: string;
  views: View[];
  query: string;
  draft: Page[] | null;
  open: (panel: Panel) => void;
  close: () => void;
  set_page: (page: string) => void;
  push: (view: View) => void;
  pop: () => void;
  home: () => void;
  set_query: (query: string) => void;
  set_draft: (draft: Page[] | null) => void;
};

export const useSell = create<Sell>((set) => ({
  panel: { kind: "none" },
  page: "actions",
  views: [],
  query: "",
  draft: null,
  open: (panel) => set({ panel }),
  close: () => set({ panel: { kind: "none" } }),
  set_page: (page) => set({ page, views: [], query: "" }),
  push: (view) => set((state) => ({ views: [...state.views, view], query: "" })),
  pop: () => set((state) => ({ views: state.views.slice(0, -1), query: "" })),
  home: () => set({ views: [], query: "" }),
  set_query: (query) => set({ query }),
  set_draft: (draft) => set({ draft }),
}));

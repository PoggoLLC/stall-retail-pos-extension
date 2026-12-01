import type { Action, Page, Tile } from "../types";

export const ACTIONS: { id: Action; label: string; color: string; icon: string }[] = [
  { id: "products", label: "Products", color: "#4361ee", icon: "package" },
  { id: "categories", label: "Categories", color: "#115e59", icon: "shapes" },
  { id: "collections", label: "Collections", color: "#075985", icon: "collection" },
  { id: "custom", label: "Custom item", color: "#9333ea", icon: "dialpad" },
  { id: "parked", label: "Parked", color: "#6d28d9", icon: "invoice" },
  { id: "customer", label: "Customer", color: "#2563eb", icon: "user" },
  { id: "scan", label: "Scan", color: "#b45309", icon: "barcode" },
];

export const COLORS = ["#4361ee", "#115e59", "#075985", "#9333ea", "#6d28d9", "#2563eb", "#b45309", "#be123c", "#15803d", "#334155"];

export const MAX_PAGES = 20;
export const MAX_TILES = 100;

export const HOME = "actions";

export const home = (): Page => ({
  id: HOME,
  title: "Actions",
  locked: true,
  view: "grid",
  tiles: ACTIONS.map((action, position) => ({
    id: `action-${action.id}`,
    position,
    type: "action",
    ref_id: action.id,
    label: action.label,
    color: action.color,
    image: { type: "icon", src: action.icon },
  })),
});

export const tiles_of = (page: Page) => [...(page.tiles ?? [])].sort((a, b) => a.position - b.position);

const reindex = (tiles: Tile[]) => tiles.map((tile, position) => ({ ...tile, position }));

export const normalize = (pages: Page[]): Page[] =>
  pages
    .filter((page) => page.id !== HOME)
    .slice(0, MAX_PAGES)
    .map((page) => ({
      id: page.id,
      title: page.title,
      locked: page.locked ?? false,
      view: page.view ?? "grid",
      tiles: reindex(tiles_of(page)).slice(0, MAX_TILES),
    }));

const update = (pages: Page[], id: string, fn: (page: Page) => Page) =>
  pages.map((page) => (page.id === id ? fn(page) : page));

export const add_page = (pages: Page[], id: string, title: string): Page[] =>
  pages.length >= MAX_PAGES
    ? pages
    : [...pages, { id, title: title.trim().slice(0, 40) || "Page", locked: false, view: "grid", tiles: [] }];

export const rename_page = (pages: Page[], id: string, title: string) =>
  update(pages, id, (page) => ({ ...page, title: title.trim().slice(0, 40) || page.title }));

export const remove_page = (pages: Page[], id: string) => pages.filter((page) => page.id !== id);

export const lock_page = (pages: Page[], id: string, locked: boolean) =>
  update(pages, id, (page) => ({ ...page, locked }));

export const view_page = (pages: Page[], id: string, view: "grid" | "list") =>
  update(pages, id, (page) => ({ ...page, view }));

export const add_tile = (pages: Page[], id: string, tile: Omit<Tile, "position">) =>
  update(pages, id, (page) => {
    const tiles = tiles_of(page);
    if (tiles.length >= MAX_TILES) return page;
    if (tile.type !== "custom" && tiles.some((item) => item.type === tile.type && item.ref_id === tile.ref_id))
      return page;
    return { ...page, tiles: reindex([...tiles, { ...tile, position: tiles.length }]) };
  });

export const remove_tile = (pages: Page[], id: string, tile_id: string) =>
  update(pages, id, (page) => ({ ...page, tiles: reindex(tiles_of(page).filter((tile) => tile.id !== tile_id)) }));

export const move_tile = (pages: Page[], id: string, tile_id: string, step: number) =>
  update(pages, id, (page) => {
    const tiles = tiles_of(page);
    const from = tiles.findIndex((tile) => tile.id === tile_id);
    const to = from + step;
    if (from < 0 || to < 0 || to >= tiles.length) return page;
    const next = [...tiles];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved!);
    return { ...page, tiles: reindex(next) };
  });

export const find = <T extends { label: string }>(items: T[], query: string) => {
  const term = query.trim().toLowerCase();
  if (!term) return items;
  return items.filter((item) => item.label.toLowerCase().includes(term));
};

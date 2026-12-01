import React from "react";
import { Button, ScrollArea, cn } from "@use-stall/ui";
import { StAdd, StArrowLeft, StTilesAdd } from "@use-stall/icons";
import type { UnifiedCatalogType } from "@use-stall/types";
import type { Catalog } from "../../data/catalog";
import { sellable, shown } from "../../data/catalog";
import { convert, money } from "../../lib/money";
import { unit } from "../../lib/cart";
import { ACTIONS, HOME, add_page, add_tile, find, home, move_tile, remove_tile, tiles_of } from "../../lib/tiles";
import { useSell, type View } from "../../state";
import type { Action, Page, Tile as TileModel } from "../../types";
import { add_product, run_action } from "./actions";
import { AddTile, PageMenu, PageDialog } from "./editor";
import Tile, { type Item } from "./tile";

type Props = {
  catalog: Catalog;
  pages: Page[];
  currency: string;
  rate: number;
};

const LIMIT = 200;

const Board = ({ catalog, pages, currency, rate }: Props) => {
  const { page: current, views, query, draft, set_page, push, pop, home: go_home, set_draft } = useSell();
  const editing = draft !== null;
  const list = [home(), ...(draft ?? pages)];
  const page = list.find((item) => item.id === current) ?? list[0]!;
  const view = views[views.length - 1];
  const [adding, set_adding] = React.useState(false);
  const [naming, set_naming] = React.useState(false);

  const products = React.useMemo(() => new Map(catalog.products.map((item) => [item.id, item])), [catalog.products]);

  const product_item = React.useCallback(
    (product: UnifiedCatalogType, id: string, label: string): Item => {
      const variant = shown(product);
      const price = variant ? money(convert(unit(variant), rate), currency) : "";
      const varies = product.variants.length > 1 ? "From " : "";
      return {
        id,
        label: label || product.title,
        sub: `${varies}${price}${product.track_inventory ? ` · ${product.stock} left` : ""}`,
        icon: "package",
        image: product.thumbnail,
        color: "#4361ee",
        muted: !sellable(product),
        press: () => add_product(product),
      };
    },
    [currency, rate],
  );

  const resolve = (tile: TileModel): Item | null => {
    const base = {
      id: tile.id,
      label: tile.label ?? "",
      sub: "",
      icon: tile.image?.type === "icon" ? tile.image.src : "tag",
      image: tile.image?.type === "image" ? tile.image.src : "",
      color: tile.color || "#334155",
      muted: false,
    };
    if (tile.type === "product") {
      const product = products.get(tile.ref_id ?? "");
      return product ? product_item(product, tile.id, tile.label ?? "") : null;
    }
    if (tile.type === "category") {
      const category = catalog.categories.find((item) => item.id === tile.ref_id);
      if (!category) return null;
      const label = tile.label || category.name;
      return {
        ...base,
        label,
        icon: "shapes",
        image: base.image || category.thumbnail,
        sub: "Category",
        press: () => push({ kind: "category", id: category.id, title: label }),
      };
    }
    if (tile.type === "collection") {
      const collection = catalog.collections.find((item) => item.id === tile.ref_id);
      if (!collection) return null;
      const label = tile.label || collection.name;
      return {
        ...base,
        label,
        icon: "collection",
        image: base.image || collection.thumbnail,
        sub: "Collection",
        press: () => push({ kind: "collection", id: collection.id, title: label }),
      };
    }
    if (tile.type === "action") {
      const action = ACTIONS.find((item) => item.id === tile.ref_id);
      if (!action) return null;
      return {
        ...base,
        label: tile.label || action.label,
        icon: action.icon,
        color: tile.color || action.color,
        press: () => run_action(action.id as Action, catalog.products),
      };
    }
    return { ...base, label: base.label || "Custom item", icon: "dialpad", press: () => run_action("custom", catalog.products) };
  };

  const browse = (target: View): Item[] => {
    if (target.kind === "categories")
      return catalog.categories.map((category) => ({
        id: category.id,
        label: category.name,
        sub: "",
        icon: "shapes",
        image: category.thumbnail,
        color: "#115e59",
        muted: false,
        press: () => push({ kind: "category", id: category.id, title: category.name }),
      }));
    if (target.kind === "collections")
      return catalog.collections.map((collection) => ({
        id: collection.id,
        label: collection.name,
        sub: "",
        icon: "collection",
        image: collection.thumbnail,
        color: "#075985",
        muted: false,
        press: () => push({ kind: "collection", id: collection.id, title: collection.name }),
      }));
    if (target.kind === "category") {
      const children = catalog.categories
        .filter((category) => category.parent_id === target.id)
        .map((category) => ({
          id: category.id,
          label: category.name,
          sub: "Category",
          icon: "shapes",
          image: category.thumbnail,
          color: "#115e59",
          muted: false,
          press: () => push({ kind: "category", id: category.id, title: category.name }),
        }));
      const items = catalog.products
        .filter((product) => product.categories.includes(target.id))
        .map((product) => product_item(product, product.id, ""));
      return [...children, ...items];
    }
    if (target.kind === "collection") {
      const collection = catalog.collections.find((item) => item.id === target.id);
      const linked = new Set(collection?.linked_products ?? []);
      return catalog.products
        .filter((product) => product.collections.includes(target.id) || linked.has(product.id))
        .map((product) => product_item(product, product.id, ""));
    }
    return catalog.products.map((product) => product_item(product, product.id, ""));
  };

  const items = view
    ? browse(view)
    : tiles_of(page)
        .map(resolve)
        .filter((item): item is Item => item !== null);
  const found = find(items, query);
  const shown_items = found.slice(0, LIMIT);
  const layout = view ? "grid" : (page.view ?? "grid");
  const editable = editing && !view && page.id !== HOME && !page.locked;

  const update = (fn: (pages: Page[]) => Page[]) => set_draft(fn(draft ?? pages));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-11 shrink-0 items-center gap-1">
        {view ? (
          <div className="flex min-w-0 items-center gap-2">
            <Button variant="outline" size="icon-sm" aria-label="Back" onClick={pop}>
              <StArrowLeft size={16} color="currentColor" />
            </Button>
            <button type="button" onClick={go_home} className="truncate text-sm text-muted-foreground hover:text-foreground">
              {page.title}
            </button>
            {views.map((item, index) => (
              <span key={index} className="truncate text-sm">
                <span className="text-muted-foreground"> / </span>
                <span className={index === views.length - 1 ? "font-semibold" : "text-muted-foreground"}>
                  {"title" in item ? item.title : item.kind[0]!.toUpperCase() + item.kind.slice(1)}
                </span>
              </span>
            ))}
          </div>
        ) : (
          <ScrollArea className="min-w-0 flex-1">
            <div className="flex items-center gap-1 pb-1">
              {list.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => set_page(item.id)}
                  className={cn(
                    "h-8 shrink-0 rounded-lg px-3 text-xs font-semibold transition-colors",
                    item.id === page.id ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  {item.title}
                </button>
              ))}
              {editing && (
                <Button variant="ghost" size="sm" onClick={() => set_naming(true)}>
                  <StAdd size={14} color="currentColor" />
                  Page
                </Button>
              )}
            </div>
          </ScrollArea>
        )}
        {editing && !view && page.id !== HOME && <PageMenu page={page} update={update} />}
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div
          className={cn(
            "pb-24 md:pb-4",
            layout === "grid"
              ? "grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6"
              : "grid gap-2",
          )}
        >
          {shown_items.map((item) => (
            <Tile
              key={item.id}
              item={item}
              view={layout}
              editing={editable}
              remove={() => update((list) => remove_tile(list, page.id, item.id))}
              move={(step) => update((list) => move_tile(list, page.id, item.id, step))}
            />
          ))}
          {editable && (
            <button
              type="button"
              onClick={() => set_adding(true)}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl border border-dashed border-border text-xs font-semibold text-muted-foreground hover:bg-muted/60",
                layout === "grid" ? "aspect-square flex-col" : "h-16",
              )}
            >
              <StTilesAdd size={22} color="currentColor" />
              Add tile
            </button>
          )}
        </div>
        {!shown_items.length && !editable && (
          <p className="py-16 text-center text-sm text-muted-foreground">
            {query
              ? `Nothing matches "${query}"`
              : view
                ? catalog.ready
                  ? "Nothing to show here"
                  : "Loading…"
                : editing
                  ? "Unlock this page to add tiles"
                  : "No tiles on this page yet. Use Edit to add some."}
          </p>
        )}
        {found.length > LIMIT && (
          <p className="py-4 text-center text-xs text-muted-foreground">
            Showing the first {LIMIT}. Search to find more.
          </p>
        )}
      </ScrollArea>

      <AddTile
        open={adding}
        close={() => set_adding(false)}
        catalog={catalog}
        add={(tile) => update((list) => add_tile(list, page.id, tile))}
      />
      <PageDialog
        open={naming}
        title="New page"
        initial=""
        close={() => set_naming(false)}
        submit={(title, id) => {
          update((list) => add_page(list, id, title));
          set_page(id);
        }}
      />
    </div>
  );
};

export default Board;

import React from "react";
import { host } from "@use-stall/extensions/host";
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  ScrollArea,
} from "@use-stall/ui";
import { StArrowLeft, StArrowRight, StMoreHorizontal } from "@use-stall/icons";
import type { Catalog } from "../../data/catalog";
import Glyph from "../../components/glyph";
import Thumb from "../../components/thumb";
import { ACTIONS, find, lock_page, remove_page, rename_page, view_page } from "../../lib/tiles";
import type { Page, Tile, TileType } from "../../types";

const { offline_id } = host;

type Draft = Omit<Tile, "position">;

const KINDS: { type: TileType; label: string; icon: string; color: string }[] = [
  { type: "product", label: "Product", icon: "package", color: "#4361ee" },
  { type: "category", label: "Category", icon: "shapes", color: "#115e59" },
  { type: "collection", label: "Collection", icon: "collection", color: "#075985" },
  { type: "action", label: "Action", icon: "tag", color: "#9333ea" },
];

const image = (src: string): Draft["image"] =>
  src && src.length <= 512 ? { type: "image", src } : undefined;

type AddProps = {
  open: boolean;
  close: () => void;
  catalog: Catalog;
  add: (tile: Draft) => void;
};

export const AddTile = ({ open, close, catalog, add }: AddProps) => {
  const [kind, set_kind] = React.useState<TileType | null>(null);
  const [query, set_query] = React.useState("");

  React.useEffect(() => {
    if (!open) {
      set_kind(null);
      set_query("");
    }
  }, [open]);

  const options: { id: string; label: string; image: string; icon: string; color: string; draft: Omit<Draft, "id"> }[] =
    kind === "product"
      ? catalog.products.map((product) => ({
          id: product.id,
          label: product.title,
          image: product.thumbnail,
          icon: "package",
          color: "#4361ee",
          draft: { type: "product", ref_id: product.id, label: product.title.slice(0, 60), image: image(product.thumbnail) },
        }))
      : kind === "category"
        ? catalog.categories.map((category) => ({
            id: category.id,
            label: category.name,
            image: category.thumbnail,
            icon: "shapes",
            color: "#115e59",
            draft: { type: "category", ref_id: category.id, label: category.name.slice(0, 60), color: "#115e59", image: image(category.thumbnail) },
          }))
        : kind === "collection"
          ? catalog.collections.map((collection) => ({
              id: collection.id,
              label: collection.name,
              image: collection.thumbnail,
              icon: "collection",
              color: "#075985",
              draft: { type: "collection", ref_id: collection.id, label: collection.name.slice(0, 60), color: "#075985", image: image(collection.thumbnail) },
            }))
          : ACTIONS.map((action) => ({
              id: action.id,
              label: action.label,
              image: "",
              icon: action.icon,
              color: action.color,
              draft: { type: "action", ref_id: action.id, label: action.label, color: action.color, image: { type: "icon", src: action.icon } },
            }));

  const rows = find(options, query).slice(0, 100);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogPopup className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{kind ? `Add ${KINDS.find((item) => item.type === kind)?.label.toLowerCase()}` : "Add tile"}</DialogTitle>
          <DialogDescription>
            {kind ? "Pick one to put on this page." : "What should the tile open?"}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 px-6 pb-6">
          {kind === null ? (
            KINDS.map((item) => (
              <button
                key={item.type}
                type="button"
                onClick={() => set_kind(item.type)}
                className="flex h-14 items-center gap-3 rounded-xl border border-border px-3 text-left hover:bg-muted/60"
              >
                <div
                  className="flex size-9 items-center justify-center rounded-full"
                  style={{ backgroundColor: `${item.color}20` }}
                >
                  <Glyph name={item.icon} size={18} color={item.color} className="" />
                </div>
                <span className="flex-1 text-sm font-semibold">{item.label}</span>
                <StArrowRight size={16} color="currentColor" />
              </button>
            ))
          ) : (
            <React.Fragment>
              <div className="flex gap-2">
                <Button variant="outline" size="icon" aria-label="Back" onClick={() => set_kind(null)}>
                  <StArrowLeft size={16} color="currentColor" />
                </Button>
                <Input autoFocus value={query} onChange={(event) => set_query(event.target.value)} placeholder="Search" />
              </div>
              <ScrollArea className="h-80">
                <div className="grid gap-1">
                  {rows.map((row) => (
                    <button
                      key={row.id}
                      type="button"
                      onClick={() => {
                        add({ ...row.draft, id: offline_id() });
                        close();
                      }}
                      className="flex h-12 items-center gap-3 rounded-lg px-2 text-left hover:bg-muted/60"
                    >
                      {row.image ? (
                        <Thumb src={row.image} label={row.label} className="size-8" />
                      ) : (
                        <div
                          className="flex size-8 items-center justify-center rounded-full"
                          style={{ backgroundColor: `${row.color}20` }}
                        >
                          <Glyph name={row.icon} size={16} color={row.color} className="" />
                        </div>
                      )}
                      <span className="truncate text-sm">{row.label}</span>
                    </button>
                  ))}
                  {!rows.length && <p className="py-10 text-center text-sm text-muted-foreground">Nothing found</p>}
                </div>
              </ScrollArea>
            </React.Fragment>
          )}
        </div>
      </DialogPopup>
    </Dialog>
  );
};

type PageProps = {
  open: boolean;
  title: string;
  initial: string;
  close: () => void;
  submit: (title: string, id: string) => void;
};

export const PageDialog = ({ open, title, initial, close, submit }: PageProps) => {
  const [value, set_value] = React.useState(initial);

  React.useEffect(() => {
    if (open) set_value(initial);
  }, [open, initial]);

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    const clean = value.trim().slice(0, 40);
    if (!clean) return;
    submit(clean, offline_id());
    close();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogPopup className="sm:max-w-sm">
        <form onSubmit={save}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <div className="px-6 pb-4">
            <Input autoFocus maxLength={40} value={value} onChange={(event) => set_value(event.target.value)} placeholder="Page name" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={!value.trim()}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
};

type MenuProps = {
  page: Page;
  update: (fn: (pages: Page[]) => Page[]) => void;
};

export const PageMenu = ({ page, update }: MenuProps) => {
  const [renaming, set_renaming] = React.useState(false);
  const [deleting, set_deleting] = React.useState(false);
  const locked = page.locked ?? false;

  return (
    <React.Fragment>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon-sm" aria-label="Page options">
            <StMoreHorizontal size={16} color="currentColor" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => set_renaming(true)}>Rename</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => update((pages) => lock_page(pages, page.id, !locked))}>
            {locked ? "Unlock" : "Lock"}
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => update((pages) => view_page(pages, page.id, page.view === "list" ? "grid" : "list"))}
          >
            {page.view === "list" ? "Show as grid" : "Show as list"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive" onSelect={() => set_deleting(true)}>
            Delete page
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <PageDialog
        open={renaming}
        title="Rename page"
        initial={page.title}
        close={() => set_renaming(false)}
        submit={(title) => update((pages) => rename_page(pages, page.id, title))}
      />

      <Dialog open={deleting} onOpenChange={set_deleting}>
        <DialogPopup className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete {page.title}?</DialogTitle>
            <DialogDescription>Its tiles go with it. Nothing changes until you save.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => set_deleting(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                update((pages) => remove_page(pages, page.id));
                set_deleting(false);
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>
    </React.Fragment>
  );
};

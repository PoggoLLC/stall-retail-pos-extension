import { host } from "@use-stall/extensions/host";
import type { UnifiedCatalogType, UnifiedCatalogVariantType } from "@use-stall/types";
import { toast } from "sonner";
import { add, line_of } from "../../lib/cart";
import { by_code } from "../../lib/variants";
import { active, mutate, rate_of } from "../../data/carts";
import { shown } from "../../data/catalog";
import { locked } from "../../data/checkout";
import { useSell } from "../../state";
import type { Action } from "../../types";

const { scan } = host;

const message = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong");

export const editable = async () => {
  const cart = await active();
  if (!cart?.ordered || !(await locked(cart.id))) return true;
  toast.error("This cart has payments. Finish checkout first.");
  return false;
};

export const add_variant = async (
  product: UnifiedCatalogType,
  variant: UnifiedCatalogVariantType,
  quantity: number,
) => {
  if (!(await editable())) return false;
  const cart = await active();
  if (product.track_inventory) {
    const held = cart?.lines.find((line) => line.id === variant.id)?.quantity ?? 0;
    if (held + quantity > variant.inventory.in_stock) {
      toast.error(
        variant.inventory.in_stock > held ? `Only ${variant.inventory.in_stock} in stock` : `${product.title} is out of stock`,
      );
      return false;
    }
  }
  try {
    await mutate((row) => add(row, line_of(product, variant, quantity, rate_of(row.currency))));
    return true;
  } catch (error) {
    toast.error(message(error));
    return false;
  }
};

export const add_product = (product: UnifiedCatalogType) => {
  if (product.variants.length > 1 && product.attributes.length) {
    useSell.getState().open({ kind: "product", id: product.id });
    return;
  }
  const variant = shown(product);
  if (!variant) return toast.error(`${product.title} has nothing to sell`);
  void add_variant(product, variant, 1);
};

export const add_code = (code: string, products: UnifiedCatalogType[]) => {
  const found = by_code(products, code);
  if (!found) return toast.error(`No product matches ${code}`);
  void add_variant(found.product, found.variant, 1).then(
    (added) => added && toast.success(`Added ${found.product.title}`),
  );
};

export const scan_once = async (products: UnifiedCatalogType[]) => {
  try {
    add_code(await scan(), products);
  } catch {
    return;
  }
};

export const run_action = (action: Action, products: UnifiedCatalogType[]) => {
  const sell = useSell.getState();
  if (action === "products" || action === "categories" || action === "collections") return sell.push({ kind: action });
  if (action === "custom") return sell.open({ kind: "custom" });
  if (action === "parked") return sell.open({ kind: "parked" });
  if (action === "customer") return sell.open({ kind: "customer" });
  if (action === "scan") return void scan_once(products);
};

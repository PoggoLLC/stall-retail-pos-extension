import type { UnifiedCatalogType, UnifiedCatalogVariantType } from "@use-stall/types";

export type Selection = Record<string, string>;

const option_of = (variant: UnifiedCatalogVariantType, name: string) =>
  variant.attributes.find((attribute) => attribute.name === name)?.option ?? "";

const matches = (variant: UnifiedCatalogVariantType, selection: Selection) =>
  Object.entries(selection).every(([name, option]) => !option || option_of(variant, name) === option);

export const axes = (product: UnifiedCatalogType) =>
  product.attributes
    .map((attribute) => ({
      name: attribute.name,
      options: attribute.options.filter((option) =>
        product.variants.some((variant) => option_of(variant, attribute.name) === option),
      ),
    }))
    .filter((axis) => axis.options.length > 0);

export const initial = (product: UnifiedCatalogType): Selection => {
  const variant =
    product.variants.find((item) => item.default) ??
    product.variants.find((item) => item.inventory.in_stock > 0) ??
    product.variants[0];
  if (!variant) return {};
  return Object.fromEntries(axes(product).map((axis) => [axis.name, option_of(variant, axis.name)]));
};

export const resolve = (product: UnifiedCatalogType, selection: Selection) => {
  if (product.variants.length === 1) return product.variants[0];
  const names = axes(product).map((axis) => axis.name);
  if (names.some((name) => !selection[name])) return undefined;
  return product.variants.find((variant) => matches(variant, selection));
};

export const available = (product: UnifiedCatalogType, selection: Selection, name: string, option: string) =>
  product.variants.some((variant) =>
    matches(variant, { ...selection, [name]: option }) &&
    (!product.track_inventory || variant.inventory.in_stock > 0),
  );

export const exists = (product: UnifiedCatalogType, selection: Selection, name: string, option: string) =>
  product.variants.some((variant) => matches(variant, { ...selection, [name]: option }));

export const pick = (product: UnifiedCatalogType, selection: Selection, name: string, option: string): Selection => {
  const next = { ...selection, [name]: option };
  if (product.variants.some((variant) => matches(variant, next))) return next;
  const fallback = product.variants.find((variant) => option_of(variant, name) === option);
  if (!fallback) return next;
  return Object.fromEntries(axes(product).map((axis) => [axis.name, option_of(fallback, axis.name)]));
};

export const by_code = (catalog: UnifiedCatalogType[], code: string) => {
  const value = code.trim().toLowerCase();
  if (!value) return undefined;
  for (const product of catalog) {
    const variant = product.variants.find(
      (item) => item.barcode.toLowerCase() === value || item.sku.toLowerCase() === value,
    );
    if (variant) return { product, variant };
  }
  return undefined;
};

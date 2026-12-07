import { host } from "@use-stall/extensions/host";
import type { UnifiedCatalogType, UnifiedCategoryType, UnifiedCollectionType } from "@use-stall/types";

const { db, useLiveQuery } = host;

export type Catalog = {
  products: UnifiedCatalogType[];
  categories: UnifiedCategoryType[];
  collections: UnifiedCollectionType[];
  ready: boolean;
};

const EMPTY: Catalog = { products: [], categories: [], collections: [], ready: false };

export const useCatalog = () =>
  useLiveQuery(
    async (): Promise<Catalog> => {
      const [products, categories, collections] = await Promise.all([
        db.catalog.toArray(),
        db.categories.toArray(),
        db.collections.toArray(),
      ]);
      return {
        products: (products as UnifiedCatalogType[]).sort((a, b) => a.title.localeCompare(b.title)),
        categories: (categories as UnifiedCategoryType[]).sort((a, b) => a.name.localeCompare(b.name)),
        collections: (collections as UnifiedCollectionType[]).sort((a, b) => a.name.localeCompare(b.name)),
        ready: true,
      };
    },
    [],
    EMPTY,
  );

export const sellable = (product: UnifiedCatalogType) => !product.track_inventory || product.stock > 0;

export const shown = (product: UnifiedCatalogType) =>
  product.variants.find((variant) => variant.default) ?? product.variants[0];

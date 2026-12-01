import type { UnifiedCatalogType, UnifiedCatalogVariantType, UnifiedCustomerAddressType } from "@use-stall/types";
import type { Cart, Customer, Delivery, Line } from "../types";
import { convert, round } from "./money";
import { NO_SPLIT } from "./split";

export const ADDRESS: UnifiedCustomerAddressType = {
  address_name: "",
  company: "",
  first_name: "",
  last_name: "",
  address_1: "",
  address_2: "",
  city: "",
  country_code: "",
  province: "",
  postal_code: "",
  metadata: {},
};

export const NO_CUSTOMER: Customer = { id: "", name: "", email: "", phone: "" };

export const NO_DELIVERY: Delivery = { method_id: "", quote_id: "", cost: 0, address: ADDRESS };

export const blank = (id: string, currency: string, staff_id: string): Cart => {
  const now = new Date().toISOString();
  return {
    id,
    currency,
    lines: [],
    customer: NO_CUSTOMER,
    note: "",
    delivery: NO_DELIVERY,
    split: NO_SPLIT,
    ordered: false,
    parked: false,
    parked_at: "",
    staff_id,
    created_at: now,
    updated_at: now,
  };
};

export const unit = (variant: UnifiedCatalogVariantType) =>
  variant.on_sale && variant.sale_price > 0 ? variant.sale_price : variant.price;

export const label = (variant: UnifiedCatalogVariantType) =>
  variant.attributes.map((attribute) => attribute.option).filter(Boolean).join(" / ");

export const line_of = (
  product: UnifiedCatalogType,
  variant: UnifiedCatalogVariantType,
  quantity: number,
  rate: number,
): Line => {
  const base_price = unit(variant);
  const on_sale = variant.on_sale && variant.sale_price > 0 && variant.sale_price < variant.price;
  return {
    id: variant.id,
    kind: "catalog",
    product_id: product.id,
    variant_id: variant.id,
    price_id: variant.price_id,
    sku: variant.sku,
    title: product.title,
    variant: product.variants.length > 1 ? label(variant) || variant.title : "",
    thumbnail: variant.thumbnail || product.thumbnail,
    quantity,
    base_price,
    base_original: variant.price,
    price: convert(base_price, rate),
    original_price: convert(variant.price, rate),
    on_sale,
    tax_class: product.tax_class,
    taxable: product.taxable,
    custom_rate: 0,
    track: product.track_inventory,
    note: "",
  };
};

export const custom_of = (
  id: string,
  input: { title: string; price: number; taxable: boolean; rate: number; note: string },
  currency_rate: number,
): Line => {
  const price = round(input.price);
  const base_price = round(price / (currency_rate || 1));
  return {
    id,
    kind: "custom",
    product_id: "",
    variant_id: "",
    price_id: "",
    sku: "",
    title: input.title.trim() || "Custom item",
    variant: "",
    thumbnail: "",
    quantity: 1,
    base_price,
    base_original: base_price,
    price,
    original_price: price,
    on_sale: false,
    tax_class: "",
    taxable: input.taxable,
    custom_rate: input.taxable ? input.rate : 0,
    track: false,
    note: input.note.trim(),
  };
};

const touch = (cart: Cart, lines: Line[]): Cart => ({ ...cart, lines, updated_at: new Date().toISOString() });

export const add = (cart: Cart, line: Line): Cart => {
  const found = line.kind === "catalog" ? cart.lines.find((item) => item.id === line.id) : undefined;
  if (!found) return touch(cart, [...cart.lines, line]);
  return touch(
    cart,
    cart.lines.map((item) => (item.id === line.id ? { ...item, quantity: item.quantity + line.quantity } : item)),
  );
};

export const set_quantity = (cart: Cart, id: string, quantity: number): Cart => {
  const count = Math.floor(quantity);
  if (count <= 0) return remove(cart, id);
  return touch(
    cart,
    cart.lines.map((item) => (item.id === id && item.kind === "catalog" ? { ...item, quantity: count } : item)),
  );
};

export const set_note = (cart: Cart, id: string, note: string): Cart =>
  touch(
    cart,
    cart.lines.map((item) => (item.id === id ? { ...item, note } : item)),
  );

export const remove = (cart: Cart, id: string): Cart => touch(cart, cart.lines.filter((item) => item.id !== id));

export const reprice = (cart: Cart, currency: string, rate: number): Cart => ({
  ...touch(
    cart,
    cart.lines.map((item) => ({
      ...item,
      price: convert(item.base_price, rate),
      original_price: convert(item.base_original, rate),
    })),
  ),
  currency,
  delivery: currency === cart.currency ? cart.delivery : NO_DELIVERY,
});

export const count = (cart: Cart) => cart.lines.reduce((sum, item) => sum + item.quantity, 0);

export const gross = (cart: Cart) => round(cart.lines.reduce((sum, item) => sum + item.price * item.quantity, 0));

export const hash = async (lines: { variant_id: string; quantity: number }[]) => {
  const text = lines
    .map((line) => `${line.variant_id}x${Number(line.quantity)}`)
    .sort()
    .join("|");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
};

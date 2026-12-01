import type { UnifiedCustomerAddressType } from "@use-stall/types";
import type { Page, Tile } from "./endpoints.gen";

export type { Layout, Page, Pages, Tile } from "./endpoints.gen";

export type TileType = Tile["type"];

export type Action = "products" | "categories" | "collections" | "custom" | "parked" | "customer" | "scan";

export type Board = {
  id: string;
  scope: "staff" | "global" | "local";
  pages: Page[];
  updated_at: string;
  updated_by: string;
};

export type Line = {
  id: string;
  kind: "catalog" | "custom";
  product_id: string;
  variant_id: string;
  price_id: string;
  sku: string;
  title: string;
  variant: string;
  thumbnail: string;
  quantity: number;
  base_price: number;
  base_original: number;
  price: number;
  original_price: number;
  on_sale: boolean;
  tax_class: string;
  taxable: boolean;
  custom_rate: number;
  track: boolean;
  note: string;
};

export type Split = {
  mode: "none" | "equal" | "custom";
  ways: number;
  amounts: number[];
};

export type Delivery = {
  method_id: string;
  quote_id: string;
  cost: number;
  address: UnifiedCustomerAddressType;
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
};

export type Cart = {
  id: string;
  currency: string;
  lines: Line[];
  customer: Customer;
  note: string;
  delivery: Delivery;
  split: Split;
  ordered: boolean;
  parked: boolean;
  parked_at: string;
  staff_id: string;
  created_at: string;
  updated_at: string;
};

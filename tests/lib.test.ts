import { describe, expect, test } from "bun:test";
import { createHash } from "crypto";
import type { UnifiedCatalogType, UnifiedCatalogVariantType } from "@use-stall/types";
import { add, blank, custom_of, gross, hash, line_of, remove, reprice, set_quantity } from "../src/lib/cart";
import { paid_of } from "../src/lib/ledger";
import { add_page, add_tile, home, move_tile, normalize, remove_tile } from "../src/lib/tiles";
import { available, by_code, initial, pick, resolve } from "../src/lib/variants";

const variant = (id: string, attributes: [string, string][], extra: Partial<UnifiedCatalogVariantType> = {}) =>
  ({
    id,
    price_id: `price-${id}`,
    title: attributes.map(([, option]) => option).join(" / "),
    description: "",
    thumbnail: "",
    sku: `SKU-${id}`,
    barcode: `BAR-${id}`,
    price: 10,
    sale_price: 0,
    on_sale: false,
    default: false,
    attributes: attributes.map(([name, option]) => ({ name, option })),
    inventory: { unavailable: 0, committed: 0, in_stock: 5, on_hand: 5 },
    ...extra,
  }) as UnifiedCatalogVariantType;

const shirt = {
  id: "shirt",
  title: "Shirt",
  thumbnail: "shirt.png",
  tax_class: "standard",
  taxable: true,
  track_inventory: true,
  attributes: [
    { name: "Size", options: ["S", "M", "L"] },
    { name: "Color", options: ["Red", "Blue"] },
  ],
  variants: [
    variant("s-red", [["Size", "S"], ["Color", "Red"]], { default: true }),
    variant("m-red", [["Size", "M"], ["Color", "Red"]], { on_sale: true, sale_price: 8 }),
    variant("m-blue", [["Size", "M"], ["Color", "Blue"]], { inventory: { unavailable: 0, committed: 0, in_stock: 0, on_hand: 0 } }),
  ],
  stock: 10,
} as unknown as UnifiedCatalogType;

describe("cart", () => {
  test("adds, merges, edits and removes lines", () => {
    let cart = blank("c1", "USD", "u1");
    const red = shirt.variants[1]!;
    cart = add(cart, line_of(shirt, red, 1, 1));
    cart = add(cart, line_of(shirt, red, 2, 1));
    expect(cart.lines).toHaveLength(1);
    expect(cart.lines[0]!.quantity).toBe(3);
    expect(cart.lines[0]!.price).toBe(8);
    expect(cart.lines[0]!.on_sale).toBe(true);
    expect(cart.lines[0]!.variant).toBe("M / Red");

    cart = add(cart, custom_of("x", { title: "Gift wrap", price: 2.5, taxable: true, rate: 15, note: "" }, 1));
    cart = add(cart, custom_of("y", { title: "", price: 1, taxable: false, rate: 15, note: "" }, 1));
    expect(cart.lines).toHaveLength(3);
    expect(cart.lines[2]!.title).toBe("Custom item");
    expect(cart.lines[2]!.custom_rate).toBe(0);
    expect(gross(cart)).toBe(27.5);

    expect(set_quantity(cart, "x", 4).lines[1]!.quantity).toBe(1);
    expect(set_quantity(cart, red.id, 0).lines).toHaveLength(2);
    expect(remove(cart, "y").lines).toHaveLength(2);
  });

  test("reprices from base prices", () => {
    let cart = add(blank("c1", "USD", "u1"), line_of(shirt, shirt.variants[0]!, 2, 1));
    cart = add(cart, custom_of("x", { title: "Fee", price: 30, taxable: false, rate: 0, note: "" }, 1));
    const zar = reprice(cart, "ZAR", 18.5);
    expect(zar.currency).toBe("ZAR");
    expect(zar.lines[0]!.price).toBe(185);
    expect(zar.lines[1]!.price).toBe(555);
    expect(reprice(zar, "USD", 1).lines.map((line) => line.price)).toEqual([10, 30]);
  });

  test("hash matches the server's cart_hash", async () => {
    const lines = [
      { variant_id: "b", quantity: 2 },
      { variant_id: "", quantity: 1 },
      { variant_id: "a", quantity: 1 },
    ];
    const server = createHash("sha256")
      .update(lines.map((line) => `${line.variant_id}x${line.quantity}`).sort().join("|"))
      .digest("hex");
    expect(await hash(lines)).toBe(server);
  });
});

describe("variants", () => {
  test("starts on the default and resolves a full selection", () => {
    expect(initial(shirt)).toEqual({ Size: "S", Color: "Red" });
    expect(resolve(shirt, { Size: "M", Color: "Red" })?.id).toBe("m-red");
    expect(resolve(shirt, { Size: "L", Color: "Red" })).toBeUndefined();
    expect(resolve(shirt, { Size: "M" })).toBeUndefined();
  });

  test("marks sold-out options and snaps to a real combination", () => {
    expect(available(shirt, { Size: "M" }, "Color", "Blue")).toBe(false);
    expect(available(shirt, { Size: "M" }, "Color", "Red")).toBe(true);
    expect(pick(shirt, { Size: "S", Color: "Red" }, "Color", "Blue")).toEqual({ Size: "M", Color: "Blue" });
  });

  test("finds by barcode or sku", () => {
    expect(by_code([shirt], "bar-m-red")?.variant.id).toBe("m-red");
    expect(by_code([shirt], "SKU-S-RED")?.variant.id).toBe("s-red");
    expect(by_code([shirt], "nope")).toBeUndefined();
  });
});

describe("tiles", () => {
  test("home page carries every action", () => {
    expect(home().tiles?.map((tile) => tile.ref_id)).toContain("parked");
  });

  test("pages and tiles stay ordered and unique", () => {
    let pages = add_page([], "p1", "  Drinks  ");
    expect(pages[0]!.title).toBe("Drinks");
    pages = add_tile(pages, "p1", { id: "t1", type: "product", ref_id: "a", label: "A" });
    pages = add_tile(pages, "p1", { id: "t2", type: "product", ref_id: "a", label: "A" });
    pages = add_tile(pages, "p1", { id: "t3", type: "category", ref_id: "c", label: "C" });
    expect(pages[0]!.tiles?.map((tile) => tile.id)).toEqual(["t1", "t3"]);
    pages = move_tile(pages, "p1", "t3", -1);
    expect(pages[0]!.tiles?.map((tile) => [tile.id, tile.position])).toEqual([["t3", 0], ["t1", 1]]);
    pages = remove_tile(pages, "p1", "t3");
    expect(pages[0]!.tiles?.[0]?.position).toBe(0);
    expect(normalize([home(), ...pages]).map((page) => page.id)).toEqual(["p1"]);
  });
});

describe("ledger", () => {
  test("counts completed sales in the order currency", () => {
    const order = { id: "o", total: 100, currency: "USD", payment: { total_amount: 0, status: "pending" }, metadata: {} } as never;
    const payments = [
      { type: "sale", status: "completed", amount: { value: 40, currency: "USD", rate: 1 } },
      { type: "sale", status: "failed", amount: { value: 60, currency: "USD", rate: 1 } },
      { type: "sale", status: "completed", amount: { value: 370, currency: "ZAR", rate: 18.5 } },
    ] as never[];
    expect(paid_of(order, payments, { ZAR: 18.5 }, "USD")).toBe(60);
  });
});

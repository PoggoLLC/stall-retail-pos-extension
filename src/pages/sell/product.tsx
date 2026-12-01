import React from "react";
import { Button, cn } from "@use-stall/ui";
import { StAdd, StMinus } from "@use-stall/icons";
import type { UnifiedCatalogType } from "@use-stall/types";
import { convert, money } from "../../lib/money";
import { unit } from "../../lib/cart";
import { available, axes, exists, initial, pick, resolve, type Selection } from "../../lib/variants";
import Side from "../../components/side";
import Thumb from "../../components/thumb";
import { add_variant } from "./actions";

type Props = {
  product: UnifiedCatalogType | undefined;
  currency: string;
  rate: number;
  close: () => void;
};

export const ProductSheet = ({ product, currency, rate, close }: Props) => {
  const [selection, set_selection] = React.useState<Selection>({});
  const [quantity, set_quantity] = React.useState(1);
  const [image, set_image] = React.useState("");

  React.useEffect(() => {
    if (!product) return;
    set_selection(initial(product));
    set_quantity(1);
    set_image("");
  }, [product?.id]);

  if (!product) return null;
  const variant = resolve(product, selection);
  const stock = variant?.inventory.in_stock ?? 0;
  const max = product.track_inventory ? stock : 999999;
  const gallery = [product.thumbnail, ...product.images, ...product.variants.map((item) => item.thumbnail)].filter(
    (src, index, list) => src && list.indexOf(src) === index,
  );
  const hero = image || variant?.thumbnail || product.thumbnail;

  const submit = async () => {
    if (!variant) return;
    if (await add_variant(product, variant, quantity)) close();
  };

  return (
    <Side
      open
      close={close}
      title={product.title}
      description={product.brand}
      footer={
        <React.Fragment>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!variant || quantity < 1 || quantity > max}>
            {!variant ? "Pick options" : max < 1 ? "Out of stock" : `Add ${money(convert(unit(variant), rate) * quantity, currency)}`}
          </Button>
        </React.Fragment>
      }
    >
      <div className="grid gap-5">
        <div className="grid gap-2">
          <Thumb src={hero} label={product.title} className="aspect-square max-h-56 w-full" />
          {gallery.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {gallery.map((src) => (
                <button key={src} type="button" onClick={() => set_image(src)} className="shrink-0">
                  <Thumb
                    src={src}
                    label={product.title}
                    className={cn("size-12 border-2", src === hero ? "border-primary" : "border-transparent")}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {variant && (
          <div className="flex items-baseline justify-between">
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-semibold tabular-nums">{money(convert(unit(variant), rate), currency)}</span>
              {variant.on_sale && variant.sale_price < variant.price && (
                <span className="text-sm text-muted-foreground line-through tabular-nums">
                  {money(convert(variant.price, rate), currency)}
                </span>
              )}
            </div>
            {product.track_inventory && (
              <span className={cn("text-xs", stock > 0 ? "text-muted-foreground" : "text-destructive")}>
                {stock > 0 ? `${stock} in stock` : "Out of stock"}
              </span>
            )}
          </div>
        )}

        {axes(product).map((axis) => (
          <div key={axis.name} className="grid gap-2">
            <p className="text-xs font-semibold text-muted-foreground">{axis.name}</p>
            <div className="flex flex-wrap gap-2">
              {axis.options.map((option) => {
                const chosen = selection[axis.name] === option;
                const real = exists(product, selection, axis.name, option);
                const left = available(product, selection, axis.name, option);
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => set_selection(pick(product, selection, axis.name, option))}
                    className={cn(
                      "h-9 rounded-lg border px-3 text-sm transition-colors",
                      chosen ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted/60",
                      !real && !chosen && "border-dashed text-muted-foreground",
                      real && !left && !chosen && "text-muted-foreground line-through",
                    )}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <div className="flex items-center justify-between rounded-xl border border-border p-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Less"
            disabled={quantity <= 1}
            onClick={() => set_quantity((value) => Math.max(1, value - 1))}
          >
            <StMinus size={16} color="currentColor" />
          </Button>
          <span className="text-lg font-semibold tabular-nums">{quantity}</span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="More"
            disabled={quantity >= max}
            onClick={() => set_quantity((value) => Math.min(max, value + 1))}
          >
            <StAdd size={16} color="currentColor" />
          </Button>
        </div>
      </div>
    </Side>
  );
};

import React from "react";
import {
  StBarcode,
  StBasket,
  StCollection,
  StDialPad,
  StInvoice2,
  StPackage,
  StShapes,
  StTag,
  StUser,
} from "@use-stall/icons";

const ICONS = {
  barcode: StBarcode,
  basket: StBasket,
  collection: StCollection,
  dialpad: StDialPad,
  invoice: StInvoice2,
  package: StPackage,
  shapes: StShapes,
  tag: StTag,
  user: StUser,
};

type Props = { name: string; size: number; color: string; className: string };

const Glyph = ({ name, size, color, className }: Props) => {
  const Icon = ICONS[name as keyof typeof ICONS] ?? StTag;
  return <Icon size={size} color={color} className={className} />;
};

export default React.memo(Glyph);

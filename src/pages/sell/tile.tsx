import React from "react";
import { cn } from "@use-stall/ui";
import { StArrowLeft, StArrowRight, StDeleteIcon2 } from "@use-stall/icons";
import Glyph from "../../components/glyph";
import Thumb from "../../components/thumb";

export type Item = {
  id: string;
  label: string;
  sub: string;
  icon: string;
  image: string;
  color: string;
  muted: boolean;
  press: () => void;
};

type Props = {
  item: Item;
  view: "grid" | "list";
  editing: boolean;
  remove: () => void;
  move: (step: number) => void;
};

const Tile = ({ item, view, editing, remove, move }: Props) => {
  const visual = item.image ? (
    <Thumb src={item.image} label={item.label} className={view === "grid" ? "size-12" : "size-10"} />
  ) : (
    <div
      className={cn("flex shrink-0 items-center justify-center rounded-full", view === "grid" ? "size-12" : "size-10")}
      style={{ backgroundColor: `${item.color}20` }}
    >
      <Glyph name={item.icon} size={view === "grid" ? 22 : 18} color={item.color} className="" />
    </div>
  );

  return (
    <div className="relative">
      <button
        type="button"
        disabled={editing || item.muted}
        onClick={item.press}
        className={cn(
          "w-full rounded-xl border border-border bg-background text-left transition-colors hover:bg-muted/60 active:scale-[0.98] disabled:active:scale-100",
          view === "grid" ? "flex aspect-square flex-col justify-between p-3" : "flex h-16 items-center gap-3 px-3",
          item.muted && "opacity-40",
        )}
      >
        {visual}
        <div className="min-w-0 flex-1">
          <p className={cn("truncate font-semibold", view === "grid" ? "text-xs" : "text-sm")}>{item.label}</p>
          {item.sub && <p className="truncate text-[11px] text-muted-foreground tabular-nums">{item.sub}</p>}
        </div>
      </button>

      {editing && (
        <div className="absolute inset-0 flex items-end justify-between rounded-xl bg-black/40 p-1.5">
          <button
            type="button"
            aria-label="Move back"
            onClick={() => move(-1)}
            className="flex size-7 items-center justify-center rounded-full bg-background/90"
          >
            <StArrowLeft size={14} color="currentColor" />
          </button>
          <button
            type="button"
            aria-label="Remove tile"
            onClick={remove}
            className="flex size-7 items-center justify-center rounded-full bg-destructive text-white"
          >
            <StDeleteIcon2 size={14} color="currentColor" />
          </button>
          <button
            type="button"
            aria-label="Move forward"
            onClick={() => move(1)}
            className="flex size-7 items-center justify-center rounded-full bg-background/90"
          >
            <StArrowRight size={14} color="currentColor" />
          </button>
        </div>
      )}
    </div>
  );
};

export default React.memo(Tile);

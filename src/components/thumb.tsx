import React from "react";
import { cn } from "@use-stall/ui";

type Props = { src: string; label: string; className: string };

const Thumb = ({ src, label, className }: Props) => {
  const [broken, set_broken] = React.useState(false);
  const initials = label
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("");

  if (!src || broken)
    return (
      <div
        className={cn(
          "flex shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-semibold text-muted-foreground",
          className,
        )}
      >
        {initials || "·"}
      </div>
    );

  return (
    <img
      src={src}
      alt={label}
      loading="lazy"
      onError={() => set_broken(true)}
      className={cn("shrink-0 rounded-lg bg-muted object-cover", className)}
    />
  );
};

export default React.memo(Thumb);

import React from "react";
import { host } from "@use-stall/extensions/host";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
} from "@use-stall/ui";
import { StArrowBack, StBarcode, StEdit, StSearching } from "@use-stall/icons";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import type { UnifiedCatalogType } from "@use-stall/types";
import { reset, save } from "../../data/board";
import { useSell } from "../../state";
import type { Board } from "../../types";
import { scan_once } from "./actions";

const { can } = host;

const MotionButton = motion.create(Button);

const message = (error: unknown) => (error instanceof Error ? error.message : "Couldn't save the layout");

type Props = { board: Board; online: boolean; products: UnifiedCatalogType[] };

const Toolbar = ({ board, online, products }: Props) => {
  const navigate = useNavigate();
  const { query, set_query, draft, set_draft, set_page } = useSell();
  const [shared, set_shared] = React.useState(false);
  const [saving, set_saving] = React.useState(false);

  React.useEffect(() => {
    can("device_profiles", "update")
      .then(set_shared)
      .catch(() => set_shared(false));
  }, []);

  const store = async (scope: "staff" | "global") => {
    if (!draft) return;
    set_saving(true);
    try {
      await save(draft, scope);
      set_draft(null);
      toast.success(scope === "global" ? "Saved for everyone" : "Layout saved");
    } catch (error) {
      toast.error(message(error));
    } finally {
      set_saving(false);
    }
  };

  const restore = async () => {
    set_saving(true);
    try {
      await reset();
      set_draft(null);
      set_page("actions");
      toast.success("Using the shared layout");
    } catch (error) {
      toast.error(message(error));
    } finally {
      set_saving(false);
    }
  };

  return (
    <div className="flex h-11 shrink-0 items-center gap-2">
      <MotionButton
        layoutId="extension-runtime-back"
        variant="outline"
        size="icon"
        aria-label="Back"
        onClick={() => navigate(-1)}
        className="size-10"
      >
        <StArrowBack size={18} color="currentColor" />
      </MotionButton>

      <div className="relative min-w-0 flex-1">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground">
          <StSearching size={16} color="currentColor" />
        </span>
        <Input
          value={query}
          onChange={(event) => set_query(event.target.value)}
          placeholder="Quick find"
          className="h-10 pl-9"
        />
      </div>

      {draft ? (
        <React.Fragment>
          <Button variant="outline" className="h-10" disabled={saving} onClick={() => set_draft(null)}>
            Cancel
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="h-10" disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => store("staff")}>Save for me</DropdownMenuItem>
              {shared && <DropdownMenuItem onSelect={() => store("global")}>Save for everyone</DropdownMenuItem>}
              {board.scope === "staff" && (
                <React.Fragment>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={restore}>Use the shared layout</DropdownMenuItem>
                </React.Fragment>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </React.Fragment>
      ) : (
        <React.Fragment>
          <Button variant="outline" size="icon" aria-label="Scan" className="size-10" onClick={() => scan_once(products)}>
            <StBarcode size={18} color="currentColor" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Edit tiles"
            className="size-10"
            disabled={!online}
            title={online ? "Edit tiles" : "Editing tiles needs a connection"}
            onClick={() => set_draft(board.pages)}
          >
            <StEdit size={18} color="currentColor" />
          </Button>
        </React.Fragment>
      )}
    </div>
  );
};

export default Toolbar;

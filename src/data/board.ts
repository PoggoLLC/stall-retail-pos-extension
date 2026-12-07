import React from "react";
import { host } from "@use-stall/extensions/host";
import type { Board, Layout, Page } from "../types";
import { normalize } from "../lib/tiles";

const { endpoints, store, useLiveQuery } = host;

const KEY = "layout";

const cache = () => store.collection<Board>("tiles");

const EMPTY: Board = { id: KEY, scope: "local", pages: [], updated_at: "", updated_by: "" };

const keep = async (layout: Layout) => {
  const board: Board = {
    id: KEY,
    scope: layout.data.scope,
    pages: normalize(layout.data.pages),
    updated_at: layout.data.updated_at ?? "",
    updated_by: layout.data.updated_by ?? "",
  };
  await cache().put(board);
  return board;
};

export const refresh = async () => keep(await endpoints.tiles.get("/tiles"));

export const save = async (pages: Page[], scope: "staff" | "global") => {
  const body = { pages: normalize(pages) };
  return keep(
    scope === "global"
      ? await endpoints.tiles.put("/tiles/global", { body })
      : await endpoints.tiles.put("/tiles", { body }),
  );
};

export const reset = async () => keep(await endpoints.tiles.delete("/tiles"));

export const useBoard = () => {
  const board = useLiveQuery(async () => (await cache().get(KEY)) ?? EMPTY, [], EMPTY);
  const [state, set_state] = React.useState<"loading" | "online" | "offline">("loading");

  React.useEffect(() => {
    let live = true;
    refresh()
      .then(() => live && set_state("online"))
      .catch(() => live && set_state("offline"));
    return () => {
      live = false;
    };
  }, []);

  return { board, state };
};

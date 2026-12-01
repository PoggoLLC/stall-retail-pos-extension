import React from "react";
import { register, scan, session, useLiveQuery } from "@use-stall/host";
import { Button, Sheet, SheetPanel, SheetPopup, SheetTitle } from "@use-stall/ui";
import { StPosCashier } from "@use-stall/icons";
import type { RuntimeProps } from "@use-stall/types";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { money } from "../../lib/money";
import { count } from "../../lib/cart";
import { rate_of, useCart } from "../../data/carts";
import { useBoard } from "../../data/board";
import { useCatalog } from "../../data/catalog";
import { locked } from "../../data/checkout";
import { useTotals } from "../../data/totals";
import { useSell } from "../../state";
import { add_code } from "./actions";
import Board from "./board";
import CartPanel from "./cart";
import { CustomSheet } from "./custom";
import { CustomerSheet } from "./customer";
import { LineSheet, NoteSheet } from "./line";
import { ParkedSheet } from "./parked";
import { ProductSheet } from "./product";
import Toolbar from "./toolbar";

const variants = {
  initial: { opacity: 0, x: 16 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 16 },
};

const SellPage = ({ base_currency }: RuntimeProps) => {
  const navigate = useNavigate();
  const [drawer, set_drawer] = React.useState<"loading" | "open" | "closed">("loading");
  const catalog = useCatalog();
  const cart = useCart() ?? undefined;
  const { board, state } = useBoard();
  const { panel, close } = useSell();
  const totals = useTotals(cart);
  const currency = cart?.currency || session.currency() || base_currency;
  const rate = rate_of(currency);
  const blocked = useLiveQuery(() => (cart?.ordered ? locked(cart.id) : false), [cart?.id, cart?.ordered], false);
  const products = React.useRef(catalog.products);
  products.current = catalog.products;

  React.useEffect(() => {
    register
      .active()
      .then((row) => set_drawer(row ? "open" : "closed"))
      .catch(() => set_drawer("closed"));
  }, []);

  React.useEffect(() => scan.on((code) => add_code(code, products.current)), []);

  React.useEffect(() => () => useSell.getState().set_draft(null), []);

  if (drawer !== "open")
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-5 text-center">
        {drawer === "loading" ? (
          <p className="text-sm text-muted-foreground">Checking the register…</p>
        ) : (
          <React.Fragment>
            <div className="flex size-14 items-center justify-center rounded-full bg-muted">
              <StPosCashier size={26} color="currentColor" />
            </div>
            <div className="grid gap-1">
              <h1 className="text-lg font-semibold">Open the register first</h1>
              <p className="max-w-sm text-sm text-muted-foreground">
                Sales are recorded against the cash drawer, so this device needs an open register session.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => navigate(-1)}>
                Go back
              </Button>
              <Button onClick={() => navigate("/register-sessions")}>Open register</Button>
            </div>
          </React.Fragment>
        )}
      </div>
    );

  const product = panel.kind === "product" ? catalog.products.find((item) => item.id === panel.id) : undefined;

  return (
    <motion.div
      variants={variants}
      initial="initial"
      animate="animate"
      exit="exit"
      key="sell"
      className="flex h-full w-full gap-4 overflow-hidden p-4 md:p-5"
    >
      <section className="flex min-w-0 flex-1 flex-col gap-3">
        <Toolbar board={board} online={state === "online"} products={catalog.products} />
        {state === "offline" && !board.pages.length && (
          <p className="text-xs text-muted-foreground">Offline. Your saved tiles will load when you reconnect.</p>
        )}
        <Board catalog={catalog} pages={board.pages} currency={currency} rate={rate} />
      </section>

      <aside className="hidden w-[340px] shrink-0 rounded-2xl border border-border bg-background p-4 md:flex lg:w-96">
        <CartPanel cart={cart} locked={blocked} />
      </aside>

      <div className="fixed inset-x-4 bottom-4 z-20 md:hidden">
        <Button size="lg" className="h-14 w-full justify-between text-base" onClick={() => useSell.getState().open({ kind: "cart" })}>
          <span>Cart · {cart ? count(cart) : 0}</span>
          <span className="tabular-nums">{money(totals.total, currency)}</span>
        </Button>
      </div>

      <Sheet open={panel.kind === "cart"} onOpenChange={(next) => !next && close()}>
        <SheetPopup side="bottom" className="h-[90dvh]">
          <SheetTitle className="sr-only">Cart</SheetTitle>
          <SheetPanel className="h-full">
            <CartPanel cart={cart} locked={blocked} />
          </SheetPanel>
        </SheetPopup>
      </Sheet>

      {panel.kind === "product" && <ProductSheet product={product} currency={currency} rate={rate} close={close} />}
      {panel.kind === "custom" && <CustomSheet currency={currency} close={close} />}
      {panel.kind === "customer" && <CustomerSheet close={close} />}
      {panel.kind === "parked" && <ParkedSheet close={close} />}
      {panel.kind === "line" && <LineSheet cart={cart} id={panel.id} close={close} />}
      {panel.kind === "note" && <NoteSheet cart={cart} close={close} />}
    </motion.div>
  );
};

export default React.memo(SellPage);

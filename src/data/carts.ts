import { host } from "@use-stall/extensions/host";
import type { Cart } from "../types";
import { blank, reprice } from "../lib/cart";

const { offline_id, session, store, useLiveQuery } = host;

export const carts = () => store.collection<Cart>("carts");

export const rate_of = (currency: string) => {
  const base = session.currency();
  return !currency || currency === base ? 1 : (session.rates()[currency] ?? 1);
};

const fresh = () => blank(offline_id(), session.active_currency(), session.user()?.id ?? "");

export const active = async () => {
  const rows = await carts().where((row) => !row.parked).toArray();
  return rows.sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0];
};

let queue: Promise<unknown> = Promise.resolve();

const serial = <T>(fn: () => Promise<T>) => {
  const run = queue.then(fn);
  queue = run.catch(() => undefined);
  return run;
};

export const mutate = (fn: (cart: Cart) => Cart) =>
  serial(async () => {
    const next = fn((await active()) ?? fresh());
    await carts().put(next);
    return next;
  });

export const useCart = () => useLiveQuery(async () => (await active()) ?? null, []);

export const useParked = () =>
  useLiveQuery(
    async () =>
      (await carts().where((row) => row.parked).toArray()).sort((a, b) => b.parked_at.localeCompare(a.parked_at)),
    [],
    [] as Cart[],
  );

export const park = () =>
  serial(async () => {
    const current = await active();
    if (!current || !current.lines.length) return;
    const now = new Date().toISOString();
    await carts().put({ ...current, parked: true, parked_at: now, updated_at: now });
  });

export const resume = (id: string) =>
  serial(async () => {
    const current = await active();
    if (current && current.lines.length) throw new Error("Park or clear the current cart first");
    const row = await carts().get(id);
    if (!row) throw new Error("This parked cart no longer exists");
    if (current) await carts().delete(current.id);
    const next = row.ordered ? row : reprice(row, row.currency, rate_of(row.currency));
    await carts().put({ ...next, parked: false, parked_at: "", updated_at: new Date().toISOString() });
  });

export const discard = (id: string) => serial(() => carts().delete(id));

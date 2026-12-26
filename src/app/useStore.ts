import { createContext } from "preact";
import { useContext, useEffect, useState } from "preact/hooks";
import type { State } from "./state.ts";
import type { Store } from "./store.ts";

export const StoreContext = createContext<Store | null>(null);

export const useStoreActions = (): Store => {
  const store = useContext(StoreContext);
  if (!store) throw new Error("no store");
  return store;
};

/** The part of the state `select` picks, re-read when the store changes. */
export function useStore<T>(select: (state: State) => T): T {
  const store = useStoreActions();
  const [value, setValue] = useState(() => select(store.get()));
  useEffect(() => {
    const read = () => {
      const next = select(store.get());
      setValue((old: T) => (Object.is(old, next) ? old : next));
    };
    read();
    return store.subscribe(read);
  }, [store]);
  return value;
}

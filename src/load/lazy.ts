import { useEffect, useState } from "preact/hooks";

/** A part that is fetched as its own file the first time `wanted` is true, so the first page does not carry it. */
export function useLazy<T>(load: () => Promise<T>, wanted: boolean): T | null {
  const [part, setPart] = useState<T | null>(null);
  useEffect(() => {
    if (wanted && !part) void load().then(setPart);
  }, [wanted]);
  return part;
}

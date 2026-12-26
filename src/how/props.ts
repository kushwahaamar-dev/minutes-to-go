import type { ListInfo } from "../core/types.ts";

export interface HowProps {
  /** Every city's list information, or null while the lists load. */
  lists: { id: string; name: string; info: ListInfo }[] | null;
}

import { createContext, useContext, useRef } from "react";
import type { SlotAt } from "./islands";

/**
 * What the island map remembers while it is closed (entering a floor, or the Office view): cluster order, each repo's
 * slot, each agent's seat and which islands have risen. Without it every visit rebuilt the map, so islands rose again
 * and closed their gaps.
 */
export interface IslandMemory {
  clusterOrder: string[];
  slots: Map<string, SlotAt>;
  readonly seats: Map<string, ReadonlyMap<string, number>>;
  readonly risen: Set<string>;
}

export const newIslandMemory = (): IslandMemory => ({ clusterOrder: [], slots: new Map(), seats: new Map(), risen: new Set() });

/** Given by App for the whole run; absent (tests), each map keeps its own. */
export const IslandMemoryContext = createContext<IslandMemory | null>(null);

export function useIslandMemory(): IslandMemory {
  const shared = useContext(IslandMemoryContext);
  const own = useRef<IslandMemory | null>(null);
  if (shared !== null) return shared;
  own.current ??= newIslandMemory();
  return own.current;
}

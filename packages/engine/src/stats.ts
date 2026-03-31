import type { UnitKind } from "./types.js";

/** ASC-style weapon: one attack value, valid distances in hexes (inclusive). */
export type UnitStats = {
  movementPoints: number;
  attack: number;
  defense: number;
  minRange: number;
  maxRange: number;
};

const STATS: Record<UnitKind, UnitStats> = {
  infantry: {
    movementPoints: 3,
    attack: 4,
    defense: 6,
    minRange: 1,
    maxRange: 1,
  },
  tank: {
    movementPoints: 6,
    attack: 8,
    defense: 5,
    minRange: 1,
    maxRange: 1,
  },
  artillery: {
    movementPoints: 3,
    attack: 7,
    defense: 2,
    minRange: 2,
    maxRange: 5,
  },
};

export function statsFor(kind: UnitKind): UnitStats {
  return STATS[kind];
}

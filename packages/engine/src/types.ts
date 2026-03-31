import type { OffsetCoord } from "./hex.js";

export type PlayerId = 0 | 1;

export type UnitKind = "infantry" | "tank" | "artillery";

export type Unit = {
  readonly id: string;
  readonly owner: PlayerId;
  readonly kind: UnitKind;
  readonly col: number;
  readonly row: number;
  /** 1–10 steps; combat scales lightly */
  readonly strength: number;
  readonly hasMoved: boolean;
  readonly hasAttacked: boolean;
};

export type GamePhase = "playing" | "ended";

export type GameState = {
  readonly cols: number;
  readonly rows: number;
  readonly moveCostPerStep: number;
  readonly currentPlayer: PlayerId;
  readonly units: readonly Unit[];
  readonly phase: GamePhase;
  readonly winner: PlayerId | null;
  readonly turnNumber: number;
  readonly log: readonly string[];
};

export type Command =
  | { type: "move"; unitId: string; to: OffsetCoord }
  | { type: "attack"; attackerId: string; defenderId: string }
  | { type: "endTurn" };

export type CommandResult =
  | { ok: true; state: GameState }
  | { ok: false; error: string };

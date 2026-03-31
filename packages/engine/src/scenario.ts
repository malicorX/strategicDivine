import type { GameState, Unit } from "./types.js";

/** Small board: player 0 left, player 1 right, one of each unit type. */
export function createSkirmishState(): GameState {
  const cols = 10;
  const rows = 6;
  const units: Unit[] = [
    {
      id: "p0-infantry",
      owner: 0,
      kind: "infantry",
      col: 1,
      row: 2,
      strength: 10,
      hasMoved: false,
      hasAttacked: false,
    },
    {
      id: "p0-tank",
      owner: 0,
      kind: "tank",
      col: 1,
      row: 3,
      strength: 10,
      hasMoved: false,
      hasAttacked: false,
    },
    {
      id: "p0-artillery",
      owner: 0,
      kind: "artillery",
      col: 0,
      row: 2,
      strength: 10,
      hasMoved: false,
      hasAttacked: false,
    },
    {
      id: "p1-infantry",
      owner: 1,
      kind: "infantry",
      col: 8,
      row: 2,
      strength: 10,
      hasMoved: false,
      hasAttacked: false,
    },
    {
      id: "p1-tank",
      owner: 1,
      kind: "tank",
      col: 8,
      row: 3,
      strength: 10,
      hasMoved: false,
      hasAttacked: false,
    },
    {
      id: "p1-artillery",
      owner: 1,
      kind: "artillery",
      col: 9,
      row: 3,
      strength: 10,
      hasMoved: false,
      hasAttacked: false,
    },
  ];

  return {
    cols,
    rows,
    moveCostPerStep: 1,
    currentPlayer: 0,
    units,
    phase: "playing",
    winner: null,
    turnNumber: 1,
    log: [
      "Skirmish started — sequential turns (host moves first). Eliminate the enemy to win.",
      "Turn 1 — Player 1 (host): move and fight, then click End turn.",
    ],
  };
}

import {
  hexDistance,
  inBounds,
  neighborsOddR,
  type OffsetCoord,
} from "./hex.js";
import { statsFor } from "./stats.js";
import type { Command, CommandResult, GameState, PlayerId, Unit } from "./types.js";

export function sortedUnits(units: readonly Unit[]): Unit[] {
  return [...units].sort((a, b) => a.id.localeCompare(b.id));
}

export function unitAt(
  state: GameState,
  col: number,
  row: number,
): Unit | undefined {
  return state.units.find((u) => u.col === col && u.row === row);
}

export function reachableHexes(state: GameState, unitId: string): OffsetCoord[] {
  const u = state.units.find((x) => x.id === unitId);
  if (!u || u.hasMoved) return [];
  const st = statsFor(u.kind);
  const start: OffsetCoord = { col: u.col, row: u.row };
  const cost = state.moveCostPerStep;
  const maxMp = st.movementPoints;

  type Key = string;
  const best = new Map<Key, number>();
  const key = (c: OffsetCoord) => `${c.col},${c.row}`;
  const q: Array<{ c: OffsetCoord; spent: number }> = [{ c: start, spent: 0 }];
  best.set(key(start), 0);
  const reachable: OffsetCoord[] = [];

  while (q.length) {
    const cur = q.shift()!;
    if (cur.spent > 0 && !occupiedByFriendly(state, u.owner, cur.c)) {
      const occ = unitAt(state, cur.c.col, cur.c.row);
      if (!occ) reachable.push(cur.c);
    }
    if (cur.spent >= maxMp) continue;
    for (const n of neighborsOddR(cur.c)) {
      if (!inBounds(n, state.cols, state.rows)) continue;
      const nextSpent = cur.spent + cost;
      if (nextSpent > maxMp) continue;
      const occ = unitAt(state, n.col, n.row);
      if (occ && occ.owner === u.owner) continue;
      if (occ && occ.owner !== u.owner) continue;
      const k = key(n);
      const prev = best.get(k);
      if (prev !== undefined && prev <= nextSpent) continue;
      best.set(k, nextSpent);
      q.push({ c: n, spent: nextSpent });
    }
  }

  const out = reachable.filter(
    (h) => !(h.col === u.col && h.row === u.row),
  );
  return dedupeOffsets(out);
}

function occupiedByFriendly(
  state: GameState,
  owner: PlayerId,
  c: OffsetCoord,
): boolean {
  const occ = unitAt(state, c.col, c.row);
  return !!occ && occ.owner === owner;
}

function dedupeOffsets(xs: OffsetCoord[]): OffsetCoord[] {
  const seen = new Set<string>();
  const out: OffsetCoord[] = [];
  for (const x of xs) {
    const k = `${x.col},${x.row}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(x);
  }
  return out;
}

/** Enemy units in weapon range (minRange ≤ hex distance ≤ maxRange). */
export function validAttackTargets(state: GameState, attackerId: string): string[] {
  const a = state.units.find((x) => x.id === attackerId);
  if (!a || a.hasAttacked) return [];
  const st = statsFor(a.kind);

  const ids: string[] = [];
  for (const u of state.units) {
    if (u.owner === a.owner) continue;
    const d = hexDistance({ col: a.col, row: a.row }, { col: u.col, row: u.row });
    if (d < st.minRange || d > st.maxRange) continue;
    ids.push(u.id);
  }
  return ids.sort((x, y) => x.localeCompare(y));
}

export function canActForPlayer(state: GameState, owner: PlayerId): boolean {
  return state.phase === "playing" && state.currentPlayer === owner;
}

function clampStrength(s: number): number {
  return Math.max(0, s);
}

function applyDamage(u: Unit, damage: number): Unit | null {
  const next = clampStrength(u.strength - damage);
  if (next <= 0) return null;
  return { ...u, strength: next };
}

function combatDamage(attacker: Unit, defender: Unit): number {
  const sa = statsFor(attacker.kind);
  const sd = statsFor(defender.kind);
  const atk = sa.attack;
  const def = sd.defense;
  return Math.max(
    1,
    atk -
      def +
      Math.floor(attacker.strength / 10) -
      Math.floor(defender.strength / 10),
  );
}

export function withLog(state: GameState, line: string): GameState {
  return { ...state, log: [...state.log, line] };
}

export function checkWinner(state: GameState): GameState {
  const p0 = state.units.filter((u) => u.owner === 0).length;
  const p1 = state.units.filter((u) => u.owner === 1).length;
  if (p0 === 0) {
    return {
      ...state,
      phase: "ended",
      winner: 1,
      log: [...state.log, "Player 2 wins — all enemy units eliminated."],
    };
  }
  if (p1 === 0) {
    return {
      ...state,
      phase: "ended",
      winner: 0,
      log: [...state.log, "Player 1 wins — all enemy units eliminated."],
    };
  }
  return state;
}

export function replaceUnits(state: GameState, nextUnits: Unit[]): GameState {
  const sorted = sortedUnits(nextUnits);
  return checkWinner({ ...state, units: sorted });
}

export function applyCommand(state: GameState, cmd: Command): CommandResult {
  if (state.phase !== "playing") {
    return { ok: false, error: "Game has ended." };
  }

  if (cmd.type === "endTurn") {
    const nextPlayer: PlayerId = state.currentPlayer === 0 ? 1 : 0;
    const reset = state.units.map((u) =>
      u.owner === nextPlayer
        ? { ...u, hasMoved: false, hasAttacked: false }
        : u,
    );
    const nextTurn = nextPlayer === 0 ? state.turnNumber + 1 : state.turnNumber;
    let s: GameState = {
      ...state,
      currentPlayer: nextPlayer,
      units: sortedUnits(reset),
      turnNumber: nextTurn,
    };
    s = checkWinner(s);
    if (s.phase !== "ended") {
      s = withLog(
        s,
        `Turn ${nextTurn} — Player ${nextPlayer + 1}'s turn.`,
      );
    }
    return { ok: true, state: s };
  }

  let owner: PlayerId | null = null;
  if (cmd.type === "move") {
    owner = state.units.find((x) => x.id === cmd.unitId)?.owner ?? null;
  } else if (cmd.type === "attack") {
    owner = state.units.find((x) => x.id === cmd.attackerId)?.owner ?? null;
  }
  if (owner === null) return { ok: false, error: "Unit not found." };
  if (!canActForPlayer(state, owner)) {
    return { ok: false, error: "Not your turn." };
  }

  if (cmd.type === "move") {
    const u = state.units.find((x) => x.id === cmd.unitId)!;
    if (u.hasMoved) return { ok: false, error: "Unit already moved." };
    if (!inBounds(cmd.to, state.cols, state.rows)) {
      return { ok: false, error: "Out of bounds." };
    }
    if (unitAt(state, cmd.to.col, cmd.to.row)) {
      return { ok: false, error: "Destination occupied." };
    }
    const reach = reachableHexes(state, u.id);
    const okDest = reach.some((h) => h.col === cmd.to.col && h.row === cmd.to.row);
    if (!okDest) return { ok: false, error: "Illegal move." };
    const moved: Unit = {
      ...u,
      col: cmd.to.col,
      row: cmd.to.row,
      hasMoved: true,
    };
    let s = replaceUnits(
      state,
      state.units.map((x) => (x.id === u.id ? moved : x)),
    );
    s = withLog(
      s,
      `P${owner + 1} moved ${u.kind} ${u.id} to (${cmd.to.col},${cmd.to.row}).`,
    );
    return { ok: true, state: s };
  }

  if (cmd.type === "attack") {
    const attacker = state.units.find((x) => x.id === cmd.attackerId)!;
    const defender = state.units.find((x) => x.id === cmd.defenderId);
    if (!defender) return { ok: false, error: "Defender not found." };
    if (defender.owner === attacker.owner) {
      return { ok: false, error: "Cannot attack friendly unit." };
    }
    if (attacker.hasAttacked) return { ok: false, error: "Already attacked." };
    const valid = validAttackTargets(state, attacker.id);
    if (!valid.includes(defender.id)) {
      const st = statsFor(attacker.kind);
      return {
        ok: false,
        error: `Target out of range (weapon ${st.minRange}–${st.maxRange} hex).`,
      };
    }
    const dmg = combatDamage(attacker, defender);
    const defAfter = applyDamage(defender, dmg);
    const atkAfter: Unit = { ...attacker, hasAttacked: true };
    let units = state.units
      .filter((x) => x.id !== defender.id)
      .map((x) => (x.id === attacker.id ? atkAfter : x));
    if (defAfter) units = [...units, defAfter];
    let s = replaceUnits(state, units);
    s = withLog(
      s,
      `P${owner + 1} ${attacker.kind} hit ${defender.kind} for ${dmg}${defAfter ? ` (left ${defAfter.strength})` : " — destroyed"}.`,
    );
    return { ok: true, state: s };
  }

  return { ok: false, error: "Unknown command." };
}

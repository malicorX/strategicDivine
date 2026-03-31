import { describe, expect, it } from "vitest";
import { createSkirmishState } from "./scenario.js";
import { applyCommand, reachableHexes } from "./rules.js";

describe("applyCommand", () => {
  it("rejects wrong player moving", () => {
    const s = createSkirmishState();
    const p1Inf = s.units.find((u) => u.id === "p1-infantry")!;
    const r = applyCommand(s, {
      type: "move",
      unitId: p1Inf.id,
      to: { col: p1Inf.col - 1, row: p1Inf.row },
    });
    expect(r.ok).toBe(false);
  });

  it("allows legal move on your turn", () => {
    const s0 = createSkirmishState();
    const r = applyCommand(s0, {
      type: "move",
      unitId: "p0-infantry",
      to: { col: 2, row: 2 },
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      const u = r.state.units.find((x) => x.id === "p0-infantry")!;
      expect(u.col).toBe(2);
      expect(u.hasMoved).toBe(true);
    }
  });

  it("attack blocked when target out of weapon range", () => {
    const s = createSkirmishState();
    const r = applyCommand(s, {
      type: "attack",
      attackerId: "p0-tank",
      defenderId: "p1-tank",
    });
    expect(r.ok).toBe(false);
  });

  it("artillery can strike at range 2 when in range band", () => {
    const s = {
      ...createSkirmishState(),
      units: [
        {
          id: "p0-artillery",
          owner: 0 as const,
          kind: "artillery" as const,
          col: 5,
          row: 3,
          strength: 10,
          hasMoved: false,
          hasAttacked: false,
        },
        {
          id: "p1-infantry",
          owner: 1 as const,
          kind: "infantry" as const,
          col: 7,
          row: 3,
          strength: 10,
          hasMoved: false,
          hasAttacked: false,
        },
      ],
    };
    const r = applyCommand(s, {
      type: "attack",
      attackerId: "p0-artillery",
      defenderId: "p1-infantry",
    });
    expect(r.ok).toBe(true);
  });

  it("ends when one side eliminated", () => {
    let s = createSkirmishState();
    s = {
      ...s,
      units: s.units.filter((u) => u.owner === 0),
    };
    const r = applyCommand(s, { type: "endTurn" });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.state.phase).toBe("ended");
  });
});

describe("reachableHexes", () => {
  it("returns destinations for tank", () => {
    const s = createSkirmishState();
    const hexes = reachableHexes(s, "p0-tank");
    expect(hexes.length).toBeGreaterThan(0);
  });
});

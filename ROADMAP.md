# Strategic Divine — Product roadmap

A two-player, hex-grid, fully deterministic turn-based wargame in the spirit of [Advanced Strategic Command](https://www.asc-hq.org/), emphasizing positioning, logistics, combined arms, and terrain—not dice rolls.

**Success criteria:** Two players can replay the same scenario with the same decisions and get identical outcomes; depth comes from interacting systems (terrain, supply, unit roles), not randomness.

---

## Documentation index

| Document | Purpose |
|----------|---------|
| [README.md](README.md) | Install, dev servers, two-machine play (WebSocket URL / firewall) |
| [docs/TECH_STACK.md](docs/TECH_STACK.md) | Languages, repo layout, testing, determinism constraints, deployment notes |
| [docs/UNITS.md](docs/UNITS.md) | Stat schema, tags, v1 roster placeholders, stacking / transport policy |
| [docs/COMBAT.md](docs/COMBAT.md) | Phases, combat queue, direct/indirect resolution, terrain modifiers, determinism checklist |
| [docs/UI_UX.md](docs/UI_UX.md) | Screens, map interaction, hotseat, accessibility, UI/engine boundary |

---

## Design pillars

| Pillar | Implication |
|--------|-------------|
| **2P** | Balance for direct competition; symmetric or carefully asymmetric scenarios; no AI required for v1. |
| **Hex** | Movement, range, and combat on a hex lattice; clear geometry for future line-of-sight and flank rules. |
| **Deterministic** | No percentage hits, random damage, or unlogged procedural change. Resolution is formula + discrete rules (fixed combat sequence, integer math). |
| **Complex** | Depth from terrain × unit roles × supply/capture × action economy, not rule trivia. |

---

## Scope

### v1 vertical slice — include

- **Turn structure:** Strict I-go/you-go (WEGO deferred). One documented phase model (e.g. move → combat, or unified impulses).
- **Map:** Hex grid; terrain types: clear, forest, hill, road, water, impassable; movement costs per unit class.
- **Units:** Small roster with clear roles—infantry, armor, artillery, optional recon—with stats kept simple (attack/defense/move, fuel or ammo as needed).
- **Combat:** Deterministic battle pipeline: attacker selects target, defender priority rules when multiple targets, terrain modifiers, strength reduction via fixed table or formula (no dice).
- **Pressure system:** Supply (path to supply source) and/or per-turn income from cities. Start with a clear in-supply / out-of-supply debuff.
- **Victory:** Match bounds + VP from objectives (hold hexes, destroy key unit, capture HQ).

### Explicitly out of v1

- Random weather, procedural campaigns, full equipment granularity, PBEM format, polished map editor, many faction-specific rules.

### Design fork (recommendation)

- **Perfect information** for v1 (hotseat/network): simplest and aligns with determinism.
- **Fog of war:** Defer until core loop is fun; adds visibility model and sync complexity.

---

## Core systems

### Map and movement

- Axial or cube coordinates internally; neighbors, range, hooks for LOS.
- Pathfinding (A*), movement points, stacking rules.
- **Zone of control:** Optional in earliest build; high value—plan tests early if included.

### Combat (deterministic)

- Single documented resolution order (e.g. indirect fire phase then adjacent, or simultaneous with declared order).
- Integers only; document minimum damage and special cases (overrun, etc.).
- Consider first strike vs retaliation split so unit types feel distinct without RNG.

### Supply

- Unit is supplied if a path of length ≤ N exists (through friendly/neutral hexes) to a supply node (depot, city, HQ).
- Unsupplied: one clear penalty to start (lower attack, no repair, or gradual attrition).

### Production / reinforcements

- **Option A:** Fixed order of battle only for first milestone.
- **Option B:** Buy points from cities—add only after movement, combat, and supply feel good.

### Scenario format

- Data-driven (JSON/YAML/TOML): map size, terrain, starting units, objectives, VP rules. Enables automated balance and regression tests.

---

## Technical architecture

| Layer | Direction |
|-------|-----------|
| **Rules engine** | Pure library with no UI dependency—headless matches, replay tests, future AI. |
| **State** | Single `GameState`; prefer immutable updates or explicit copy for undo/replay/networking. |
| **Actions** | Validated commands: `Move`, `Attack`, `EndTurn`, etc.—same validation for UI and any future bot. |
| **Determinism** | Fixed iteration order (e.g. sorted unit IDs), integer arithmetic, no unordered iteration without sorting. Document invariants. |
| **Tests** | Golden scenarios: initial state + action log → expected final state or hash snapshot. |
| **UI v1** | Secondary to engine tests; web or desktop—prioritize clear hex display and stack clarity. |

**Networking (later):** Replicate the same command stream on both sides; deterministic engine stays authoritative.

---

## Implementation phases

### Phase A — Skeleton

- [ ] Choose stack; repo layout; test runner.
- [ ] Hex math module (coordinates, neighbors, distance, line drawing).
- [ ] `GameState` with turn owner, map, units; serialize/deserialize for tests.

### Phase B — Movement

- [ ] Terrain and movement costs; A*; spend movement; unit collision.
- [ ] Optional: ZOC + tests.

### Phase C — Combat

- [ ] Attack action; range; deterministic damage; elimination.
- [ ] Golden test: small map, known outcome.

### Phase D — Scenario and victory

- [ ] Load scenario file; objectives and VP; end-of-turn and end-game.

### Phase E — Supply

- [ ] Supply sources; path-based supply; unsupplied modifiers.
- [ ] Tests for encirclement / cutoff edge cases.

### Phase F — Minimal UI

- [ ] Hex render; selection; reachable hexes; actions wired to engine.
- [ ] Hotseat on one device.

### Phase G — Hardening

- [ ] Property or fuzz tests for invalid states / determinism drift.
- [ ] Performance pass for large maps if needed.

---

## Risks and mitigations

| Risk | Mitigation |
|------|------------|
| Rules sprawl | Single rules reference (even informal) that tests cite. |
| Flat combat without RNG | Differentiate mobility, terrain, supply, timing; add combat modes (assault vs shell) before considering randomness. |
| Sharp balance | Tune per-scenario unit counts first; global stat tables second. |

---

## Open decisions

1. Language for the rules engine (affects tooling and deployment).
2. Hotseat-only v1 vs early online play (command log replication).
3. ZOC and indirect fire in first playable build vs fast follow.
4. Target fidelity: mirror ASC’s *structure* (hex, logistics, combined arms), not every historical rule.

---

## Reference

- [Advanced Strategic Command — Headquarter](https://www.asc-hq.org/)

# Combat rules (deterministic)

Deterministic combat: **same situation + same player choices → same outcome.** No die rolls. All math **integer** unless otherwise noted.

---

## Turn and phase model (v1 proposal)

**Strict I-go / you-go.** Each active player turn:

1. **Refresh phase:** Reset per-turn flags (`hasMoved`, `hasFired`, etc.); apply start-of-turn effects (supply, VP—if any are turn-start).
2. **Movement phase:** Active player moves any eligible units in any order until all pass or are marked done.
3. **Combat phase:** Active player declares **combat resolutions** in an order that must be fully specified (see “combat queue” below).
4. **End phase:** Mark turn complete; hand initiative to opponent.

*Deferred:* WEGO, reaction fire outside declared combat, complex opportunity fire.

---

## Combat queue (ordering)

To avoid ambiguity:

1. Active player builds an ordered list of **combat declarations** for the turn: each entry is either **indirect** (attacker, target hex or target unit) or **direct** (adjacent attacker, defender).
2. Engine validates each declaration; invalid entries are rejected before any resolve.
3. **Resolve in list order.** If a unit is destroyed mid-queue, later declarations involving that unit are skipped or invalid—engine must define which (recommend: **reject-at-validation** so queue never contains stale targets).

**Tie-breaking:** When two enemies could be chosen by a rule, use **lowest `instanceId` first** (lexicographic).

---

## Direct fire (range 1)

**When:** Attacker and defender are adjacent (hex distance 1).

**Target selection:** Attacker names defender. If multiple defenders in one hex (if stacking allowed), attacker names **instanceId**.

**Steps:**

1. Compute **attack value** = `floor(attack * strengthFactor(attacker))` with `strengthFactor` from global table (e.g. linear: `strength / 10` scaled to int—define once in code and here).
2. Compute **defense value** similarly from defender, then apply **terrain modifier** for defender’s hex (multiplier table below).
3. Apply **supply modifier** if defender (and optionally attacker) is unsupplied per `ROADMAP.md` supply rules.
4. **Damage** = `max(1, attackValue - defenseValue)` or use a **ratio table** (e.g. `clamp(attack * 10 / defense, 1, 9)`)—pick one system and keep it; ratio tables reduce “linear subtraction” swinginess.
5. Subtract damage from defender `strength`. If `strength ≤ 0`, remove unit.
6. **Retaliation (optional v1):** If defender survives and has direct range 1 and `canRetaliate` rule true, apply symmetric exchange once. **Recommended for v1:** **one-round** only (attacker strikes, then defender strikes if alive) to keep predictability.

---

## Indirect fire (artillery)

**When:** Attacker has `indirectAttack`, target hex at distance `d` with `minRange ≤ d ≤ maxRange`.

**LOS (v1):** Either **no LOS** (abstract spotters—simplest) or **simple LOS**: trace line; block if any **blocking** terrain hex (e.g. forest/hill—define in terrain table). Document choice in scenario `rules` block.

**Target:** Usually **hex**; damage applied using **unit selection** rule:

- **Recommendation:** Highest `defense * strength` first; tie by lower `instanceId`.

**Steps:**

1. Use `indirectAttack` instead of `attack` for strength scaling.
2. Terrain: defender may get **cover** only if **wood/hill** (not open).
3. Artillery **cannot** indirect-fire if an **enemy** is adjacent to artillery (suppression rule)—validates at declaration time.
4. Minimum damage 1 if attack would otherwise be 0 and the shot is legal—**or** allow 0 suppression-only (pick one; default **min 1** for feedback).

---

## Terrain modifiers (example baseline)

Multiply defender’s effective defense **or** subtract from attacker—choose one representation globally. Example: **defense multiplier** (integers via fixed-point: multiply then divide by 10).

| Terrain | Direct (defender) | Indirect (defender) | Movement (reference) |
|---------|-------------------|---------------------|----------------------|
| Clear | ×10/10 | ×10/10 | baseline |
| Road | ×10/10 | ×10/10 | lower cost for mobiles |
| Forest | ×13/10 | ×11/10 | higher cost; blocks LOS if enabled |
| Hill | ×12/10 | ×12/10 | higher cost |
| Water | impassable / special | — | — |
| Urban (if added) | ×14/10 | ×12/10 | — |

*Numbers are examples; balance in data files.*

---

## Zone of control (optional)

If ZOC is enabled:

- Entering an **enemy ZOC** may cost +1 MP or stop after first ZOC entry (Panzergeneral-style)—pick one.
- ZOC radius: typically **1** for front-line units only (`core.infantry`, `core.armor`).

Document exact ZOC in engine constants when implemented.

---

## Entrenchment (optional)

- Infantry that does not move gains `entrenched +1` up to cap `+2`.
- Clears when unit moves. Adds to defense multiplier (+5% per step or flat +1 defense—integer friendly).

---

## Determinism checklist

- [ ] No random rolls.
- [ ] Sorted iteration everywhere combat touches collections.
- [ ] Explicit combat declaration queue for the turn.
- [ ] Fixed damage formula version in scenario (`combatRulesVersion`).

---

## Alignment

- Unit stats and tags: `UNITS.md`
- Supply modifiers: `ROADMAP.md` + scenario rules
- Player-facing affordances: `UI_UX.md`

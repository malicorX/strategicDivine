# Units and unit data

Design reference for **v1 roster**, **stats**, and **behavior tags**. Numbers are **starting points** for implementation and balance—not final tuning.

---

## Stat schema (per unit type)

Each **unit type** is data-driven (not hand-coded per instance unless scenarios override).

| Field | Type | Meaning |
|--------|------|---------|
| `id` | string | Stable id, e.g. `infantry_line`, `armor_medium`. |
| `name` | string | Display name. |
| `movementPoints` | int | Points spent per turn on movement (terrain multiplies cost). |
| `attack` | int | Base offensive strength (direct or indirect—see `Combat`). |
| `defense` | int | Base defensive strength when receiving direct fire. |
| `indirectAttack` | optional int | If set, unit can use indirect fire at listed strength; if absent, no bombardment. |
| `minRange` / `maxRange` | int | For indirect: `minRange` ≥ 2 typical; direct melee uses range 1 only. |
| `vision` | int | Hex radius for future fog; v1 can ignore if using perfect intel. |
| `fuelOrAmmo` | optional enum + int | v1: optional **ammo** max for artillery only, or omit for simplicity. |
| `transportSlots` | optional int | Cargo capacity (simplified: count of infantry steps carried). |
| `tags` | string[] | Machine-readable roles (see below). |

**Instance-level (per unit on map):**

| Field | Meaning |
|--------|---------|
| `instanceId` | Sortable unique id (determinism for combat order). |
| `owner` | Player id. |
| `strength` | int, current steps (e.g. 1–10); attack/defense scale with strength or use thresholds—pick one rule in `COMBAT.md`. |
| `hasMoved` / `hasFired` | Booleans per turn for action limits (exact flags TBD in combat doc). |
| `entrenched` | optional int or bool | If implemented: bonus to defense vs direct fire in good terrain. |

---

## Tags (roles)

Tags drive rules (what hexes you can enter, what you can load, priorities). Examples:

| Tag | Role |
|-----|------|
| `core.infantry` | Captures structures; good in forest; weak in open vs armor. |
| `core.armor` | High move + direct punch; expensive; weak in forest/hills without support. |
| `core.artillery` | Indirect fire; weak if adjacent enemy; immobile fire or “set up” optional later. |
| `core.recon` | High move, low combat; optional vision bonus in v2. |
| `mobility.amphibious` | Cross shallow water at reduced cost (if water rules exist). |
| `mobility.foot` | Default for infantry. |
| `mobility.tracked` | Armor, SP artillery. |

---

## v1 roster (illustrative)

Values are **placeholders**; balance in scenarios.

### Infantry (line)

- **Id:** `infantry_line`
- **Role:** Hold ground, occupy objectives, cheap.
- **Stats:** `movementPoints` 3, `attack` 4, `defense` 6, direct range 1 only.
- **Tags:** `core.infantry`, `mobility.foot`
- **Notes:** Stronger defense than attack; good in **forest** (see terrain modifiers in combat doc).

### Armor (medium)

- **Id:** `armor_medium`
- **Role:** Breakthrough, pursuit.
- **Stats:** `movementPoints` 6, `attack` 8, `defense` 5, direct range 1.
- **Tags:** `core.armor`, `mobility.tracked`
- **Notes:** Penalty in **forest**; bonus on **road** (movement only).

### Artillery (field)

- **Id:** `artillery_field`
- **Role:** Soften defenders before assault; cannot hold line alone.
- **Stats:** `movementPoints` 3, `attack` 2 (direct), `indirectAttack` 7, `minRange` 2, `maxRange` 3, `defense` 2.
- **Tags:** `core.artillery`, `mobility.tracked`
- **Notes:** If an enemy ends adjacent, either cannot fire indirectly or must relocate—rule defined in `COMBAT.md`.

### Recon (optional v1)

- **Id:** `recon_light`
- **Role:** Screen, grab empty space, threaten flanks.
- **Stats:** `movementPoints` 8, `attack` 2, `defense` 2, direct range 1.
- **Tags:** `core.recon`, `mobility.tracked` or `mobility.foot`
- **Notes:** Omit from first prototype if scope tight; add when movement feels good.

---

## Stacking and transport (v1 policy)

- **Stacking limit:** Define max units per hex per player (e.g. **1** for clarity, or **2** for combined arms). Document in scenario or global rules.
- **Transport:** Defer unless needed for tutorial scenario; when added: loading/unloading as explicit commands, ends turn for transported units optionally.

---

## Alignment with other docs

- **Resolution order and damage:** `COMBAT.md`
- **What appears on screen:** `UI_UX.md`
- **Tooling and packages:** `TECH_STACK.md`

# UI / UX

Goals: **readable hex board**, **clear ownership**, **obvious legality**, **hotseat-friendly** two-player flow. v1 favors clarity over cinematic presentation.

---

## Personas

1. **Hotseat player** — needs to see whose turn it is and hand off without confusion.
2. **New player** — needs tooltips / legend for terrain and unit stats (minimal but present).
3. **Returning player** — keyboard shortcuts and fast re-selection.

---

## Primary screens (v1)

### 1. Main / scenario select

- List built-in scenarios (name, blurb, rough size).
- **Start** loads scenario into tactical view.

*Defer:* Campaign map, save slots, user maps.

### 2. Tactical (main play view)

**Layout (conceptual):**

- **Center:** Hex map (largest area); pointy-top or flat-top hexes—**pick one** and keep consistent.
- **Top bar:** Scenario name, **current player** (color + label), turn number, **End turn** control.
- **Side panel (contextual):** Selected unit—icon, owner, **strength**, movement left, attack/defense summary, tag chips.
- **Bottom or corner:** Compact log (last N events: “Armor attacked Infantry for 3”).

**Map visuals:**

- Terrain: distinct **hue + texture or pattern** (not color-only for accessibility).
- Units: **silhouette + owner color border**; strength as **numeric badge**.
- **Selection:** Strong outline on active hex; selected unit slight elevation or glow.
- **Highlights:** Reachable hexes (move) in one color; valid attack targets in another; **illegal** clicks do nothing with a short reason in toast or log.

### 3. End of game

- Winner, VP breakdown, **Rematch** (reload scenario) and **Back to list**.

---

## Interaction flow

### Movement

1. Click friendly unit → show reachable hexes (BFS/A* from engine).
2. Click destination → engine validates → animate or snap move → update panel.
3. **Undo last move (optional v1):** If implemented, only as “replay-safe” local stack—not required for minimal slice.

### Combat

1. With unit selected, show **valid targets** (adjacent for direct; hex highlight ring for indirect).
2. Click target → confirm pattern optional (fast click ok for v1 if misclick rate low).
3. Apply result; show **combat float** or log line with **exact damage** (determinism makes numbers trustworthy).

### End turn

- **End turn** button always visible; shortcut **Enter** or **Space** (document in small help).
- Brief **confirmation** only if units have unused MPs? **Default v1:** no confirmation (speed); optional setting later.

---

## Hotseat UX

- Prominent **“Pass device — Player 2”** interstitial optional; **minimum:** large turn banner color swap + “Next player” in log.
- Optional **screen curtain** (click to reveal) to hide setup when sharing one screen—nice-to-have.

---

## Accessibility

- **Contrast:** WCAG-friendly text on map chrome; don’t rely on red/green alone for ownership (use icon shape or pattern).
- **Focus:** Keyboard path: tab between units (sorted), arrow to move cursor on hex grid if feasible.
- **Scale:** Zoom (wheel / pinch) and **font size** for side panel.

---

## Technical notes (ties to stack)

- UI holds **camera** (pan/zoom), **selection**, **highlight caches** from engine queries.
- All changes go through **command dispatch**; UI never mutates rules state directly.
- **Error surface:** Engine returns structured errors (`ILLEGAL_MOVE`, `NO_PATH`, …) → user-readable string table in UI.

---

## Future (not v1)

- Fog of war layer and reveal animations.
- Replay viewer scrubbing command list.
- Touch-first layout for tablets.

---

## Related docs

- `TECH_STACK.md` — framework choices
- `UNITS.md` — what appears in the unit panel
- `COMBAT.md` — what the log and combat previews describe

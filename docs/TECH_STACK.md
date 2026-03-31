# Technology stack

This document records **recommended defaults** for Strategic Divine. Final choices should be recorded here when locked; alternatives stay for context.

---

## Principles

1. **Rules engine is pure:** No rendering, DOM, or GPU in core game logic—only state, commands, and deterministic transitions.
2. **Testability first:** Any build step must run headless tests (CI-friendly) without a browser or window server when possible.
3. **One source of truth for rules:** UI and future networking only emit **commands**; validation and resolution live in one place.

---

## Recommended stack (default proposal)

| Concern | Choice | Notes |
|---------|--------|--------|
| **Runtime / language** | **TypeScript** (strict mode) | Fast iteration, one language for engine + web UI, good JSON story for scenarios. Alternatives: Rust (performance, stronger determinism culture), C# (Unity or headless .NET). |
| **Package manager** | **pnpm** or **npm** | Lockfile committed; pnpm saves disk in monorepos. |
| **Monorepo layout** | `packages/engine` + `packages/ui` (or `apps/web`) | Engine publishable as internal package; UI depends on engine only for types + `applyCommand`. |
| **Engine testing** | **Vitest** | Native ESM, fast, snapshot-friendly for golden replays. |
| **Serialization** | **JSON** for scenarios and snapshots | Optional: Zod or similar for schema validation at load time. |
| **UI v1** | **React + Vite** (or plain Canvas/SVG in Vite) | Familiar ecosystem; hex grid can be SVG (crisp, accessible targets) or Canvas (scale). |
| **State in UI** | Engine holds truth; UI holds **view state** (selection, camera, highlights) | Prevents divergence; undo = replay commands if needed later. |
| **Formatting / lint** | **Prettier + ESLint** (typescript-eslint) | Enforce consistent style before CI. |

---

## Rules engine constraints (any language)

- **Integer math** for combat and economy where possible; document any fixed-point use.
- **Stable ordering:** Iteration over units, hexes in combat, and tie-breakers must be **defined and sorted** (e.g. by unit id).
- **No nondeterministic APIs** in core paths: `Date.now`, `Math.random`, locale-dependent sorting, un-ordered hash maps exposed to game output.
- **Replay format:** Ordered list of `{ command, payload }` + initial scenario id or hash; replay must reproduce final state byte-for-byte or field-for-field per snapshot policy.

---

## UI / deployment

| Concern | v1 | Later |
|---------|-----|--------|
| **Distribution** | Static build (e.g. Vite → `dist/`) | Hosted SPA or Electron/Tauri if desktop packaging matters. |
| **Input** | Mouse + keyboard; touch-friendly hit targets on hexes | Optional: gamepad low priority. |
| **Networking** | Out of scope for v1 | WebSocket or WebRTC carrying command log + periodic state hash check. |

---

## Alternatives (when to reconsider)

- **Rust:** Large maps, many pathfinding calls per turn, or shipping a small native CLI for benchmarks / tournaments.
- **C# / Unity:** If the product becomes heavily animation- or asset-driven; still keep a **pure** rules DLL or project for tests.
- **Godot (GDScript/C#):** Viable for 2D hex UX; keep rules in a separate tested module if Godot scripts get unwieldy.

---

## Open actions

- [ ] Lock primary language and repo layout.
- [ ] Add `CI` workflow: install, lint, test engine on every push.
- [ ] Define scenario JSON schema version (`schemaVersion` field in each file).

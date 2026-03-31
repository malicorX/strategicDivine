# Strategic Divine

Browser-based two-player hex wargame with a deterministic rules engine. One player **hosts** a room; the other **joins** with the room code. Run the WebSocket server and the web app so both clients can connect (including from two machines on the same network).

## Quick start

```bash
npm install
```

Terminal 1 — game server (must be reachable by both browsers):

```bash
npm run dev:server
```

Listens on **port 3333** (`ws://0.0.0.0:3333`).

Terminal 2 — web UI:

```bash
npm run dev:web
```

Vite serves the UI with `--host` so other devices on the LAN can open it.

1. Open `http://localhost:5173` on the host machine (or `http://<your-LAN-IP>:5173` on another PC).
2. Click **Host game** and share the **room code**.
3. On the second machine, open the same URL (use the first machine’s LAN IP if needed), enter the code, click **Join**.
4. **Sequential turns (ASC-style):** The host (Player 1) moves and fights with their units first, then clicks **End turn**. Player 2 then does the same. **Infantry and tanks** melee from an adjacent hex (click the enemy). **Artillery** cannot melee; select it and click a **red** in-range hex to **barrage** (damage uses barrage power, range 2–3).
5. Repeat until one side is eliminated.

### Two computers

- Use the **same** WebSocket URL from both clients. By default the UI uses `ws://<current-hostname>:3333`. If you open the site via `http://192.168.x.x:5173`, the client will try `ws://192.168.x.x:3333` — ensure port **3333** is allowed on the firewall of the machine running the server.
- To force a WebSocket URL (e.g. different host than the page), set at build or dev time:

```bash
set VITE_WS_URL=ws://192.168.1.50:3333
npm run dev:web
```

(Use `export` on Unix.)

## Workspace layout

| Package | Role |
|---------|------|
| `packages/engine` | Pure game rules (simultaneous resolve, previews, hex helpers). |
| `packages/server` | Authoritative WebSocket server; rooms and sync. |
| `apps/web` | React + Vite map UI. |

## Scripts

| Command | Description |
|---------|-------------|
| `npm test` | Engine unit tests (Vitest). |
| `npm run build` | Build engine, server, and web. |

Design notes live in `ROADMAP.md` and `docs/`.

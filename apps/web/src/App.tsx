import {
  canActForPlayer,
  reachableHexes,
  statsFor,
  validAttackTargets,
  type Command,
  type GameState,
  type PlayerId,
  type Unit,
} from "@strategic-divine/engine";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { hexCenter, hexPolygonPoints, mapSizePx } from "./hexView";

type ServerMsg =
  | { type: "welcome"; playerIndex: 0 | 1; roomId: string }
  | { type: "sync"; state: GameState }
  | { type: "error"; message: string }
  | { type: "info"; message: string };

const OWNER_COLORS = ["#4e7bdc", "#d96b52"];

function padGroupTransform(cols: number, rows: number): string {
  const pad = 48;
  const { w, h } = mapSizePx(cols, rows);
  const ox = pad + (w - pad * 2) * 0.02;
  const oy = pad;
  return `translate(${ox},${oy})`;
}

function kindLabel(kind: string): string {
  if (kind === "infantry") return "Infantry";
  if (kind === "tank") return "Tank";
  return "Artillery";
}

/** Map token letter(s) — artillery uses R to avoid clash with Tank. */
function unitTokenLabel(unit: Unit): string {
  if (unit.kind === "infantry") return `I${unit.strength}`;
  if (unit.kind === "tank") return `T${unit.strength}`;
  return `R${unit.strength}`;
}

export function App() {
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [status, setStatus] = useState<string>("Disconnected");
  const [error, setError] = useState<string | null>(null);
  const [roomId, setRoomId] = useState<string>("");
  const [joinInput, setJoinInput] = useState("");
  const [myPlayer, setMyPlayer] = useState<0 | 1 | null>(null);
  const [game, setGame] = useState<GameState | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverTip, setHoverTip] = useState<{
    unit: Unit;
    x: number;
    y: number;
  } | null>(null);

  const wsBase = useMemo(
    () =>
      import.meta.env.VITE_WS_URL ?? `ws://${window.location.hostname}:3333`,
    [],
  );

  const send = useCallback((obj: unknown) => {
    const w = wsRef.current;
    if (w && w.readyState === WebSocket.OPEN) w.send(JSON.stringify(obj));
  }, []);

  useEffect(() => {
    const ws = new WebSocket(wsBase);
    wsRef.current = ws;
    ws.onopen = () => {
      setConnected(true);
      setStatus("Connected");
      setError(null);
    };
    ws.onclose = () => {
      setConnected(false);
      setStatus("Disconnected — refresh to reconnect");
    };
    ws.onerror = () => setError("WebSocket error");
    ws.onmessage = (ev) => {
      let msg: ServerMsg;
      try {
        msg = JSON.parse(String(ev.data)) as ServerMsg;
      } catch {
        setError("Bad message from server");
        return;
      }
      if (msg.type === "error") setError(msg.message);
      if (msg.type === "info") setStatus(msg.message);
      if (msg.type === "welcome") {
        setMyPlayer(msg.playerIndex);
        setRoomId(msg.roomId);
        setError(null);
        setStatus(`In room ${msg.roomId} — you are Player ${msg.playerIndex + 1}`);
      }
      if (msg.type === "sync") {
        setGame(msg.state);
        setError(null);
      }
    };
    return () => ws.close();
  }, [wsBase]);

  const host = () => send({ type: "host" });
  const join = () => {
    const id = joinInput.trim().toUpperCase();
    if (!id) return;
    send({ type: "join", roomId: id });
  };

  const issue = (command: Command) => send({ type: "command", command });

  const selection = useMemo(
    () => game?.units.find((u) => u.id === selectedId) ?? null,
    [game, selectedId],
  );

  const reach = useMemo(() => {
    if (!game || !selectedId) return new Set<string>();
    const hs = reachableHexes(game, selectedId);
    const s = new Set<string>();
    for (const h of hs) s.add(`${h.col},${h.row}`);
    return s;
  }, [game, selectedId]);

  const attackTargets = useMemo(() => {
    if (!game || !selectedId) return new Set<string>();
    return new Set(validAttackTargets(game, selectedId));
  }, [game, selectedId]);

  const myTurn =
    game &&
    myPlayer !== null &&
    canActForPlayer(game, myPlayer as PlayerId) &&
    game.phase === "playing";

  const onHexCellClick = (col: number, row: number) => {
    if (!game || !myTurn) return;
    const occ = game.units.find((u) => u.col === col && u.row === row);
    const key = `${col},${row}`;

    if (occ && occ.owner === myPlayer) {
      setSelectedId(occ.id);
      return;
    }

    if (occ && occ.owner !== myPlayer && selectedId) {
      if (attackTargets.has(occ.id)) {
        issue({ type: "attack", attackerId: selectedId, defenderId: occ.id });
        return;
      }
    }

    if (selectedId && reach.has(key)) {
      issue({ type: "move", unitId: selectedId, to: { col, row } });
      return;
    }
  };

  const cols = game?.cols ?? 10;
  const rows = game?.rows ?? 6;
  const { w: svgW, h: svgH } = mapSizePx(cols, rows);

  const currentSeat = game?.currentPlayer;

  return (
    <div className="app-wrap">
      <div className="panel">
        <h1>Strategic Divine</h1>
        <p className="muted">
          <strong>Sequential turns</strong> (ASC-style): host (Player 1) goes first —
          move and attack with your units, then <strong>End turn</strong>. Each unit has
          one weapon: <strong>attack</strong> vs the target&apos;s <strong>defense</strong>{" "}
          at hex distances from <strong>min</strong> to <strong>max range</strong>{" "}
          (inclusive). Infantry and tanks fire at distance 1; artillery fires from 2–5
          hexes. Click a friendly unit, then an enemy in range (disk outline) to shoot.
        </p>
        <div className="row">
          <span className="muted">
            Server: <code>{wsBase}</code>
          </span>
        </div>
        <div className="row">
          <button className="primary" type="button" onClick={host} disabled={!connected}>
            Host game
          </button>
          <input
            placeholder="ROOM CODE"
            value={joinInput}
            onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
            maxLength={8}
          />
          <button type="button" onClick={join} disabled={!connected}>
            Join
          </button>
          {roomId ? (
            <span>
              Room: <strong>{roomId}</strong>
            </span>
          ) : null}
        </div>
        {myPlayer !== null ? (
          <div className="row muted">
            You are Player {myPlayer + 1} ({OWNER_COLORS[myPlayer]}).
          </div>
        ) : null}
        <div className="row muted">{status}</div>
        {error ? (
          <div className="row" style={{ color: "#f5a0a0" }}>
            {error}
          </div>
        ) : null}
      </div>

      {game ? (
        <>
          <div className="panel">
            <div className="row">
              <strong>
                Round {game.turnNumber}
                {game.phase === "ended"
                  ? ` — Game over (winner Player ${(game.winner ?? 0) + 1})`
                  : ` — Player ${(currentSeat ?? 0) + 1}'s turn`}
              </strong>
              <button
                className="primary"
                type="button"
                onClick={() => issue({ type: "endTurn" })}
                disabled={!myTurn}
              >
                End turn
              </button>
            </div>
            {game.phase === "playing" && myPlayer !== null ? (
              <p className="muted" style={{ marginBottom: 0 }}>
                {myTurn
                  ? "Your turn — click your unit, green hex to move, highlighted enemy to attack (weapon range)."
                  : `Waiting for Player ${(currentSeat ?? 0) + 1}…`}
              </p>
            ) : null}
          </div>

          <div className="panel map-board">
            {hoverTip ? (
              <div
                className="unit-tooltip"
                style={{ left: hoverTip.x, top: hoverTip.y }}
                role="tooltip"
              >
                <strong>{kindLabel(hoverTip.unit.kind)}</strong>
                <dl>
                  <dt>Player</dt>
                  <dd>{hoverTip.unit.owner + 1}</dd>
                  <dt>ID</dt>
                  <dd>{hoverTip.unit.id}</dd>
                  <dt>Strength</dt>
                  <dd>{hoverTip.unit.strength}</dd>
                  <dt>Hex</dt>
                  <dd>
                    ({hoverTip.unit.col}, {hoverTip.unit.row})
                  </dd>
                  {(() => {
                    const st = statsFor(hoverTip.unit.kind);
                    return (
                      <>
                        <dt>Move</dt>
                        <dd>
                          {st.movementPoints} MP / step {game?.moveCostPerStep ?? 1}
                        </dd>
                        <dt>Weapon</dt>
                        <dd>
                          Atk {st.attack} · def {st.defense} · range {st.minRange}–
                          {st.maxRange} hex
                        </dd>
                      </>
                    );
                  })()}
                </dl>
              </div>
            ) : null}
            <svg
              width="100%"
              viewBox={`0 0 ${svgW + 96} ${svgH + 96}`}
              style={{ maxWidth: 900, display: "block", margin: "0 auto" }}
            >
              <g transform={padGroupTransform(cols, rows)}>
                {Array.from({ length: rows }, (_, row) =>
                  Array.from({ length: cols }, (_, col) => {
                    const k = `${col},${row}`;
                    const selOnHex =
                      selection &&
                      selection.col === col &&
                      selection.row === row;
                    const highlightMove =
                      !!selectedId && reach.has(k) && !!myTurn;
                    const fill = highlightMove
                      ? "rgba(50,210,120,0.5)"
                      : "rgba(45,50,65,0.5)";
                    const stroke = highlightMove
                      ? "#7ef5a8"
                      : selOnHex
                        ? "#f0e6a6"
                        : "#2d3344";
                    const sw = highlightMove ? 2.25 : selOnHex ? 2 : 1;
                    return (
                      <polygon
                        key={k}
                        points={hexPolygonPoints(col, row)}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={sw}
                        onClick={() => onHexCellClick(col, row)}
                        style={{ cursor: myTurn ? "pointer" : "default" }}
                      />
                    );
                  }),
                )}
                {myTurn && selectedId && reach.size > 0
                  ? Array.from(reach).map((key) => {
                      const [cs, rs] = key.split(",");
                      const col = Number(cs);
                      const row = Number(rs);
                      const { x, y } = hexCenter(col, row);
                      return (
                        <circle
                          key={`reach-${key}`}
                          cx={x}
                          cy={y}
                          r={5}
                          fill="#b8ffc8"
                          stroke="#1a4d2e"
                          strokeWidth={1}
                          pointerEvents="none"
                        />
                      );
                    })
                  : null}
                {game.units.map((u) => (
                  <UnitDisk
                    key={u.id}
                    unit={u}
                    selected={u.id === selectedId}
                    canTarget={attackTargets.has(u.id) && !!myTurn}
                    onHover={(e, on) => {
                      if (!on) {
                        setHoverTip(null);
                        return;
                      }
                      setHoverTip({
                        unit: u,
                        x: e.clientX + 14,
                        y: e.clientY + 14,
                      });
                    }}
                    onHoverMove={(e) => {
                      setHoverTip((t) =>
                        t?.unit.id === u.id
                          ? { unit: u, x: e.clientX + 14, y: e.clientY + 14 }
                          : t,
                      );
                    }}
                    onSelect={() => {
                      if (!myTurn || u.owner !== myPlayer) {
                        if (myTurn && selectedId && attackTargets.has(u.id)) {
                          issue({
                            type: "attack",
                            attackerId: selectedId,
                            defenderId: u.id,
                          });
                        }
                        return;
                      }
                      setSelectedId(u.id);
                    }}
                  />
                ))}
              </g>
            </svg>
          </div>

          <div className="panel">
            <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Event log</h2>
            <div className="log">
              {game.log.map((line, i) => (
                <div key={`${i}-${line.slice(0, 12)}`}>{line}</div>
              ))}
            </div>
          </div>

          {selection && myPlayer === selection.owner && myTurn ? (
            <div className="panel muted">
              <strong>{selection.id}</strong> — {kindLabel(selection.kind)} — strength{" "}
              {selection.strength}
              {selection.hasMoved ? " · already moved" : ""}
              {selection.hasAttacked ? " · already attacked" : ""}
              {(() => {
                const st = statsFor(selection.kind);
                return (
                  <span>
                    {" "}
                    · move {st.movementPoints} · atk {st.attack} / def {st.defense} ·
                    range {st.minRange}–{st.maxRange}
                  </span>
                );
              })()}
            </div>
          ) : null}
        </>
      ) : roomId && myPlayer !== null ? (
        <div className="panel muted">
          {myPlayer === 0
            ? "Waiting for player 2 to join with this room code…"
            : "Connecting…"}
        </div>
      ) : (
        <div className="panel muted">Join or host; opponent joins to start.</div>
      )}
    </div>
  );
}

function UnitDisk({
  unit,
  selected,
  canTarget,
  onSelect,
  onHover,
  onHoverMove,
}: {
  unit: Unit;
  selected: boolean;
  canTarget: boolean;
  onSelect: () => void;
  onHover: (e: MouseEvent, on: boolean) => void;
  onHoverMove: (e: MouseEvent) => void;
}) {
  const { x, y } = hexCenter(unit.col, unit.row);
  const fill = OWNER_COLORS[unit.owner];
  const stroke = selected ? "#f0e6a6" : canTarget ? "#ff8888" : "#1a1d26";
  const sw = selected || canTarget ? 3 : 1.5;
  const label = unitTokenLabel(unit);
  return (
    <g
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onMouseEnter={(e) => onHover(e, true)}
      onMouseLeave={(e) => onHover(e, false)}
      onMouseMove={(e) => onHoverMove(e)}
      style={{ cursor: "pointer" }}
    >
      <circle cx={x} cy={y} r={16} fill="transparent" />
      <circle cx={x} cy={y} r={14} fill={fill} stroke={stroke} strokeWidth={sw} />
      <text
        x={x}
        y={y + 1}
        textAnchor="middle"
        dominantBaseline="middle"
        fill="#0f1014"
        fontSize={10}
        fontWeight={700}
        style={{ pointerEvents: "none" }}
      >
        {label}
      </text>
    </g>
  );
}

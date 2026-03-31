import {
  applyCommand,
  createSkirmishState,
  type Command,
  type GameState,
} from "@strategic-divine/engine";
import http from "node:http";
import { WebSocketServer } from "ws";

const PORT = Number(process.env.PORT) || 3333;

type ClientMsg =
  | { type: "host" }
  | { type: "join"; roomId: string }
  | { type: "command"; command: Command };

type ServerMsg =
  | { type: "welcome"; playerIndex: 0 | 1; roomId: string }
  | { type: "sync"; state: GameState }
  | { type: "error"; message: string }
  | { type: "info"; message: string };

type Room = {
  id: string;
  sockets: [import("ws").WebSocket | null, import("ws").WebSocket | null];
  state: GameState | null;
};

const rooms = new Map<string, Room>();

function genRoomId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s.toUpperCase();
}

function JSON_stringify(value: unknown): string {
  return JSON.stringify(value) ?? "null";
}

function send(sock: import("ws").WebSocket, msg: ServerMsg): void {
  sock.send(JSON_stringify(msg));
}

function ensureRoom(id: string): Room {
  let r = rooms.get(id);
  if (!r) {
    r = { id, sockets: [null, null], state: null };
    rooms.set(id, r);
  }
  return r;
}

function broadcast(room: Room, msg: ServerMsg): void {
  const data = JSON_stringify(msg);
  for (const sock of room.sockets) {
    if (sock && sock.readyState === sock.OPEN) sock.send(data);
  }
}

const server = http.createServer((_req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Strategic Divine WS — use a WebSocket client.\n");
});

const wss = new WebSocketServer({ server });

wss.on("connection", (ws) => {
  let roomId: string | null = null;
  let playerIndex: 0 | 1 | null = null;

  ws.on("message", (raw) => {
    let msg: ClientMsg;
    try {
      msg = JSON.parse(String(raw)) as ClientMsg;
    } catch {
      send(ws, { type: "error", message: "Invalid JSON." });
      return;
    }

    if (msg.type === "host") {
      const id = genRoomId();
      const room = ensureRoom(id);
      room.sockets[0] = ws;
      roomId = id;
      playerIndex = 0;
      send(ws, { type: "welcome", playerIndex: 0, roomId: id });
      send(ws, { type: "info", message: "Share this room code with your opponent." });
      return;
    }

    if (msg.type === "join") {
      const room = rooms.get(msg.roomId.toUpperCase());
      if (!room) {
        send(ws, { type: "error", message: "Room not found." });
        return;
      }
      if (room.sockets[1]) {
        send(ws, { type: "error", message: "Room is full." });
        return;
      }
      room.sockets[1] = ws;
      roomId = room.id;
      playerIndex = 1;
      room.state = createSkirmishState();
      send(ws, { type: "welcome", playerIndex: 1, roomId: room.id });
      broadcast(room, { type: "sync", state: room.state });
      return;
    }

    if (msg.type === "command") {
      if (roomId === null || playerIndex === null) {
        send(ws, { type: "error", message: "Join or host a room first." });
        return;
      }
      const room = rooms.get(roomId);
      if (!room || !room.state) {
        send(ws, { type: "error", message: "No active game." });
        return;
      }

      const cmd = msg.command;
      if (cmd.type === "endTurn") {
        if (room.state.currentPlayer !== playerIndex) {
          send(ws, { type: "error", message: "Not your turn." });
          return;
        }
      } else if (cmd.type === "move") {
        const u = room.state.units.find((x) => x.id === cmd.unitId);
        if (!u || u.owner !== playerIndex) {
          send(ws, { type: "error", message: "Not your unit." });
          return;
        }
      } else if (cmd.type === "attack") {
        const u = room.state.units.find((x) => x.id === cmd.attackerId);
        if (!u || u.owner !== playerIndex) {
          send(ws, { type: "error", message: "Not your unit." });
          return;
        }
      }

      const result = applyCommand(room.state, cmd);
      if (!result.ok) {
        send(ws, { type: "error", message: result.error });
        return;
      }
      room.state = result.state;
      broadcast(room, { type: "sync", state: room.state });
      return;
    }
  });

  ws.on("close", () => {
    if (roomId && playerIndex !== null) {
      const room = rooms.get(roomId);
      if (room) {
        room.sockets[playerIndex] = null;
        if (!room.sockets[0] && !room.sockets[1]) rooms.delete(roomId);
      }
    }
  });
});

server.listen(PORT, () => {
  console.log(`Strategic Divine server listening on ws://0.0.0.0:${PORT}`);
});

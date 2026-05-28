import type { Server, Socket } from "socket.io";
import type { ClientToServerEvents, ServerToClientEvents } from "@/types/events";
import type { Room, Viewer } from "@/types/room";
import { generateRoomId } from "./generate-room-id";
import {
  getRoom,
  createRoom,
  deleteRoom,
  setHeartbeatTimer,
  clearHeartbeatTimer,
} from "./room-store";

const MAX_VIEWERS = 20;

type AppServer = Server<ClientToServerEvents, ServerToClientEvents>;
type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

function roomSnapshot(room: Room) {
  return {
    id: room.id,
    mode: room.mode,
    viewers: Array.from(room.viewers.values()),
    videoState: room.videoState,
  };
}

function startHeartbeat(io: AppServer, roomId: string) {
  const timer = setInterval(() => {
    const room = getRoom(roomId);
    if (!room || room.viewers.size === 0) {
      clearHeartbeatTimer(roomId);
      return;
    }
    if (room.videoState?.isPlaying) {
      const now = Date.now();
      const elapsed = now - room.videoState.lastUpdatedAt;
      const currentPositionMs = room.videoState.positionMs + elapsed;
      io.to(roomId).emit("video:heartbeat", {
        positionMs: currentPositionMs,
        isPlaying: true,
        serverTime: now,
      });
    }
  }, 5000);
  setHeartbeatTimer(roomId, timer);
}

export function setupSocketHandlers(io: AppServer) {
  io.on("connection", (socket: AppSocket) => {
    let currentRoomId: string | null = null;

    socket.on("room:create", (payload, cb) => {
      const roomId = generateRoomId();
      const viewer: Viewer = {
        id: socket.id,
        displayName: payload.displayName.trim().slice(0, 30) || "Viewer",
        isHost: true,
        joinedAt: Date.now(),
      };
      const room: Room = {
        id: roomId,
        mode: payload.mode,
        viewers: new Map([[socket.id, viewer]]),
        videoState: null,
        createdAt: Date.now(),
        lastActivityAt: Date.now(),
      };
      createRoom(room);
      socket.join(roomId);
      currentRoomId = roomId;
      startHeartbeat(io, roomId);
      cb({ roomId });
    });

    socket.on("room:join", (payload, cb) => {
      const room = getRoom(payload.roomId.toUpperCase());
      if (!room) {
        cb({ ok: false, error: "NOT_FOUND" });
        return;
      }
      if (room.viewers.size >= MAX_VIEWERS) {
        cb({ ok: false, error: "ROOM_FULL" });
        return;
      }
      const viewer: Viewer = {
        id: socket.id,
        displayName: payload.displayName.trim().slice(0, 30) || "Viewer",
        isHost: false,
        joinedAt: Date.now(),
      };
      room.viewers.set(socket.id, viewer);
      room.lastActivityAt = Date.now();
      socket.join(payload.roomId.toUpperCase());
      currentRoomId = payload.roomId.toUpperCase();
      socket.to(currentRoomId).emit("room:viewer-joined", viewer);
      cb({ ok: true, room: roomSnapshot(room) });
    });

    socket.on("room:leave", () => {
      handleLeave(socket, currentRoomId, io);
      currentRoomId = null;
    });

    socket.on("disconnect", () => {
      handleLeave(socket, currentRoomId, io);
    });

    socket.on("video:play", (payload) => {
      if (!currentRoomId) return;
      const room = getRoom(currentRoomId);
      if (!room) return;
      const viewer = room.viewers.get(socket.id);
      if (!room.videoState) return;
      const now = Date.now();
      room.videoState.isPlaying = true;
      room.videoState.positionMs = payload.positionMs;
      room.videoState.lastUpdatedAt = now;
      room.videoState.lastUpdatedBy = socket.id;
      room.lastActivityAt = now;
      io.to(currentRoomId).emit("video:play", {
        positionMs: payload.positionMs,
        serverTime: now,
        byName: viewer?.displayName ?? "Someone",
      });
    });

    socket.on("video:pause", (payload) => {
      if (!currentRoomId) return;
      const room = getRoom(currentRoomId);
      if (!room || !room.videoState) return;
      const viewer = room.viewers.get(socket.id);
      const now = Date.now();
      room.videoState.isPlaying = false;
      room.videoState.positionMs = payload.positionMs;
      room.videoState.lastUpdatedAt = now;
      room.videoState.lastUpdatedBy = socket.id;
      room.lastActivityAt = now;
      io.to(currentRoomId).emit("video:pause", {
        positionMs: payload.positionMs,
        byName: viewer?.displayName ?? "Someone",
      });
    });

    socket.on("video:seek", (payload) => {
      if (!currentRoomId) return;
      const room = getRoom(currentRoomId);
      if (!room || !room.videoState) return;
      const viewer = room.viewers.get(socket.id);
      const now = Date.now();
      room.videoState.positionMs = payload.positionMs;
      room.videoState.lastUpdatedAt = now;
      room.videoState.lastUpdatedBy = socket.id;
      room.lastActivityAt = now;
      io.to(currentRoomId).emit("video:seek", {
        positionMs: payload.positionMs,
        byName: viewer?.displayName ?? "Someone",
      });
    });

    socket.on("video:url-set", (payload) => {
      if (!currentRoomId) return;
      const room = getRoom(currentRoomId);
      if (!room) return;
      const viewer = room.viewers.get(socket.id);
      const now = Date.now();
      room.videoState = {
        url: payload.url,
        isPlaying: false,
        positionMs: 0,
        playbackRate: 1,
        lastUpdatedAt: now,
        lastUpdatedBy: socket.id,
      };
      room.lastActivityAt = now;
      io.to(currentRoomId).emit("video:url-set", {
        url: payload.url,
        byName: viewer?.displayName ?? "Someone",
      });
    });

    socket.on("video:state-request", () => {
      if (!currentRoomId) return;
      const room = getRoom(currentRoomId);
      if (!room || !room.videoState) return;
      const now = Date.now();
      const elapsed = room.videoState.isPlaying
        ? now - room.videoState.lastUpdatedAt
        : 0;
      socket.emit("video:state-sync", {
        ...room.videoState,
        positionMs: room.videoState.positionMs + elapsed,
        serverTime: now,
      });
    });

    socket.on("sync:ping", (clientTime, cb) => {
      cb(Date.now());
    });

    socket.on("chat:message", (payload) => {
      if (!currentRoomId) return;
      const room = getRoom(currentRoomId);
      if (!room) return;
      const viewer = room.viewers.get(socket.id);
      const text = payload.text.trim().slice(0, 500);
      if (!text) return;
      io.to(currentRoomId).emit("chat:message", {
        text,
        displayName: viewer?.displayName ?? "Someone",
        timestamp: Date.now(),
      });
    });

    // WebRTC signaling relay
    socket.on("webrtc:offer", (payload) => {
      if (!currentRoomId) return;
      const target = io.sockets.sockets.get(payload.targetViewerId);
      if (target) {
        target.emit("webrtc:offer", { sdp: payload.sdp, fromViewerId: socket.id });
      }
    });

    socket.on("webrtc:answer", (payload) => {
      if (!currentRoomId) return;
      const target = io.sockets.sockets.get(payload.fromViewerId);
      if (target) {
        target.emit("webrtc:answer", { sdp: payload.sdp, fromViewerId: socket.id });
      }
    });

    socket.on("webrtc:ice-candidate", (payload) => {
      if (!currentRoomId) return;
      const target = io.sockets.sockets.get(payload.targetViewerId);
      if (target) {
        target.emit("webrtc:ice-candidate", {
          candidate: payload.candidate,
          fromViewerId: socket.id,
        });
      }
    });
  });
}

function handleLeave(socket: AppSocket, roomId: string | null, io: AppServer) {
  if (!roomId) return;
  const room = getRoom(roomId);
  if (!room) return;
  room.viewers.delete(socket.id);
  socket.to(roomId).emit("room:viewer-left", socket.id);
  if (room.viewers.size === 0) {
    // Schedule deletion after 5 minutes of emptiness
    setTimeout(() => {
      const r = getRoom(roomId);
      if (r && r.viewers.size === 0) {
        deleteRoom(roomId);
      }
    }, 5 * 60 * 1000);
  } else {
    // Re-assign host if the host left
    const hostGone = !Array.from(room.viewers.values()).some((v) => v.isHost);
    if (hostGone) {
      const next = room.viewers.values().next().value;
      if (next) next.isHost = true;
    }
  }
}

import type { Room } from "@/types/room";

const rooms = new Map<string, Room>();
const heartbeatTimers = new Map<string, NodeJS.Timeout>();

const ROOM_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours

export function getRoom(id: string): Room | undefined {
  return rooms.get(id);
}

export function createRoom(room: Room): void {
  rooms.set(room.id, room);
}

export function deleteRoom(id: string): void {
  rooms.delete(id);
  const timer = heartbeatTimers.get(id);
  if (timer) {
    clearInterval(timer);
    heartbeatTimers.delete(id);
  }
}

export function setHeartbeatTimer(id: string, timer: NodeJS.Timeout): void {
  const existing = heartbeatTimers.get(id);
  if (existing) clearInterval(existing);
  heartbeatTimers.set(id, timer);
}

export function clearHeartbeatTimer(id: string): void {
  const timer = heartbeatTimers.get(id);
  if (timer) {
    clearInterval(timer);
    heartbeatTimers.delete(id);
  }
}

// Purge rooms inactive for more than TTL
setInterval(() => {
  const now = Date.now();
  for (const [id, room] of rooms) {
    if (now - room.lastActivityAt > ROOM_TTL_MS) {
      deleteRoom(id);
    }
  }
}, 30 * 60 * 1000); // check every 30 minutes

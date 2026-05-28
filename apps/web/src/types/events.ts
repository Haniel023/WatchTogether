import type { Viewer, VideoState, RoomSnapshot, WatchMode } from "./room";

export interface ClientToServerEvents {
  "room:create": (
    payload: { displayName: string; mode: WatchMode },
    cb: (res: { roomId: string }) => void
  ) => void;
  "room:join": (
    payload: { roomId: string; displayName: string },
    cb: (res: JoinResult) => void
  ) => void;
  "room:leave": () => void;

  "video:play": (payload: { positionMs: number; serverTime: number }) => void;
  "video:pause": (payload: { positionMs: number }) => void;
  "video:seek": (payload: { positionMs: number }) => void;
  "video:url-set": (payload: { url: string }) => void;
  "video:state-request": () => void;

  "sync:ping": (clientTime: number, cb: (serverTime: number) => void) => void;

  "chat:message": (payload: { text: string }) => void;

  "webrtc:offer": (payload: { sdp: RTCSessionDescriptionInit; targetViewerId: string }) => void;
  "webrtc:answer": (payload: { sdp: RTCSessionDescriptionInit; fromViewerId: string }) => void;
  "webrtc:ice-candidate": (payload: { candidate: RTCIceCandidateInit; targetViewerId: string }) => void;
}

export interface ServerToClientEvents {
  "room:viewer-joined": (viewer: Viewer) => void;
  "room:viewer-left": (viewerId: string) => void;
  "room:state": (room: RoomSnapshot) => void;

  "video:play": (payload: { positionMs: number; serverTime: number; byName: string }) => void;
  "video:pause": (payload: { positionMs: number; byName: string }) => void;
  "video:seek": (payload: { positionMs: number; byName: string }) => void;
  "video:url-set": (payload: { url: string; byName: string }) => void;
  "video:state-sync": (state: VideoState & { serverTime: number }) => void;
  "video:heartbeat": (payload: { positionMs: number; isPlaying: boolean; serverTime: number }) => void;

  "chat:message": (payload: { text: string; displayName: string; timestamp: number }) => void;

  "webrtc:offer": (payload: { sdp: RTCSessionDescriptionInit; fromViewerId: string }) => void;
  "webrtc:answer": (payload: { sdp: RTCSessionDescriptionInit; fromViewerId: string }) => void;
  "webrtc:ice-candidate": (payload: { candidate: RTCIceCandidateInit; fromViewerId: string }) => void;
}

export type JoinResult =
  | { ok: true; room: RoomSnapshot }
  | { ok: false; error: "NOT_FOUND" | "ROOM_FULL" };

export type WatchMode = "extension" | "youtube" | "webrtc";

export interface Viewer {
  id: string;
  displayName: string;
  isHost: boolean;
  joinedAt: number;
}

export interface VideoState {
  url: string;
  isPlaying: boolean;
  positionMs: number;
  playbackRate: number;
  lastUpdatedAt: number;
  lastUpdatedBy: string;
}

export interface Room {
  id: string;
  mode: WatchMode;
  viewers: Map<string, Viewer>;
  videoState: VideoState | null;
  createdAt: number;
  lastActivityAt: number;
}

export interface RoomSnapshot {
  id: string;
  mode: WatchMode;
  viewers: Viewer[];
  videoState: VideoState | null;
}

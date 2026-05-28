import { io, Socket } from "socket.io-client";
import type { BaseVideoAdapter } from "./adapters/base-adapter";

// We can't import the typed events from the web app directly in the extension,
// so we define the minimal shape we need here.
interface PlayPayload { positionMs: number; serverTime: number }
interface PausePayload { positionMs: number }
interface SeekPayload { positionMs: number }
interface HeartbeatPayload { positionMs: number; isPlaying: boolean; serverTime: number }
interface StateSyncPayload { positionMs: number; isPlaying: boolean; serverTime: number }

export class SocketBridge {
  private socket: Socket;
  private adapter: BaseVideoAdapter;
  private roomId: string;
  private displayName: string;
  private clockOffset = 0;
  private connected = false;

  constructor(serverUrl: string, roomId: string, displayName: string, adapter: BaseVideoAdapter) {
    this.roomId = roomId;
    this.displayName = displayName;
    this.adapter = adapter;

    this.socket = io(serverUrl, {
      transports: ["websocket"],
      autoConnect: false,
    });

    this.setupSocketListeners();
    this.setupAdapterListeners();
  }

  connect(): void {
    this.socket.connect();
  }

  disconnect(): void {
    if (this.connected) {
      this.socket.emit("room:leave");
    }
    this.socket.disconnect();
  }

  private serverNow(): number {
    return Date.now() + this.clockOffset;
  }

  private async measureClockOffset(): Promise<void> {
    const t0 = Date.now();
    await new Promise<void>((resolve) => {
      this.socket.emit("sync:ping", t0, (serverTime: number) => {
        const t1 = Date.now();
        this.clockOffset = serverTime - t0 - (t1 - t0) / 2;
        resolve();
      });
    });
  }

  private setupSocketListeners(): void {
    this.socket.on("connect", async () => {
      console.log("[WatchTogether] Socket connected:", this.socket.id);
      await this.measureClockOffset();

      // Join the room
      this.socket.emit("room:join", { roomId: this.roomId, displayName: this.displayName }, (res: { ok: boolean; error?: string }) => {
        if (!res.ok) {
          console.error("[WatchTogether] Failed to join room:", res.error);
          return;
        }
        this.connected = true;
        console.log("[WatchTogether] Joined room:", this.roomId);
        // Request current video state (in case we joined late)
        this.socket.emit("video:state-request");
      });
    });

    this.socket.on("disconnect", () => {
      this.connected = false;
      console.log("[WatchTogether] Socket disconnected");
    });

    this.socket.on("video:play", (payload: PlayPayload) => {
      const latency = this.serverNow() - payload.serverTime;
      const targetMs = payload.positionMs + latency;
      this.adapter.play(targetMs);
    });

    this.socket.on("video:pause", (payload: PausePayload) => {
      this.adapter.pause(payload.positionMs);
    });

    this.socket.on("video:seek", (payload: SeekPayload) => {
      this.adapter.seek(payload.positionMs);
    });

    this.socket.on("video:heartbeat", (payload: HeartbeatPayload) => {
      if (!payload.isPlaying) return;
      const latency = this.serverNow() - payload.serverTime;
      const expected = payload.positionMs + latency;
      const actual = this.adapter.getCurrentPositionMs();
      const drift = Math.abs(actual - expected);
      if (drift > 2000) {
        this.adapter.seek(expected);
      } else if (drift > 500) {
        const el = (this.adapter as unknown as { videoEl: HTMLVideoElement | null }).videoEl;
        if (el) {
          el.playbackRate = actual < expected ? 1.05 : 0.95;
          setTimeout(() => { el.playbackRate = 1.0; }, 3000);
        }
      }
    });

    this.socket.on("video:state-sync", (state: StateSyncPayload) => {
      const latency = this.serverNow() - state.serverTime;
      const targetMs = state.positionMs + latency;
      if (state.isPlaying) this.adapter.play(targetMs);
      else this.adapter.pause(targetMs);
    });
  }

  private setupAdapterListeners(): void {
    this.adapter.on("play", (positionMs) => {
      if (!this.connected) return;
      this.socket.emit("video:play", { positionMs, serverTime: this.serverNow() });
    });

    this.adapter.on("pause", (positionMs) => {
      if (!this.connected) return;
      this.socket.emit("video:pause", { positionMs });
    });

    this.adapter.on("seek", (positionMs) => {
      if (!this.connected) return;
      this.socket.emit("video:seek", { positionMs });
    });
  }
}

"use client";

import { useEffect, useRef, useCallback } from "react";
import type { AppSocket } from "./useSocket";

interface UseVideoSyncOptions {
  socket: AppSocket;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  enabled: boolean;
}

export function useVideoSync({ socket, videoRef, enabled }: UseVideoSyncOptions) {
  const clockOffsetRef = useRef(0);
  const suppressEventRef = useRef(false);

  // Measure clock offset with NTP-style ping
  useEffect(() => {
    if (!enabled) return;
    const measure = async () => {
      const t0 = Date.now();
      await new Promise<void>((resolve) => {
        socket.emit("sync:ping", t0, (serverTime) => {
          const t1 = Date.now();
          clockOffsetRef.current = serverTime - t0 - (t1 - t0) / 2;
          resolve();
        });
      });
    };
    measure();
    const interval = setInterval(measure, 30000);
    return () => clearInterval(interval);
  }, [socket, enabled]);

  const serverNow = useCallback(() => Date.now() + clockOffsetRef.current, []);

  // Suppress native events for a short window to avoid feedback loops
  const withSuppression = useCallback((fn: () => void) => {
    suppressEventRef.current = true;
    fn();
    setTimeout(() => { suppressEventRef.current = false; }, 200);
  }, []);

  // Receive play from server
  useEffect(() => {
    if (!enabled) return;
    const onPlay = (payload: { positionMs: number; serverTime: number }) => {
      const el = videoRef.current;
      if (!el) return;
      const latencyMs = serverNow() - payload.serverTime;
      const targetMs = payload.positionMs + latencyMs;
      withSuppression(() => {
        el.currentTime = targetMs / 1000;
        el.play().catch(() => {});
      });
    };
    socket.on("video:play", onPlay);
    return () => { socket.off("video:play", onPlay); };
  }, [socket, videoRef, enabled, serverNow, withSuppression]);

  // Receive pause from server
  useEffect(() => {
    if (!enabled) return;
    const onPause = (payload: { positionMs: number }) => {
      const el = videoRef.current;
      if (!el) return;
      withSuppression(() => {
        el.currentTime = payload.positionMs / 1000;
        el.pause();
      });
    };
    socket.on("video:pause", onPause);
    return () => { socket.off("video:pause", onPause); };
  }, [socket, videoRef, enabled, withSuppression]);

  // Receive seek from server
  useEffect(() => {
    if (!enabled) return;
    const onSeek = (payload: { positionMs: number }) => {
      const el = videoRef.current;
      if (!el) return;
      withSuppression(() => {
        el.currentTime = payload.positionMs / 1000;
      });
    };
    socket.on("video:seek", onSeek);
    return () => { socket.off("video:seek", onSeek); };
  }, [socket, videoRef, enabled, withSuppression]);

  // Drift correction via heartbeat
  useEffect(() => {
    if (!enabled) return;
    const onHeartbeat = (payload: { positionMs: number; isPlaying: boolean; serverTime: number }) => {
      const el = videoRef.current;
      if (!el || !payload.isPlaying) return;
      const latencyMs = serverNow() - payload.serverTime;
      const expectedMs = payload.positionMs + latencyMs;
      const actualMs = el.currentTime * 1000;
      const driftMs = Math.abs(actualMs - expectedMs);
      if (driftMs > 2000) {
        withSuppression(() => { el.currentTime = expectedMs / 1000; });
      } else if (driftMs > 500) {
        el.playbackRate = actualMs < expectedMs ? 1.05 : 0.95;
        setTimeout(() => { el.playbackRate = 1.0; }, 3000);
      }
    };
    socket.on("video:heartbeat", onHeartbeat);
    return () => { socket.off("video:heartbeat", onHeartbeat); };
  }, [socket, videoRef, enabled, serverNow, withSuppression]);

  // State sync for late joiners
  useEffect(() => {
    if (!enabled) return;
    const onStateSync = (state: { positionMs: number; isPlaying: boolean; serverTime: number }) => {
      const el = videoRef.current;
      if (!el) return;
      const latencyMs = serverNow() - state.serverTime;
      const targetMs = state.positionMs + latencyMs;
      withSuppression(() => {
        el.currentTime = targetMs / 1000;
        if (state.isPlaying) el.play().catch(() => {});
        else el.pause();
      });
    };
    socket.on("video:state-sync", onStateSync);
    return () => { socket.off("video:state-sync", onStateSync); };
  }, [socket, videoRef, enabled, serverNow, withSuppression]);

  // Emit play event when user presses play
  const emitPlay = useCallback(() => {
    if (suppressEventRef.current) return;
    const el = videoRef.current;
    if (!el) return;
    socket.emit("video:play", { positionMs: el.currentTime * 1000, serverTime: serverNow() });
  }, [socket, videoRef, serverNow]);

  // Emit pause event
  const emitPause = useCallback(() => {
    if (suppressEventRef.current) return;
    const el = videoRef.current;
    if (!el) return;
    socket.emit("video:pause", { positionMs: el.currentTime * 1000 });
  }, [socket, videoRef]);

  // Emit seek event
  const emitSeek = useCallback(() => {
    if (suppressEventRef.current) return;
    const el = videoRef.current;
    if (!el) return;
    socket.emit("video:seek", { positionMs: el.currentTime * 1000 });
  }, [socket, videoRef]);

  return { emitPlay, emitPause, emitSeek, suppressEventRef };
}

"use client";

import { useEffect, useState, useCallback } from "react";
import { useSocket } from "@/hooks/useSocket";
import { useYouTubePlayer, extractYouTubeId } from "@/hooks/useYouTubePlayer";
import SyncControls from "./SyncControls";
import type { VideoState } from "@/types/room";

const PLAYER_ID = "yt-player-container";

interface VideoPlayerYouTubeProps {
  videoState: VideoState | null;
  onUrlSet: (url: string) => void;
  isHost: boolean;
}

export default function VideoPlayerYouTube({ videoState, onUrlSet, isHost }: VideoPlayerYouTubeProps) {
  const socket = useSocket();
  const [urlInput, setUrlInput] = useState("");
  const [duration, setDuration] = useState(0);
  const [livePosition, setLivePosition] = useState(0);

  const videoId = videoState?.url ? extractYouTubeId(videoState.url) : null;

  const onPlay = useCallback((positionMs: number) => {
    socket.emit("video:play", { positionMs, serverTime: Date.now() });
  }, [socket]);

  const onPause = useCallback((positionMs: number) => {
    socket.emit("video:pause", { positionMs });
  }, [socket]);

  const onSeek = useCallback((positionMs: number) => {
    socket.emit("video:seek", { positionMs });
  }, [socket]);

  const { playerRef, ready, play, pause, seek, getCurrentPositionMs } = useYouTubePlayer({
    containerId: PLAYER_ID,
    videoId,
    onPlay,
    onPause,
    onSeek,
  });

  // Receive sync events and apply to player
  useEffect(() => {
    const onSyncPlay = (payload: { positionMs: number; serverTime: number }) => {
      const latency = Date.now() - payload.serverTime;
      play(payload.positionMs + latency);
    };
    const onSyncPause = (payload: { positionMs: number }) => {
      pause(payload.positionMs);
    };
    const onSyncSeek = (payload: { positionMs: number }) => {
      seek(payload.positionMs);
    };
    const onHeartbeat = (payload: { positionMs: number; isPlaying: boolean; serverTime: number }) => {
      if (!payload.isPlaying) return;
      const latency = Date.now() - payload.serverTime;
      const expected = payload.positionMs + latency;
      const actual = getCurrentPositionMs();
      const drift = Math.abs(actual - expected);
      if (drift > 2000) seek(expected);
    };
    const onStateSync = (state: { positionMs: number; isPlaying: boolean; serverTime: number }) => {
      const latency = Date.now() - state.serverTime;
      if (state.isPlaying) play(state.positionMs + latency);
      else pause(state.positionMs);
    };

    socket.on("video:play", onSyncPlay);
    socket.on("video:pause", onSyncPause);
    socket.on("video:seek", onSyncSeek);
    socket.on("video:heartbeat", onHeartbeat);
    socket.on("video:state-sync", onStateSync);
    return () => {
      socket.off("video:play", onSyncPlay);
      socket.off("video:pause", onSyncPause);
      socket.off("video:seek", onSyncSeek);
      socket.off("video:heartbeat", onHeartbeat);
      socket.off("video:state-sync", onStateSync);
    };
  }, [socket, play, pause, seek, getCurrentPositionMs]);

  // Poll duration + live position every second
  useEffect(() => {
    if (!ready) return;
    const interval = setInterval(() => {
      const dur = (playerRef.current?.getDuration?.() ?? 0) * 1000;
      if (dur !== duration) setDuration(dur);
      setLivePosition(getCurrentPositionMs());
    }, 1000);
    return () => clearInterval(interval);
  }, [ready, playerRef, duration, getCurrentPositionMs]);

  // Request state sync when player is ready (late joiner)
  useEffect(() => {
    if (ready) socket.emit("video:state-request");
  }, [ready, socket]);

  const handleLoadUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const url = urlInput.trim();
    if (!url) return;
    socket.emit("video:url-set", { url });
    setUrlInput("");
  };

  const handleControlPlay = () => {
    socket.emit("video:play", { positionMs: getCurrentPositionMs(), serverTime: Date.now() });
  };
  const handleControlPause = () => {
    socket.emit("video:pause", { positionMs: getCurrentPositionMs() });
  };
  const handleControlSeek = (positionMs: number) => {
    socket.emit("video:seek", { positionMs });
  };

  return (
    <div className="flex flex-col gap-3 w-full">
      {/* URL input */}
      <form onSubmit={handleLoadUrl} className="flex gap-2">
        <input
          type="text"
          placeholder="Paste a YouTube URL to watch together…"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          className="flex-1 rounded-lg px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-500 border border-slate-700"
          style={{ background: "rgba(255,255,255,0.05)" }}
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium"
        >
          Load
        </button>
      </form>

      {/* Player */}
      {videoId ? (
        <>
          <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
            <div id={PLAYER_ID} className="absolute inset-0 w-full h-full rounded-xl overflow-hidden" />
          </div>
          <SyncControls
            isPlaying={videoState?.isPlaying ?? false}
            positionMs={livePosition}
            durationMs={duration}
            onPlay={handleControlPlay}
            onPause={handleControlPause}
            onSeek={handleControlSeek}
          />
        </>
      ) : (
        <div
          className="w-full flex items-center justify-center rounded-xl border border-dashed border-slate-700 text-slate-500 text-sm"
          style={{ paddingBottom: "56.25%", position: "relative" }}
        >
          <span className="absolute">Paste a YouTube URL above to start</span>
        </div>
      )}
    </div>
  );
}

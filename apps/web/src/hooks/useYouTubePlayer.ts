"use client";

import { useEffect, useRef, useCallback, useState } from "react";

function loadYTApi(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  return new Promise((resolve) => {
    const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (!existing) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(tag);
    }
    window.onYouTubeIframeAPIReady = resolve;
  });
}

export function extractYouTubeId(url: string): string | null {
  const pattern = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/;
  const m = url.match(pattern);
  return m ? m[1] : null;
}

interface UseYouTubePlayerOptions {
  containerId: string;
  videoId: string | null;
  onPlay: (positionMs: number) => void;
  onPause: (positionMs: number) => void;
  onSeek: (positionMs: number) => void;
}

export function useYouTubePlayer({
  containerId,
  videoId,
  onPlay,
  onPause,
  onSeek,
}: UseYouTubePlayerOptions) {
  const playerRef = useRef<YTPlayer | null>(null);
  const [ready, setReady] = useState(false);
  const prevTimeRef = useRef(0);
  const suppressRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    loadYTApi().then(() => {
      if (!mounted) return;
      playerRef.current = new window.YT.Player(containerId, {
        videoId: videoId ?? undefined,
        playerVars: {
          controls: 0,
          disablekb: 1,
          modestbranding: 1,
          rel: 0,
        },
        events: {
          onReady: () => setReady(true),
          onStateChange: (e: { data: number }) => {
            if (suppressRef.current) return;
            const player = playerRef.current;
            if (!player) return;
            const PLAYING = 1;
            const PAUSED = 2;
            const pos = player.getCurrentTime() * 1000;
            if (e.data === PLAYING) {
              onPlay(pos);
            } else if (e.data === PAUSED) {
              const diff = Math.abs(pos - prevTimeRef.current);
              if (diff > 1000) onSeek(pos);
              else onPause(pos);
            }
            prevTimeRef.current = pos;
          },
        },
      });
    });
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerId]);

  useEffect(() => {
    if (!ready || !videoId || !playerRef.current) return;
    playerRef.current.loadVideoById(videoId);
    playerRef.current.pauseVideo();
  }, [ready, videoId]);

  const play = useCallback((positionMs?: number) => {
    suppressRef.current = true;
    if (positionMs !== undefined) playerRef.current?.seekTo(positionMs / 1000, true);
    playerRef.current?.playVideo();
    setTimeout(() => { suppressRef.current = false; }, 300);
  }, []);

  const pause = useCallback((positionMs?: number) => {
    suppressRef.current = true;
    playerRef.current?.pauseVideo();
    if (positionMs !== undefined) playerRef.current?.seekTo(positionMs / 1000, true);
    setTimeout(() => { suppressRef.current = false; }, 300);
  }, []);

  const seek = useCallback((positionMs: number) => {
    suppressRef.current = true;
    playerRef.current?.seekTo(positionMs / 1000, true);
    setTimeout(() => { suppressRef.current = false; }, 300);
  }, []);

  const getCurrentPositionMs = useCallback(() => {
    return (playerRef.current?.getCurrentTime() ?? 0) * 1000;
  }, []);

  return { playerRef, ready, play, pause, seek, getCurrentPositionMs };
}

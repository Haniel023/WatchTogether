"use client";

import { useState, useEffect, useRef } from "react";

interface SyncControlsProps {
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  onPlay: () => void;
  onPause: () => void;
  onSeek: (positionMs: number) => void;
}

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}:${String(m % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

export default function SyncControls({
  isPlaying,
  positionMs,
  durationMs,
  onPlay,
  onPause,
  onSeek,
}: SyncControlsProps) {
  const [seeking, setSeeking] = useState(false);
  const [seekValue, setSeekValue] = useState(0);
  const progressPercent = durationMs > 0 ? (positionMs / durationMs) * 100 : 0;

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSeeking(true);
    setSeekValue(Number(e.target.value));
  };

  const handleSeekCommit = (e: React.MouseEvent<HTMLInputElement> | React.TouchEvent<HTMLInputElement>) => {
    const val = Number((e.target as HTMLInputElement).value);
    const ms = (val / 100) * durationMs;
    onSeek(ms);
    setSeeking(false);
  };

  return (
    <div
      className="flex items-center gap-3 px-4 py-3 rounded-xl border border-slate-700"
      style={{ background: "rgba(15,15,19,0.9)" }}
    >
      {/* Play/Pause */}
      <button
        onClick={isPlaying ? onPause : onPlay}
        className="w-10 h-10 flex items-center justify-center rounded-full bg-indigo-600 hover:bg-indigo-500 text-white shrink-0 transition-colors"
        title={isPlaying ? "Pause" : "Play"}
      >
        {isPlaying ? (
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" />
          </svg>
        ) : (
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="5,3 19,12 5,21" />
          </svg>
        )}
      </button>

      {/* Time */}
      <span className="text-xs text-slate-400 font-mono tabular-nums shrink-0">
        {formatTime(positionMs)}
        {durationMs > 0 && ` / ${formatTime(durationMs)}`}
      </span>

      {/* Seek bar */}
      {durationMs > 0 && (
        <div className="relative flex-1 h-2 group">
          <div className="absolute inset-y-0 w-full rounded bg-slate-700" />
          <div
            className="absolute inset-y-0 left-0 rounded bg-indigo-500"
            style={{ width: `${seeking ? seekValue : progressPercent}%` }}
          />
          <input
            type="range"
            min={0}
            max={100}
            step={0.1}
            value={seeking ? seekValue : progressPercent}
            onChange={handleSeekChange}
            onMouseUp={handleSeekCommit}
            onTouchEnd={handleSeekCommit}
            className="absolute inset-0 w-full opacity-0 cursor-pointer h-2"
          />
        </div>
      )}
    </div>
  );
}

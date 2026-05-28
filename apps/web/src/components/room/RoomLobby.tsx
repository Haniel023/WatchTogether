"use client";

import { useState } from "react";

interface RoomLobbyProps {
  roomId: string;
  viewerCount: number;
}

export default function RoomLobby({ roomId, viewerCount }: RoomLobbyProps) {
  const [copied, setCopied] = useState(false);

  const roomUrl = typeof window !== "undefined"
    ? `${window.location.origin}/room/${roomId}`
    : "";

  const copyCode = () => {
    navigator.clipboard.writeText(roomId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const copyLink = () => {
    navigator.clipboard.writeText(roomUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="flex flex-col items-center gap-6 py-8 text-center">
      <div>
        <p className="text-slate-400 text-sm mb-2">Room code</p>
        <div
          className="text-4xl font-bold tracking-[0.2em] text-white font-mono cursor-pointer hover:text-indigo-400 transition-colors"
          onClick={copyCode}
          title="Click to copy"
        >
          {roomId}
        </div>
        <p className="text-slate-500 text-xs mt-1">Click to copy · Share with friends</p>
      </div>

      <div className="flex gap-3">
        <button
          onClick={copyCode}
          className="px-4 py-2 rounded-lg border border-slate-700 text-slate-300 text-sm hover:bg-slate-800 transition-colors"
        >
          {copied ? "Copied!" : "Copy Code"}
        </button>
        <button
          onClick={copyLink}
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium"
        >
          Share Link
        </button>
      </div>

      <div className="text-slate-500 text-sm">
        {viewerCount === 1
          ? "Just you — share the code to invite others"
          : `${viewerCount} people in this room`}
      </div>
    </div>
  );
}

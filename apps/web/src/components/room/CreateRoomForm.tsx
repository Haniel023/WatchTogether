"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSocket } from "@/hooks/useSocket";
import type { WatchMode } from "@/types/room";

const MODES: { value: WatchMode; label: string; description: string }[] = [
  { value: "youtube", label: "YouTube", description: "Sync YouTube videos — no extension needed" },
  { value: "extension", label: "Netflix / Disney+ / Other", description: "Use browser extension to sync any streaming site" },
  { value: "webrtc", label: "Screen Share", description: "Host shares their tab — only host needs a subscription" },
];

export default function CreateRoomForm() {
  const router = useRouter();
  const socket = useSocket();
  const [name, setName] = useState("");
  const [mode, setMode] = useState<WatchMode>("youtube");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError("Enter your display name"); return; }
    setLoading(true);
    socket.emit("room:create", { displayName: name.trim(), mode }, ({ roomId }) => {
      router.push(`/room/${roomId}?name=${encodeURIComponent(name.trim())}`);
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <input
        type="text"
        placeholder="Your display name"
        value={name}
        onChange={(e) => { setName(e.target.value); setError(""); }}
        maxLength={30}
        className="w-full rounded-lg px-3 py-2 text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500 border border-slate-700"
        style={{ background: "rgba(255,255,255,0.06)" }}
      />

      <div className="flex flex-col gap-2">
        {MODES.map((m) => (
          <label
            key={m.value}
            className={`flex items-start gap-3 rounded-lg px-3 py-2 cursor-pointer border transition-colors ${
              mode === m.value ? "border-indigo-500 bg-indigo-500/10" : "border-slate-700 hover:border-slate-500"
            }`}
          >
            <input
              type="radio"
              name="mode"
              value={m.value}
              checked={mode === m.value}
              onChange={() => setMode(m.value)}
              className="mt-1 accent-indigo-500"
            />
            <div>
              <div className="text-sm font-medium text-white">{m.label}</div>
              <div className="text-xs text-slate-400">{m.description}</div>
            </div>
          </label>
        ))}
      </div>

      {error && <p className="text-red-400 text-xs">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg py-2 px-4 font-semibold text-white text-sm transition-opacity disabled:opacity-60 bg-indigo-600 hover:bg-indigo-500"
      >
        {loading ? "Creating…" : "Create Room"}
      </button>
    </form>
  );
}

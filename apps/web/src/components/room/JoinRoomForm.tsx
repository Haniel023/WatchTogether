"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSocket } from "@/hooks/useSocket";

export default function JoinRoomForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const socket = useSocket();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const preCode = searchParams?.get("room");
    if (preCode) setCode(preCode.toUpperCase());
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError("Enter your display name"); return; }
    if (code.trim().length < 6) { setError("Enter a valid 6-character room code"); return; }
    setLoading(true);
    socket.emit("room:join", { roomId: code.trim().toUpperCase(), displayName: name.trim() }, (res) => {
      if (!res.ok) {
        setError(res.error === "NOT_FOUND" ? "Room not found. Check the code." : "Room is full.");
        setLoading(false);
        return;
      }
      router.push(`/room/${code.trim().toUpperCase()}?name=${encodeURIComponent(name.trim())}&joined=1`);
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

      <input
        type="text"
        placeholder="Room code (e.g. X7K2PQ)"
        value={code}
        onChange={(e) => { setCode(e.target.value.toUpperCase().slice(0, 6)); setError(""); }}
        maxLength={6}
        className="w-full rounded-lg px-3 py-2 text-white text-sm font-mono tracking-widest uppercase outline-none focus:ring-2 focus:ring-indigo-500 border border-slate-700"
        style={{ background: "rgba(255,255,255,0.06)" }}
      />

      {error && <p className="text-red-400 text-xs">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg py-2 px-4 font-semibold text-white text-sm transition-opacity disabled:opacity-60 border border-indigo-500/50 hover:bg-indigo-500/20"
        style={{ background: "rgba(99,102,241,0.1)" }}
      >
        {loading ? "Joining…" : "Join Room"}
      </button>
    </form>
  );
}

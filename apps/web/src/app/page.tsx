import { Suspense } from "react";
import CreateRoomForm from "@/components/room/CreateRoomForm";
import JoinRoomForm from "@/components/room/JoinRoomForm";

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-16"
      style={{ background: "linear-gradient(135deg, #0f0f13 0%, #1a1230 100%)" }}>
      {/* Header */}
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-3 mb-4">
          <span className="text-4xl">🎬</span>
          <h1 className="text-4xl font-bold text-white">WatchTogether</h1>
        </div>
        <p className="text-slate-400 text-lg max-w-md">
          Watch Netflix, Disney+, YouTube and more in perfect sync with your friends — no login required.
        </p>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
        <div className="rounded-2xl p-6 border border-indigo-500/30"
          style={{ background: "rgba(99,102,241,0.08)" }}>
          <h2 className="text-xl font-semibold text-white mb-1">Create a Room</h2>
          <p className="text-slate-400 text-sm mb-5">Start a new watch party and share the code.</p>
          <CreateRoomForm />
        </div>

        <div className="rounded-2xl p-6 border border-slate-700"
          style={{ background: "rgba(255,255,255,0.03)" }}>
          <h2 className="text-xl font-semibold text-white mb-1">Join a Room</h2>
          <p className="text-slate-400 text-sm mb-5">Enter a room code to join your friends.</p>
          <Suspense fallback={<div className="h-32 animate-pulse rounded-lg bg-slate-800" />}>
            <JoinRoomForm />
          </Suspense>
        </div>
      </div>

      {/* Feature pills */}
      <div className="flex flex-wrap gap-3 mt-10 justify-center">
        {["YouTube", "Netflix", "Disney+", "Amazon Prime", "Any streaming site"].map((s) => (
          <span
            key={s}
            className="px-3 py-1 rounded-full text-xs font-medium text-slate-300 border border-slate-700"
            style={{ background: "rgba(255,255,255,0.04)" }}
          >
            {s}
          </span>
        ))}
      </div>
    </main>
  );
}

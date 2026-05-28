"use client";

import { Suspense, useEffect, useState, use } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useSocket } from "@/hooks/useSocket";
import { useRoom } from "@/hooks/useRoom";
import RoomLobby from "@/components/room/RoomLobby";
import ViewerList from "@/components/room/ViewerList";
import ChatPanel from "@/components/chat/ChatPanel";
import VideoPlayerYouTube from "@/components/room/VideoPlayerYouTube";
import VideoPlayerWebRTC from "@/components/room/VideoPlayerWebRTC";
import ExtensionPrompt from "@/components/room/ExtensionPrompt";

interface Props {
  params: Promise<{ roomId: string }>;
}

function RoomPageInner({ roomId }: { roomId: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const socket = useSocket();

  const displayName = searchParams?.get("name") ?? "Viewer";
  const isJoining = searchParams?.get("joined") === "1";

  // Persist name for reconnect logic
  useEffect(() => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("wt_displayName", displayName);
    }
  }, [displayName]);

  const { viewers, mode, videoState, myId, isConnected } = useRoom(socket, roomId);
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState("");
  const [sidebarTab, setSidebarTab] = useState<"viewers" | "chat">("viewers");
  const [mobilePanel, setMobilePanel] = useState<"viewers" | "chat" | null>(null);

  const myViewer = viewers.find((v) => v.id === myId);
  const hostViewer = viewers.find((v) => v.isHost);
  const isHost = myViewer?.isHost ?? false;

  useEffect(() => {
    if (!isConnected) return;
    if (isJoining) {
      setJoined(true);
      return;
    }
    setJoined(true);
  }, [isConnected, isJoining]);

  // Handle URL-based direct join (sharing a link directly)
  useEffect(() => {
    if (!isConnected || joined) return;
    if (viewers.length === 0 && !isJoining) {
      socket.emit("room:join", { roomId, displayName }, (res) => {
        if (!res.ok) {
          setError(res.error === "NOT_FOUND" ? "Room not found." : "Room is full.");
        } else {
          setJoined(true);
        }
      });
    }
  }, [isConnected, joined, viewers, isJoining, socket, roomId, displayName]);

  const handleLeave = () => {
    socket.emit("room:leave");
    router.push("/");
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center flex-col gap-4">
        <p className="text-red-400 text-lg">{error}</p>
        <button
          onClick={() => router.push("/")}
          className="px-5 py-2 rounded-xl bg-indigo-600 text-white"
        >
          Back to Home
        </button>
      </div>
    );
  }

  if (!joined || !isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-400 text-sm animate-pulse">Connecting…</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg)" }}>
      {/* Top bar */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <span className="text-xl">🎬</span>
          <span className="font-semibold text-white">WatchTogether</span>
          <span
            className="hidden sm:inline px-2 py-0.5 rounded text-xs font-mono text-indigo-300 border border-indigo-500/30"
            style={{ background: "rgba(99,102,241,0.1)" }}
          >
            {roomId}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-400 hidden sm:inline">
            Hi, <span className="text-white font-medium">{displayName}</span>
          </span>
          <button
            onClick={handleLeave}
            className="px-3 py-1.5 rounded-lg text-sm text-slate-400 border border-slate-700 hover:border-red-500/50 hover:text-red-400 transition-colors"
          >
            Leave
          </button>
        </div>
      </header>

      {/* Main layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Video / lobby area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <RoomLobby roomId={roomId} viewerCount={viewers.length} />

          <div className="mt-4">
            {mode === "youtube" && (
              <VideoPlayerYouTube
                videoState={videoState}
                onUrlSet={(url) => socket.emit("video:url-set", { url })}
                isHost={isHost}
              />
            )}
            {mode === "extension" && (
              <div className="space-y-4">
                <ExtensionPrompt />
                {videoState && (
                  <div className="text-center text-slate-400 text-sm">
                    Currently syncing: <span className="text-white">{videoState.url}</span>
                  </div>
                )}
              </div>
            )}
            {mode === "webrtc" && (
              <VideoPlayerWebRTC
                isHost={isHost}
                hostId={hostViewer?.id ?? null}
                viewers={viewers}
                myId={myId}
              />
            )}
          </div>
        </main>

        {/* Sidebar — desktop */}
        <aside
          className="hidden md:flex flex-col w-72 border-l border-slate-800 shrink-0"
          style={{ background: "var(--surface)" }}
        >
          <div className="flex border-b border-slate-800">
            {(["viewers", "chat"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setSidebarTab(tab)}
                className={`flex-1 py-3 text-sm font-medium capitalize transition-colors ${
                  sidebarTab === tab
                    ? "text-white border-b-2 border-indigo-500"
                    : "text-slate-500 hover:text-slate-300"
                }`}
              >
                {tab === "viewers" ? `Viewers (${viewers.length})` : "Chat"}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-hidden flex flex-col">
            {sidebarTab === "viewers" ? (
              <div className="p-3 overflow-y-auto">
                <ViewerList viewers={viewers} myId={myId} />
              </div>
            ) : (
              <ChatPanel socket={socket} myName={displayName} />
            )}
          </div>
        </aside>
      </div>

      {/* Mobile bottom bar */}
      <div className="md:hidden flex border-t border-slate-800 bg-[#1a1a24]">
        {(["viewers", "chat"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setMobilePanel(mobilePanel === tab ? null : tab)}
            className={`flex-1 py-3 text-sm font-medium capitalize transition-colors ${
              mobilePanel === tab ? "text-white border-t-2 border-indigo-500" : "text-slate-500"
            }`}
          >
            {tab === "viewers" ? `👥 ${viewers.length}` : "💬 Chat"}
          </button>
        ))}
      </div>

      {/* Mobile panel drawer */}
      {mobilePanel && (
        <div
          className="md:hidden fixed inset-x-0 bottom-12 rounded-t-2xl border-t border-slate-800 overflow-hidden"
          style={{ background: "var(--surface)", height: "55vh", zIndex: 50 }}
        >
          {mobilePanel === "viewers" ? (
            <div className="p-4 overflow-y-auto h-full">
              <ViewerList viewers={viewers} myId={myId} />
            </div>
          ) : (
            <ChatPanel socket={socket} myName={displayName} />
          )}
        </div>
      )}
    </div>
  );
}

export default function RoomPage({ params }: Props) {
  const { roomId } = use(params);
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-400 text-sm animate-pulse">Loading…</div>
      </div>
    }>
      <RoomPageInner roomId={roomId} />
    </Suspense>
  );
}

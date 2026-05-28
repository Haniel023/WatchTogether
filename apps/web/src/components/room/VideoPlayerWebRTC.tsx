"use client";

import { useEffect } from "react";
import { useSocket } from "@/hooks/useSocket";
import { useWebRTCHost, useWebRTCViewer } from "@/hooks/useWebRTC";
import type { Viewer } from "@/types/room";

interface VideoPlayerWebRTCProps {
  isHost: boolean;
  hostId: string | null;
  viewers: Viewer[];
  myId: string;
}

export default function VideoPlayerWebRTC({ isHost, hostId, viewers, myId }: VideoPlayerWebRTCProps) {
  const socket = useSocket();
  const viewerIds = viewers.filter((v) => v.id !== myId).map((v) => v.id);

  const { isSharing, error: hostError, startSharing, stopSharing } = useWebRTCHost({
    socket,
    roomId: "",
    viewerIds,
    enabled: isHost,
  });

  const { videoRef, hasStream } = useWebRTCViewer({
    socket,
    hostId: isHost ? null : hostId,
    enabled: !isHost,
  });

  if (isHost) {
    return (
      <div className="flex flex-col items-center gap-4 py-10">
        {!isSharing ? (
          <>
            <div className="text-6xl">🖥️</div>
            <h3 className="text-xl font-semibold text-white">Share your screen</h3>
            <p className="text-slate-400 text-sm text-center max-w-sm">
              Share your browser tab showing Netflix, Disney+, or any other streaming site. Only you need a subscription.
            </p>
            {hostError && <p className="text-red-400 text-sm">{hostError}</p>}
            <button
              onClick={startSharing}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
            >
              Start Screen Share
            </button>
          </>
        ) : (
          <>
            <div className="text-4xl">📡</div>
            <p className="text-green-400 font-medium">Streaming to {viewerIds.length} viewer(s)</p>
            <button
              onClick={stopSharing}
              className="px-5 py-2 rounded-xl border border-red-500 text-red-400 hover:bg-red-500/10 text-sm"
            >
              Stop Sharing
            </button>
          </>
        )}
      </div>
    );
  }

  // Viewer side
  return (
    <div className="w-full">
      {!hasStream ? (
        <div
          className="w-full flex items-center justify-center rounded-xl border border-dashed border-slate-700 text-slate-500 text-sm"
          style={{ paddingBottom: "56.25%", position: "relative" }}
        >
          <span className="absolute text-center px-4">
            Waiting for host to start screen share…
          </span>
        </div>
      ) : (
        <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="absolute inset-0 w-full h-full rounded-xl object-contain bg-black"
          />
        </div>
      )}
    </div>
  );
}

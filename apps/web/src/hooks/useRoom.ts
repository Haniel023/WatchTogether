"use client";

import { useState, useEffect, useCallback } from "react";
import type { Viewer, VideoState, WatchMode } from "@/types/room";
import type { AppSocket } from "./useSocket";

export interface RoomState {
  roomId: string;
  mode: WatchMode;
  viewers: Viewer[];
  videoState: VideoState | null;
  myId: string;
  isConnected: boolean;
}

export function useRoom(socket: AppSocket, roomId: string): RoomState {
  const [viewers, setViewers] = useState<Viewer[]>([]);
  const [mode, setMode] = useState<WatchMode>("youtube");
  const [videoState, setVideoState] = useState<VideoState | null>(null);
  const [isConnected, setIsConnected] = useState(socket.connected);

  const onViewerJoined = useCallback((viewer: Viewer) => {
    setViewers((prev) => [...prev.filter((v) => v.id !== viewer.id), viewer]);
  }, []);

  const onViewerLeft = useCallback((viewerId: string) => {
    setViewers((prev) => prev.filter((v) => v.id !== viewerId));
  }, []);

  const onRoomState = useCallback(
    (room: { id: string; mode: WatchMode; viewers: Viewer[]; videoState: VideoState | null }) => {
      setMode(room.mode);
      setViewers(room.viewers);
      setVideoState(room.videoState);
    },
    []
  );

  const onVideoUrlSet = useCallback(
    (payload: { url: string; byName: string }) => {
      setVideoState((prev) =>
        prev
          ? { ...prev, url: payload.url }
          : {
              url: payload.url,
              isPlaying: false,
              positionMs: 0,
              playbackRate: 1,
              lastUpdatedAt: Date.now(),
              lastUpdatedBy: "",
            }
      );
    },
    []
  );

  const onVideoPlay = useCallback(
    (payload: { positionMs: number; serverTime: number; byName: string }) => {
      setVideoState((prev) =>
        prev ? { ...prev, isPlaying: true, positionMs: payload.positionMs } : prev
      );
    },
    []
  );

  const onVideoPause = useCallback(
    (payload: { positionMs: number; byName: string }) => {
      setVideoState((prev) =>
        prev ? { ...prev, isPlaying: false, positionMs: payload.positionMs } : prev
      );
    },
    []
  );

  const onVideoSeek = useCallback(
    (payload: { positionMs: number; byName: string }) => {
      setVideoState((prev) =>
        prev ? { ...prev, positionMs: payload.positionMs } : prev
      );
    },
    []
  );

  useEffect(() => {
    socket.on("room:state", onRoomState);
    socket.on("room:viewer-joined", onViewerJoined);
    socket.on("room:viewer-left", onViewerLeft);
    socket.on("video:url-set", onVideoUrlSet);
    socket.on("video:play", onVideoPlay);
    socket.on("video:pause", onVideoPause);
    socket.on("video:seek", onVideoSeek);

    const onConnect = () => {
      setIsConnected(true);
      // Rejoin the room with the stored display name after reconnect
      const name = sessionStorage.getItem("wt_displayName") ?? "Viewer";
      socket.emit("room:join", { roomId, displayName: name }, () => {});
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", () => setIsConnected(false));

    return () => {
      socket.off("room:state", onRoomState);
      socket.off("room:viewer-joined", onViewerJoined);
      socket.off("room:viewer-left", onViewerLeft);
      socket.off("video:url-set", onVideoUrlSet);
      socket.off("video:play", onVideoPlay);
      socket.off("video:pause", onVideoPause);
      socket.off("video:seek", onVideoSeek);
      socket.off("connect", onConnect);
    };
  }, [socket, roomId, onRoomState, onViewerJoined, onViewerLeft, onVideoUrlSet, onVideoPlay, onVideoPause, onVideoSeek]);

  return {
    roomId,
    mode,
    viewers,
    videoState,
    myId: socket.id ?? "",
    isConnected,
  };
}

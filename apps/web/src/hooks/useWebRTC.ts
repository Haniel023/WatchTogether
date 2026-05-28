"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import type { AppSocket } from "./useSocket";

interface UseWebRTCHostOptions {
  socket: AppSocket;
  roomId: string;
  viewerIds: string[];
  enabled: boolean;
}

export function useWebRTCHost({ socket, roomId, viewerIds, enabled }: UseWebRTCHostOptions) {
  const streamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const [isSharing, setIsSharing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createPeer = useCallback(
    async (viewerId: string, stream: MediaStream) => {
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      });
      peersRef.current.set(viewerId, pc);
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      pc.onicecandidate = (e) => {
        if (e.candidate) {
          socket.emit("webrtc:ice-candidate", {
            candidate: e.candidate.toJSON(),
            targetViewerId: viewerId,
          });
        }
      };
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit("webrtc:offer", { sdp: offer, targetViewerId: viewerId });
    },
    [socket]
  );

  const startSharing = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });
      streamRef.current = stream;
      setIsSharing(true);
      stream.getVideoTracks()[0].onended = () => stopSharing();
      for (const viewerId of viewerIds) {
        await createPeer(viewerId, stream);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start screen share");
    }
  }, [viewerIds, createPeer]);

  const stopSharing = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    peersRef.current.forEach((pc) => pc.close());
    peersRef.current.clear();
    setIsSharing(false);
  }, []);

  // When a new viewer joins while sharing, create a peer for them
  useEffect(() => {
    if (!isSharing || !streamRef.current) return;
    for (const viewerId of viewerIds) {
      if (!peersRef.current.has(viewerId)) {
        createPeer(viewerId, streamRef.current);
      }
    }
  }, [viewerIds, isSharing, createPeer]);

  // Handle incoming answers
  useEffect(() => {
    if (!enabled) return;
    const onAnswer = async (payload: { sdp: RTCSessionDescriptionInit; fromViewerId: string }) => {
      const pc = peersRef.current.get(payload.fromViewerId);
      if (pc) await pc.setRemoteDescription(payload.sdp);
    };
    socket.on("webrtc:answer", onAnswer);
    return () => { socket.off("webrtc:answer", onAnswer); };
  }, [socket, enabled]);

  // Handle ICE candidates from viewers
  useEffect(() => {
    if (!enabled) return;
    const onIce = async (payload: { candidate: RTCIceCandidateInit; fromViewerId: string }) => {
      const pc = peersRef.current.get(payload.fromViewerId);
      if (pc) await pc.addIceCandidate(payload.candidate);
    };
    socket.on("webrtc:ice-candidate", onIce);
    return () => { socket.off("webrtc:ice-candidate", onIce); };
  }, [socket, enabled]);

  useEffect(() => () => stopSharing(), [stopSharing]);

  return { isSharing, error, startSharing, stopSharing };
}

interface UseWebRTCViewerOptions {
  socket: AppSocket;
  hostId: string | null;
  enabled: boolean;
}

export function useWebRTCViewer({ socket, hostId, enabled }: UseWebRTCViewerOptions) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const [hasStream, setHasStream] = useState(false);

  useEffect(() => {
    if (!enabled || !hostId) return;

    const pc = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });
    pcRef.current = pc;

    pc.ontrack = (e) => {
      if (videoRef.current) {
        videoRef.current.srcObject = e.streams[0];
        setHasStream(true);
      }
    };

    pc.onicecandidate = (e) => {
      if (e.candidate && hostId) {
        socket.emit("webrtc:ice-candidate", {
          candidate: e.candidate.toJSON(),
          targetViewerId: hostId,
        });
      }
    };

    const onOffer = async (payload: { sdp: RTCSessionDescriptionInit; fromViewerId: string }) => {
      if (payload.fromViewerId !== hostId) return;
      await pc.setRemoteDescription(payload.sdp);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("webrtc:answer", { sdp: answer, fromViewerId: socket.id! });
    };

    const onIce = async (payload: { candidate: RTCIceCandidateInit; fromViewerId: string }) => {
      if (payload.fromViewerId !== hostId) return;
      await pc.addIceCandidate(payload.candidate);
    };

    socket.on("webrtc:offer", onOffer);
    socket.on("webrtc:ice-candidate", onIce);

    return () => {
      socket.off("webrtc:offer", onOffer);
      socket.off("webrtc:ice-candidate", onIce);
      pc.close();
    };
  }, [socket, hostId, enabled]);

  return { videoRef, hasStream };
}

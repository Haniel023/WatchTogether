import { NextRequest, NextResponse } from "next/server";
import { generateRoomId } from "@/lib/generate-room-id";
import { createRoom } from "@/lib/room-store";
import type { WatchMode } from "@/types/room";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const displayName = String(body.displayName ?? "").trim().slice(0, 30) || "Host";
    const mode: WatchMode = body.mode ?? "extension";

    const roomId = generateRoomId();
    createRoom({
      id: roomId,
      mode,
      viewers: new Map(),
      videoState: null,
      createdAt: Date.now(),
      lastActivityAt: Date.now(),
    });

    return NextResponse.json({ roomId }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
}

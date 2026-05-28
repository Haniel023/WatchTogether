"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { AppSocket } from "@/hooks/useSocket";
import Avatar from "@/components/ui/Avatar";

interface ChatMessage {
  id: string;
  text: string;
  displayName: string;
  timestamp: number;
}

interface ChatPanelProps {
  socket: AppSocket;
  myName: string;
}

export default function ChatPanel({ socket, myName }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const onMessage = useCallback(
    (payload: { text: string; displayName: string; timestamp: number }) => {
      setMessages((prev) => [
        ...prev,
        { id: `${payload.timestamp}-${Math.random()}`, ...payload },
      ]);
    },
    []
  );

  useEffect(() => {
    socket.on("chat:message", onMessage);
    return () => { socket.off("chat:message", onMessage); };
  }, [socket, onMessage]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    socket.emit("chat:message", { text });
    setInput("");
  };

  return (
    <div className="flex flex-col h-full">
      <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-3 px-3 pt-3">
        Chat
      </h3>
      <div className="flex-1 overflow-y-auto px-3 space-y-2">
        {messages.length === 0 && (
          <p className="text-slate-600 text-xs text-center mt-4">No messages yet</p>
        )}
        {messages.map((m) => (
          <div key={m.id} className="flex gap-2 items-start">
            <Avatar name={m.displayName} size="sm" />
            <div className="flex-1 min-w-0">
              <span className="text-xs font-medium text-indigo-400">{m.displayName}</span>
              <p className="text-sm text-slate-300 break-words">{m.text}</p>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={send} className="flex gap-2 p-3 border-t border-slate-800">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Say something…"
          maxLength={500}
          className="flex-1 rounded-lg px-3 py-2 text-sm text-white outline-none focus:ring-1 focus:ring-indigo-500 border border-slate-700"
          style={{ background: "rgba(255,255,255,0.05)" }}
        />
        <button
          type="submit"
          className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium"
        >
          Send
        </button>
      </form>
    </div>
  );
}

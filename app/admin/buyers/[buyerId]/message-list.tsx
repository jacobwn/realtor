"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MESSAGE_POLL_INTERVAL_MS } from "@/lib/config";
import type { ChatMessage } from "@/lib/messages";
import { sendMessage } from "./actions";

export function MessageList({
  buyerId,
  initialMessages,
}: {
  buyerId: number;
  initialMessages: ChatMessage[];
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const lastId = useRef(initialMessages.at(-1)?.id ?? 0);

  const poll = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/admin/buyers/${buyerId}/messages?after=${lastId.current}`,
      );
      if (!res.ok) return;

      const data: { messages: ChatMessage[] } = await res.json();
      if (data.messages.length === 0) return;

      lastId.current = Math.max(
        lastId.current,
        data.messages[data.messages.length - 1].id,
      );
      // Skip ids we already have, in case two polls overlap.
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        return [...prev, ...data.messages.filter((m) => !seen.has(m.id))];
      });
    } catch {
      // network hiccup: try again next time
    }
  }, [buyerId]);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    async function loop() {
      await poll();
      if (!cancelled) timer = setTimeout(loop, MESSAGE_POLL_INTERVAL_MS);
    }

    timer = setTimeout(loop, MESSAGE_POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [poll]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const result = await sendMessage(buyerId, text);
      if (result) {
        setError(result.error);
        return;
      }
      setText("");
      await poll(); // show the sent message right away
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      {messages.length === 0 ? (
        <p>No messages yet.</p>
      ) : (
        <ul>
          {messages.map((m) => (
            <li key={m.id}>
              <strong>{m.direction === "in" ? "Buyer" : "Us"}:</strong> {m.body}{" "}
              <small suppressHydrationWarning>
                {new Date(m.createdAt).toLocaleString("en-GB")}
              </small>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={onSubmit}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message"
        />
        <button disabled={sending || !text.trim()}>
          {sending ? "Sending…" : "Send"}
        </button>
        {error && <p>{error}</p>}
      </form>
    </div>
  );
}
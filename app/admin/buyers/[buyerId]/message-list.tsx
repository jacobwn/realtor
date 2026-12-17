"use client";

import { useEffect, useRef, useState } from "react";
import { MESSAGE_POLL_INTERVAL_MS } from "@/lib/config";
import type { ChatMessage } from "@/lib/messages";

export function MessageList({
  buyerId,
  initialMessages,
}: {
  buyerId: number;
  initialMessages: ChatMessage[];
}) {
  const [messages, setMessages] = useState(initialMessages);
  const lastId = useRef(initialMessages.at(-1)?.id ?? 0);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    async function poll() {
      try {
        const res = await fetch(
          `/api/admin/buyers/${buyerId}/messages?after=${lastId.current}`,
        );
        if (res.ok) {
          const data: { messages: ChatMessage[] } = await res.json();
          if (!cancelled && data.messages.length > 0) {
            lastId.current = data.messages[data.messages.length - 1].id;
            setMessages((prev) => [...prev, ...data.messages]);
          }
        }
      } catch {
        // network hiccup: just try again on the next tick
      }
      // Schedule the next poll only after this one finished, so requests never overlap.
      if (!cancelled) timer = setTimeout(poll, MESSAGE_POLL_INTERVAL_MS);
    }

    timer = setTimeout(poll, MESSAGE_POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [buyerId]);

  if (messages.length === 0) return <p>No messages yet.</p>;

  return (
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
  );
}
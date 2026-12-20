"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MESSAGE_POLL_INTERVAL_MS } from "@/lib/config";
import type { ChatMessage } from "@/lib/messages";
import { sendMessage, suggestReply } from "./actions";

const when = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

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
  const [suggesting, setSuggesting] = useState(
    initialMessages.at(-1)?.direction === "in", // we start suggesting on load in that case
  );
  const lastId = useRef(initialMessages.at(-1)?.id ?? 0);
  const autoSuggested = useRef(false);
  const listRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);

  function onScroll() {
    const el = listRef.current;
    if (!el) return;
    // "at the bottom" = within 40px of it
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  }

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

  // Polling loop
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

  // On page load: if the buyer wrote last, suggest a reply once.
  useEffect(() => {
    if (autoSuggested.current) return;
    autoSuggested.current = true;
    if (initialMessages.at(-1)?.direction !== "in") return;

    suggestReply(buyerId)
      .then((result) => {
        if ("error" in result) setError(result.error);
        // don't overwrite something the realtor started typing
        else setText((prev) => (prev.trim() ? prev : result.text));
      })
      .catch(() => setError("Could not generate a suggestion"))
      .finally(() => setSuggesting(false));
  }, [buyerId, initialMessages]);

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

  async function onSuggest() {
    setSuggesting(true);
    setError(null);
    try {
      const result = await suggestReply(buyerId);
      if ("error" in result) setError(result.error);
      else setText(result.text);
    } finally {
      setSuggesting(false);
    }
  }

  // Keep the box scrolled to the bottom when messages change (and on first load)
  useEffect(() => {
    const el = listRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  return (
    <div className="-mx-16 flex flex-col gap-2">
      <div
        ref={listRef}
        onScroll={onScroll}
        className="h-96 overflow-y-scroll rounded-lg p-1.5 [&::-webkit-scrollbar]:w-3 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded [&::-webkit-scrollbar-thumb]:bg-gray-400/60"
      >
        {messages.length === 0 ? (
          <p className="text-center text-sm text-gray-500">No messages yet.</p>
        ) : (
          <ul className="flex flex-col">
            {messages.map((m, i) => {
              const outgoing = m.direction === "out";
              const sameSenderAsPrev = messages[i - 1]?.direction === m.direction;

              return (
                <li
                  key={m.id}
                  className={`flex ${outgoing ? "justify-end" : "justify-start"} ${
                    sameSenderAsPrev ? "mt-0.5" : "mt-1.5"
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg border border-black px-2 py-1 text-sm text-gray-900 ${
                      sameSenderAsPrev ? "" : outgoing ? "rounded-tr-none" : "rounded-tl-none"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{m.body}</p>
                    <small className="block text-right text-[11px] leading-tight text-gray-500">
                      {when.format(new Date(m.createdAt))} UTC
                    </small>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message"
          rows={4}
          className="w-full border p-2 text-sm"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onSuggest()}
            disabled={suggesting || sending}
            className="border px-2 py-1 disabled:opacity-50"
          >
            {suggesting ? "Suggesting…" : "Suggest"}
          </button>
          <button
            disabled={sending || suggesting || !text.trim()}
            className="bg-black px-2 py-1 text-white disabled:opacity-50"
          >
            {sending ? "Sending…" : "Send"}
          </button>
        </div>
        {error && <p className="text-sm">{error}</p>}
      </form>
    </div>
  );
}
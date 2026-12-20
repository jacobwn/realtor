"use client";

import { useState } from "react";

export function CopyButton({ text }: { text: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  return (
    <button
      type="button"
      className="border px-2 py-1 text-sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setStatus("copied");
        } catch {
          setStatus("failed");
        }
        setTimeout(() => setStatus("idle"), 2000);
      }}
    >
      {status === "copied"
        ? "Copied ✓"
        : status === "failed"
          ? "Copy failed"
          : "Copy description"}
    </button>
  );
}
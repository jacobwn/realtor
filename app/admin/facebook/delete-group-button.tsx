"use client";

import { useState, useTransition } from "react";
import { deleteGroup } from "./actions";

export function DeleteGroupButton({ groupId }: { groupId: number }) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="border px-2 py-1 text-sm">
        Delete
      </button>
    );
  }

  return (
    <span className="flex items-center gap-2 text-sm">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await deleteGroup(groupId);
          })
        }
        className="border px-2 py-1"
      >
        {pending ? "Deleting..." : "Confirm"}
      </button>
      {!pending && (
        <button type="button" onClick={() => setConfirming(false)} className="border px-2 py-1">
          Cancel
        </button>
      )}
    </span>
  );
}
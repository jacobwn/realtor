"use client";

import { useState, useTransition } from "react";
import { deleteHouse } from "./actions";

export function DeleteHouseButton({ houseId }: { houseId: number }) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="border px-2 py-1 text-sm">
        Delete house
      </button>
    );
  }

  return (
    <span className="flex items-center gap-2 text-sm">
      <span>Delete this house and all its images?</span>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await deleteHouse(houseId);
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
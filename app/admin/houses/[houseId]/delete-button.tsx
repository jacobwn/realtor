// app/admin/houses/[houseId]/images/delete-button.tsx
"use client";

import { useState, useTransition } from "react";
import { deleteImage } from "./image-actions";

export function DeleteButton({ houseId, imageId }: { houseId: number; imageId: number }) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="border px-2">
        Delete
      </button>
    );
  }

  return (
    <span>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await deleteImage(houseId, imageId);
          })
        }
        className="border px-2"
      >
        {pending ? "Deleting..." : "Confirm"}
      </button>
      {!pending && (
        <button type="button" onClick={() => setConfirming(false)} className="border px-2">
          Cancel
        </button>
      )}
    </span>
  );
}
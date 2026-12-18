"use client";

import { useActionState } from "react";
import { updateBuyerComment } from "./actions";

export function BuyerCommentForm({
  buyerId,
  initialComment,
}: {
  buyerId: number;
  initialComment: string;
}) {
  const [state, action, pending] = useActionState(
    updateBuyerComment.bind(null, buyerId),
    null,
  );

  return (
    <form action={action} className="flex flex-col gap-2">
      <textarea
        name="comment"
        placeholder="Comment"
        rows={3}
        // after an error keep what was typed, otherwise show the saved value
        defaultValue={state?.values?.comment ?? initialComment}
        className="border p-2"
      />
      <button
        type="submit"
        disabled={pending}
        className="bg-black p-2 text-white disabled:opacity-50"
      >
        {pending ? "Saving…" : "Save comment"}
      </button>

      {!pending && state?.ok && <p className="text-sm text-green-600">Saved ✓</p>}
      {!pending && state && !state.ok && (
        <p className="text-sm text-red-600">{state.error}</p>
      )}
    </form>
  );
}
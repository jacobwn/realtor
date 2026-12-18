"use client";

import { useActionState } from "react";
import { createBuyer } from "./actions";

export function CreateBuyerForm() {
  const [state, action, pending] = useActionState(createBuyer, null);

  return (
    <form action={action} className="mx-auto mt-24 flex max-w-xs flex-col gap-3">
      <input
        name="name"
        placeholder="Name"
        required
        defaultValue={state?.values?.name}
        className="border p-2"
      />

      <textarea
        name="comment"
        placeholder="Comment (optional)"
        rows={3}
        defaultValue={state?.values?.comment}
        className="border p-2"
      />

      <button type="submit" disabled={pending} className="bg-black p-2 text-white disabled:opacity-50">
        {pending ? "Creating…" : "Create buyer"}
      </button>

      {!pending && state?.ok && <p className="text-sm text-green-600">Created ✓</p>}
      {!pending && state && !state.ok && <p className="text-sm text-red-600">{state.error}</p>}
    </form>
  );
}
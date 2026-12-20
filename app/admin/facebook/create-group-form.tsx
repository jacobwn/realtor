"use client";

import { useActionState } from "react";
import { createGroup } from "./actions";

const label = "flex flex-col gap-1 text-sm";
const field = "border p-2 text-base";

export function CreateGroupForm() {
  const [state, action, pending] = useActionState(createGroup, null);

  return (
    <form action={action} className="flex flex-col gap-3">
      <label className={label}>
        Group name
        <input type="text" name="name" maxLength={200} required className={field} />
      </label>

      <label className={label}>
        Group link
        <input
          type="url"
          name="url"
          placeholder="https://www.facebook.com/groups/..."
          required
          className={field}
        />
      </label>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="bg-black px-4 py-2 text-white disabled:opacity-50"
        >
          {pending ? "Saving…" : "Add group"}
        </button>
        {!pending && state?.ok && (
          <span className="text-sm text-green-600">Added ✓</span>
        )}
        {!pending && state && !state.ok && (
          <span className="text-sm text-red-600">{state.error}</span>
        )}
      </div>
    </form>
  );
}
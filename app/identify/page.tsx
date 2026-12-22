"use client";
import { useActionState } from "react";
import { identify } from "./actions";

export default function Page() {
  const [result, action, pending] = useActionState(identify, "");
  return (
    <form action={action}>
      <input type="file" name="image" accept="image/*" required />
      <button disabled={pending}>Go</button>
      <p>{pending ? "..." : result}</p>
    </form>
  );
}
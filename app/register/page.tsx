"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    const { error } = await authClient.signUp.email({
      name: form.get("name") as string,
      email: form.get("email") as string,
      password: form.get("password") as string,
    });
    if (error) setError(error.message ?? "Sign up failed");
    router.refresh();
  }

  if (isPending) return <p className="mt-24 text-center">Loading...</p>;

  if (session) {
    return (
      <div className="mx-auto mt-24 flex max-w-xs flex-col gap-3">
        <p className="text-center">Signed in as {session.user.email}</p>
        <button
          onClick={() => authClient.signOut()}
          className="bg-black p-2 text-white"
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto mt-24 flex max-w-xs flex-col gap-3">
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <input name="name" placeholder="Name" className="border p-2" />
        <input name="email" type="email" placeholder="Email" className="border p-2" />
        <input name="password" type="password" placeholder="Password" className="border p-2" />
        <button className="bg-black p-2 text-white">Sign up</button>
      </form>

      <p className="text-center text-sm">or</p>

      <button
        onClick={() =>
          authClient.signIn.social({ provider: "google", callbackURL: "/" })
        }
        className="border p-2"
      >
        Continue with Google
      </button>

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
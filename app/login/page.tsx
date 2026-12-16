"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [error, setError] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    if (session) router.replace("/dashboard");
    router.refresh();
  }, [session, router]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);

    const { error } = await authClient.signIn.email({
      email: form.get("email") as string,
      password: form.get("password") as string,
    });

    if (error) {
      setError(error.message ?? "Login failed");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  async function onGoogle() {
    setError("");
    setGoogleLoading(true);

    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/dashboard",
      errorCallbackURL: "/login",
    });

    if (error) {
      setError(error.message ?? "Google login failed");
      setGoogleLoading(false);
    }
  }

  if (isPending || session) return null;

  return (
    <div className="mx-auto mt-24 flex max-w-xs flex-col gap-3">
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <input name="email" type="email" placeholder="Email" className="border p-2" />
        <input name="password" type="password" placeholder="Password" className="border p-2" />
        <button className="bg-black p-2 text-white">Log in</button>
      </form>

      <p className="text-center text-sm">or</p>

      <button
        type="button"
        onClick={onGoogle}
        disabled={googleLoading}
        className="border p-2 disabled:opacity-50"
      >
        {googleLoading ? "Redirecting..." : "Continue with Google"}
      </button>

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
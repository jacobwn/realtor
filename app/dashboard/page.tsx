import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export const instant = false;

export default async function Dashboard() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  async function logout() {
    "use server";
    await auth.api.signOut({ headers: await headers() });
    redirect("/login");
  }

  const origin = process.env.BETTER_AUTH_URL;

  return (
    <div className="mx-auto mt-24 flex max-w-xs flex-col gap-3">
      <p>Hello {session.user.name}</p>
      <p>Your ID is {session.user.id}</p>
      <p>Your ROLE is {session.user.role}</p>
      <p className="break-all text-sm">Invite link: {origin}/invite/{session.user.id}</p>
      <form action={logout} className="flex flex-col">
        <button className="bg-black p-2 text-white">Log out</button>
      </form>
    </div>
  );
}
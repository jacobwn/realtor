// lib/require-admin.ts
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

/** Returns the session if the signed-in user is an admin, otherwise null. */
export async function getAdminSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "admin") return null;
  return session;
}

/** For pages: redirects if not an admin. */
export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/login"); // or notFound() to hide that /admin exists
  return session;
}

/** For server actions: throws if not an admin. */
export async function assertAdmin() {
  const session = await getAdminSession();
  if (!session) throw new Error("Unauthorized");
  return session;
}
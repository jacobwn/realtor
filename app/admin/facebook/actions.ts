"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { facebookGroups, houseFacebookPosts } from "@/lib/schema";
import { getAdminSession } from "@/lib/require-admin";

async function assertAdmin() {
  if (!(await getAdminSession())) throw new Error("Unauthorized");
}

export type FormState = { ok: boolean; error?: string } | null;

function isFacebookHost(host: string) {
  const h = host.toLowerCase();
  return (
    h === "facebook.com" ||
    h.endsWith(".facebook.com") ||
    h === "fb.com" ||
    h.endsWith(".fb.com")
  );
}

export async function createGroup(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await assertAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const rawUrl = String(formData.get("url") ?? "").trim();

  if (!name || name.length > 200) {
    return { ok: false, error: "Name is required (200 characters max)" };
  }

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return { ok: false, error: "That link isn't a valid URL" };
  }
  if (url.protocol !== "https:" || !isFacebookHost(url.hostname)) {
    return { ok: false, error: "The link must be an https Facebook URL" };
  }

  await db.insert(facebookGroups).values({ name, url: url.toString() });

  revalidatePath("/admin/facebook");
  return { ok: true };
}

/** Cascade removes this group's rows in house_facebook_posts. */
export async function deleteGroup(groupId: number) {
  await assertAdmin();
  if (!Number.isInteger(groupId)) throw new Error("Invalid group");

  await db.delete(facebookGroups).where(eq(facebookGroups.id, groupId));

  revalidatePath("/admin/facebook");
}

/** Creates the (house, group) row, or moves its date to now if it already exists. */
export async function markPosted(groupId: number, houseId: number) {
  await assertAdmin();
  if (!Number.isInteger(groupId) || !Number.isInteger(houseId)) {
    throw new Error("Invalid ids");
  }

  const now = new Date();
  await db
    .insert(houseFacebookPosts)
    .values({ houseId, groupId, lastPostedAt: now })
    .onConflictDoUpdate({
      target: [houseFacebookPosts.houseId, houseFacebookPosts.groupId],
      set: { lastPostedAt: now },
    });

  revalidatePath(`/admin/facebook/${groupId}`);
}
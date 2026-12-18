"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { buyers, phoneNumbers, buyerHouses, showings } from "@/lib/schema";
import { assertAdmin } from "@/lib/require-admin";
import { after } from "next/server";
import { sendMockMessage, simulateBuyerReply } from "@/lib/mock-whatsapp";
import { generateSuggestion } from "@/lib/suggest-reply";

export type UpdateBuyerCommentState = {
  ok: boolean;
  error?: string;
  values?: { comment: string }; // to keep what was typed on error
} | null;

export async function updateBuyerComment(
  buyerId: number,
  _prev: UpdateBuyerCommentState,
  formData: FormData,
): Promise<UpdateBuyerCommentState> {
  await assertAdmin();
  if (!Number.isInteger(buyerId)) throw new Error("Invalid id");

  const raw = String(formData.get("comment") ?? "");
  const comment = raw.trim();

  if (comment.length > 2000) {
    return {
      ok: false,
      error: "Comment is too long (max 2000 characters)",
      values: { comment: raw },
    };
  }

  await db
    .update(buyers)
    .set({ comment: comment || null })
    .where(eq(buyers.id, buyerId));

  revalidatePath(path(buyerId));
  return { ok: true };
}

export async function addShowing(
  buyerId: number,
  houseId: number,
  formData: FormData,
) {
  await assertAdmin();
  if (!Number.isInteger(buyerId) || !Number.isInteger(houseId)) {
    throw new Error("Invalid id");
  }

  const raw = formData.get("scheduledAt");
  const scheduledAt = typeof raw === "string" ? new Date(raw) : null;
  if (!scheduledAt || Number.isNaN(scheduledAt.getTime())) {
    throw new Error("Invalid date");
  }
  const comment = String(formData.get("comment") ?? "").trim() || null;

  await db.insert(showings).values({ buyerId, houseId, scheduledAt, comment });

  revalidatePath(path(buyerId));
}

export async function updateShowingComment(
  buyerId: number,
  showingId: number,
  formData: FormData,
) {
  await assertAdmin();
  if (!Number.isInteger(buyerId) || !Number.isInteger(showingId)) {
    throw new Error("Invalid id");
  }

  const comment = String(formData.get("comment") ?? "").trim() || null;

  await db
    .update(showings)
    .set({ comment })
    .where(and(eq(showings.id, showingId), eq(showings.buyerId, buyerId)));

  revalidatePath(path(buyerId));
}

export async function deleteShowing(buyerId: number, showingId: number) {
  await assertAdmin();
  if (!Number.isInteger(buyerId) || !Number.isInteger(showingId)) {
    throw new Error("Invalid id");
  }

  await db
    .delete(showings)
    .where(and(eq(showings.id, showingId), eq(showings.buyerId, buyerId)));

  revalidatePath(path(buyerId));
}


function path(buyerId: number) {
  return `/admin/buyers/${buyerId}`;
}

export async function addInterest(buyerId: number, houseId: number) {
  await assertAdmin();
  if (!Number.isInteger(buyerId) || !Number.isInteger(houseId)) {
    throw new Error("Invalid id");
  }

  await db.insert(buyerHouses).values({ buyerId, houseId }).onConflictDoNothing();

  revalidatePath(path(buyerId));
}

export async function removeInterest(buyerId: number, houseId: number) {
  await assertAdmin();
  if (!Number.isInteger(buyerId) || !Number.isInteger(houseId)) {
    throw new Error("Invalid id");
  }

  await db
    .delete(buyerHouses)
    .where(and(eq(buyerHouses.buyerId, buyerId), eq(buyerHouses.houseId, houseId)));

  revalidatePath(path(buyerId));
}

export async function suggestReply(
  buyerId: number,
): Promise<{ text: string } | { error: string }> {
  await assertAdmin();
  if (!Number.isInteger(buyerId)) throw new Error("Invalid id");

  const [phone] = await db
    .select({ number: phoneNumbers.number })
    .from(phoneNumbers)
    .where(eq(phoneNumbers.buyerId, buyerId))
    .limit(1);
  if (!phone) return { error: "This buyer has no linked number" };

  try {
    return { text: await generateSuggestion(phone.number) };
  } catch (e) {
    console.error("Suggestion failed", e);
    return { error: "Could not generate a suggestion" };
  }
}

export async function sendMessage(
  buyerId: number,
  text: string,
): Promise<{ error: string } | null> {
  await assertAdmin();
  if (!Number.isInteger(buyerId)) throw new Error("Invalid id");

  const body = text.trim();
  if (!body) return { error: "Message is empty" };

  const [phone] = await db
    .select({ number: phoneNumbers.number })
    .from(phoneNumbers)
    .where(eq(phoneNumbers.buyerId, buyerId))
    .limit(1);
  if (!phone) return { error: "This buyer has no linked number" };

  try {
    await sendMockMessage(phone.number, body); // out message, through the webhook
  } catch {
    return { error: "Sending failed" };
  }

  // Same as the dev route: the fake buyer replies after the response.
  after(async () => {
    try {
      await simulateBuyerReply(phone.number);
    } catch (e) {
      console.error("Fake buyer failed", e);
    }
  });

  return null;
}

export async function linkNumber(buyerId: number, phoneNumberId: number) {
  await assertAdmin();
  if (!Number.isInteger(buyerId) || !Number.isInteger(phoneNumberId)) {
    throw new Error("Invalid id");
  }

  try {
    // Only succeeds if the number is still unlinked.
    await db
      .update(phoneNumbers)
      .set({ buyerId })
      .where(and(eq(phoneNumbers.id, phoneNumberId), isNull(phoneNumbers.buyerId)));
  } catch (e) {
    // 23505 = buyer already has a number (unique buyer_id). Page re-render shows the truth.
    const err = e as { code?: string; cause?: { code?: string } };
    if ((err.cause?.code ?? err.code) !== "23505") throw e;
  }

  revalidatePath(path(buyerId));
}

export async function unlinkNumber(buyerId: number) {
  await assertAdmin();
  if (!Number.isInteger(buyerId)) throw new Error("Invalid id");

  await db
    .update(phoneNumbers)
    .set({ buyerId: null })
    .where(eq(phoneNumbers.buyerId, buyerId));

  revalidatePath(path(buyerId));
}
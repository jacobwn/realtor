"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { phoneNumbers } from "@/lib/schema";
import { assertAdmin } from "@/lib/require-admin";


function path(buyerId: number) {
  return `/admin/buyers/${buyerId}`;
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
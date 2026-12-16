"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { houses } from "@/lib/schema";
import { getAdminSession } from "@/lib/require-admin";
import { createUpdateSchema } from "drizzle-zod";

async function assertAdmin() {
  if (!(await getAdminSession())) throw new Error("Unauthorized");
}

export type FormState = { ok: boolean; error?: string } | null;

const editSchema = createUpdateSchema(houses, {
  realtorsComment: (s) => s.trim().max(5000),
  description: (s) => s.trim().max(10000),
}).pick({
  realtorsComment: true,
  description: true,
  descriptionAdded: true,
  imagesAdded: true,
});

export async function updateHouse(
  houseId: number,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await assertAdmin();
  if (!Number.isInteger(houseId)) return { ok: false, error: "Invalid house" };

  const parsed = editSchema.safeParse({
    realtorsComment: String(formData.get("realtorsComment") ?? ""),
    description: String(formData.get("description") ?? ""),
    descriptionAdded: formData.get("descriptionAdded") === "on",
    imagesAdded: formData.get("imagesAdded") === "on",
  });
  if (!parsed.success) return { ok: false, error: "Invalid input (text too long?)" };

  const d = parsed.data;

  // Explicit whitelist: address, finderId, etc. can never be changed from here.
  await db
    .update(houses)
    .set({
      realtorsComment: d.realtorsComment || null,
      description: d.description || null,
      descriptionAdded: d.descriptionAdded,
      imagesAdded: d.imagesAdded,
    })
    .where(eq(houses.id, houseId));

  revalidatePath(`/admin/houses/${houseId}`);
  return { ok: true };
}

export async function setContacted(houseId: number, contacted: boolean) {
  await assertAdmin();
  if (!Number.isInteger(houseId)) throw new Error("Invalid house");

  await db
    .update(houses)
    .set({ ownerContactedAt: contacted ? new Date() : null })
    .where(eq(houses.id, houseId));

  revalidatePath(`/admin/houses/${houseId}`);
}
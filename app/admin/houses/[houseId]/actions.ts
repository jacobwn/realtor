"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { houseImages, houses } from "@/lib/schema";
import { getAdminSession } from "@/lib/require-admin";
import { deleteObject } from "@/lib/s3";
import { createUpdateSchema } from "drizzle-zod";

async function assertAdmin() {
  if (!(await getAdminSession())) throw new Error("Unauthorized");
}

export type FormState = { ok: boolean; error?: string } | null;

const editSchema = createUpdateSchema(houses, {
  address: (s) => s.trim().min(1).max(500), //
  realtorsComment: (s) => s.trim().max(5000),
  description: (s) => s.trim().max(10000),
  commissionPercent: z.number().min(0).max(100).nullable(),
  price: z.number().int().min(0).nullable(),
}).pick({
  address: true,
  realtorsComment: true,
  description: true,
  descriptionAdded: true,
  imagesAdded: true,
  sold: true,
  postToFacebook: true,
  commissionPercent: true,
  price: true,
});

function optionalNumber(v: FormDataEntryValue | null) {
  const s = String(v ?? "").trim();
  return s === "" ? null : Number(s);
}

export async function updateHouse(
  houseId: number,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await assertAdmin();
  if (!Number.isInteger(houseId)) return { ok: false, error: "Invalid house" };

  const parsed = editSchema.safeParse({
    address: String(formData.get("address") ?? ""),
    realtorsComment: String(formData.get("realtorsComment") ?? ""),
    description: String(formData.get("description") ?? ""),
    descriptionAdded: formData.get("descriptionAdded") === "on",
    imagesAdded: formData.get("imagesAdded") === "on",
    sold: formData.get("sold") === "on",
    postToFacebook: formData.get("postToFacebook") === "on",
    commissionPercent: optionalNumber(formData.get("commissionPercent")),
    price: optionalNumber(formData.get("price")),
  });
  if (!parsed.success) return { ok: false, error: "Invalid input (address required, number or text out of range?)" };

  const d = parsed.data;

  // Explicit whitelist: address, finderId, etc. can never be changed from here.
  await db
    .update(houses)
    .set({
      address: d.address!,
      realtorsComment: d.realtorsComment || null,
      description: d.description || null,
      descriptionAdded: d.descriptionAdded,
      imagesAdded: d.imagesAdded,
      sold: d.sold,
      postToFacebook: d.postToFacebook,
      commissionPercent: d.commissionPercent ?? null,
      price: d.price ?? null,
    })
    .where(eq(houses.id, houseId));

  revalidatePath(`/admin/houses/${houseId}`);
  revalidatePath("/admin/houses");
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

export async function deleteHouse(houseId: number) {
  await assertAdmin();
  if (!Number.isInteger(houseId)) throw new Error("Invalid house");

  // Bucket objects first, then the house. The database cascade removes the image rows,
  // showings, buyer links and Facebook post rows. If an S3 delete fails, the house still
  // exists and the delete can be retried.
  const images = await db
    .select({ key: houseImages.key })
    .from(houseImages)
    .where(eq(houseImages.houseId, houseId));

  for (const img of images) await deleteObject(img.key);

  await db.delete(houses).where(eq(houses.id, houseId));

  revalidatePath("/admin/houses");
  redirect("/admin/houses");
}
// app/admin/houses/[houseId]/images/actions.ts
"use server";

import { randomUUID } from "node:crypto";
import { and, eq, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { houseImages, houses } from "@/lib/schema";
import { getAdminSession } from "@/lib/require-admin";
import { deleteObject, headObject, presignUpload } from "@/lib/s3";

const MAX_BYTES = 10 * 1024 * 1024;
const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

async function assertAdmin() {
  if (!(await getAdminSession())) throw new Error("Unauthorized");
}

function path(houseId: number) {
  return `/admin/houses/${houseId}/images`;
}

async function findImage(houseId: number, imageId: number) {
  const [img] = await db
    .select()
    .from(houseImages)
    .where(and(eq(houseImages.id, imageId), eq(houseImages.houseId, houseId)))
    .limit(1);
  return img;
}

/** Step 1: create a pending row and hand the browser a presigned upload URL. */
export async function requestUpload(houseId: number, contentType: string, size: number) {
  await assertAdmin();

  const ext = EXT[contentType];
  if (!ext) throw new Error("Unsupported file type");
  if (size > MAX_BYTES) throw new Error("File too large (10 MB max)");

  const [house] = await db.select({ id: houses.id }).from(houses).where(eq(houses.id, houseId)).limit(1);
  if (!house) throw new Error("House not found");

  const key = `houses/${houseId}/${randomUUID()}.${ext}`;
  const [row] = await db.insert(houseImages).values({ houseId, key }).returning({ id: houseImages.id });
  const url = await presignUpload(key, contentType);

  return { imageId: row.id, url };
}

/** Step 2: verify the object really landed in the bucket, then mark it ready. */
export async function confirmUpload(houseId: number, imageId: number) {
  await assertAdmin();

  const img = await findImage(houseId, imageId);
  if (!img || img.status !== "pending") throw new Error("Image not found");

  const head = await headObject(img.key);
  const valid =
    head &&
    head.ContentLength != null &&
    head.ContentLength <= MAX_BYTES &&
    head.ContentType?.startsWith("image/");

  if (!valid) {
    await deleteObject(img.key); // no-op if it never arrived
    await db.delete(houseImages).where(eq(houseImages.id, img.id));
    throw new Error("Upload missing or invalid");
  }

  const [{ maxPos }] = await db
    .select({ maxPos: max(houseImages.position) })
    .from(houseImages)
    .where(and(eq(houseImages.houseId, houseId), eq(houseImages.status, "ready")));

  await db
    .update(houseImages)
    .set({ status: "ready", position: (maxPos ?? -1) + 1 })
    .where(eq(houseImages.id, img.id));

  revalidatePath(path(houseId));
}

/** Removes the bucket object first, then the row, so a failure leaves something retryable. */
export async function deleteImage(houseId: number, imageId: number) {
  await assertAdmin();

  const img = await findImage(houseId, imageId); // also proves it belongs to this house
  if (!img) throw new Error("Image not found");

  await deleteObject(img.key);
  await db.delete(houseImages).where(eq(houseImages.id, img.id));

  revalidatePath(path(houseId));
}
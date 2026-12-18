"use server";

import { revalidatePath } from "next/cache";
import { createInsertSchema } from "drizzle-zod";
import { db } from "@/lib/db";
import { buyers } from "@/lib/schema";
import { assertAdmin } from "@/lib/require-admin";

export type CreateBuyerState = {
  ok: boolean;
  error?: string;
  values?: { name: string; comment: string }; // to refill the form on error
} | null;

const createSchema = createInsertSchema(buyers, {
  name: (s) => s.trim().min(1, "Name is required").max(200),
  comment: (s) =>
    s
      .trim()
      .max(2000)
      .transform((v) => (v === "" ? null : v))
      .nullish(),
}).pick({ name: true, comment: true });

export async function createBuyer(
  _prev: CreateBuyerState,
  formData: FormData,
): Promise<CreateBuyerState> {
  await assertAdmin();

  const values = {
    name: String(formData.get("name") ?? ""),
    comment: String(formData.get("comment") ?? ""),
  };

  const parsed = createSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message, values };
  }

  await db.insert(buyers).values(parsed.data);

  revalidatePath("/admin/buyers");
  return { ok: true };
}
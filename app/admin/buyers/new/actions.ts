"use server";

import { revalidatePath } from "next/cache";
import { createInsertSchema } from "drizzle-zod";
import { db } from "@/lib/db";
import { buyers } from "@/lib/schema";
import { assertAdmin } from "@/lib/require-admin";

export type CreateBuyerState = {
  ok: boolean;
  error?: string;
  values?: { name: string; email: string }; // to refill the form on error
} | null;

const createSchema = createInsertSchema(buyers, {
  name: (s) => s.trim().min(1, "Name is required").max(200),
  email: (s) => s.trim().toLowerCase().email("Invalid email").max(320),
}).pick({ name: true, email: true });

export async function createBuyer(
  _prev: CreateBuyerState,
  formData: FormData,
): Promise<CreateBuyerState> {
  await assertAdmin();

  const values = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
  };

  const parsed = createSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message, values };
  }

  try {
    await db.insert(buyers).values(parsed.data);
  } catch (e) {
    // Postgres unique violation (code location depends on the driver/drizzle version)
    const err = e as { code?: string; cause?: { code?: string } };
    if ((err.cause?.code ?? err.code) === "23505") {
      return { ok: false, error: "A buyer with that email already exists", values };
    }
    throw e;
  }

  revalidatePath("/admin/buyers");
  return { ok: true };
}
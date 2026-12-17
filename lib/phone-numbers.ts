// lib/phone-numbers.ts
import { db } from "@/lib/db";
import { phoneNumbers } from "@/lib/schema";

/** "31 6 1234 5678" / "+31612345678" -> "+31612345678" */
export function normalizeNumber(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) throw new Error("Invalid phone number");
  return `+${digits}`;
}

/** Inserts the number if we haven't seen it. Safe against duplicate webhook deliveries. */
export async function recordIncomingNumber(raw: string) {
  const number = normalizeNumber(raw);

  const [row] = await db
    .insert(phoneNumbers)
    .values({ number })
    .onConflictDoNothing()
    .returning({ id: phoneNumbers.id });

  return { number, isNew: !!row }; // row is undefined if it already existed
}
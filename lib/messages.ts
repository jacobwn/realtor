import { and, asc, eq, gt } from "drizzle-orm";
import { db } from "@/lib/db";
import { messages, phoneNumbers } from "@/lib/schema";
import { recordIncomingNumber } from "@/lib/phone-numbers";

export type ChatMessage = {
  id: number;
  direction: "in" | "out";
  body: string;
  createdAt: string; // ISO string, so it looks the same from the page and the API
};

export async function recordMessage(input: {
  number: string; // the buyer's number, for both directions
  direction: "in" | "out";
  body: string;
  waMessageId?: string;
}) {
  const { number } = await recordIncomingNumber(input.number);

  const [phone] = await db
    .select({ id: phoneNumbers.id })
    .from(phoneNumbers)
    .where(eq(phoneNumbers.number, number))
    .limit(1);

  const [row] = await db
    .insert(messages)
    .values({
      phoneNumberId: phone.id,
      direction: input.direction,
      body: input.body,
      waMessageId: input.waMessageId ?? null,
    })
    .onConflictDoNothing()
    .returning({ id: messages.id });

  return row?.id; // undefined if this was a duplicate delivery
}

/** Messages for the number linked to this buyer, newer than afterId. */
export async function getMessagesForBuyer(
  buyerId: number,
  afterId = 0,
): Promise<ChatMessage[]> {
  const rows = await db
    .select({
      id: messages.id,
      direction: messages.direction,
      body: messages.body,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .innerJoin(phoneNumbers, eq(messages.phoneNumberId, phoneNumbers.id))
    .where(and(eq(phoneNumbers.buyerId, buyerId), gt(messages.id, afterId)))
    .orderBy(asc(messages.id));

  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}
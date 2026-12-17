import { randomUUID } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { messages, phoneNumbers } from "@/lib/schema";
import { normalizeNumber } from "@/lib/phone-numbers";

const WEBHOOK_URL = `${process.env.BETTER_AUTH_URL}/api/webhooks/whatsapp`;

async function postToWebhook(payload: {
  number: string;
  direction: "in" | "out";
  text: string;
}) {
  const res = await fetch(WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, waMessageId: `mock-${randomUUID()}` }),
  });
  if (!res.ok) throw new Error(`Webhook returned ${res.status}`);
}

/** The realtor "sends" a message: WhatsApp reports it to the webhook as an out message. */
export async function sendMockMessage(number: string, text: string) {
  await postToWebhook({ number, direction: "out", text });
}

/** The fake buyer: reads the conversation, asks OpenAI, reports the reply as an in message. */
export async function simulateBuyerReply(number: string) {
  const normalized = normalizeNumber(number);

  const rows = await db
    .select({ direction: messages.direction, body: messages.body })
    .from(messages)
    .innerJoin(phoneNumbers, eq(messages.phoneNumberId, phoneNumbers.id))
    .where(eq(phoneNumbers.number, normalized))
    .orderBy(desc(messages.id))
    .limit(20);

  // The model plays the buyer: our out messages are "user", the buyer's in messages are "assistant".
  const history = rows.reverse().map((m) => ({
    role: m.direction === "out" ? "user" : "assistant",
    content: m.body,
  }));

    const res = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GEMINI_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.GEMINI_MODEL,
        messages: [
          {
            role: "system",
            content:
              "You are a potential house buyer chatting on WhatsApp with a realtor. " +
              "Reply in one or two short, casual sentences.",
          },
          ...history,
        ],
      }),
    },
  );
  if (!res.ok) throw new Error(`Gemini returned ${res.status}: ${await res.text()}`);

  const data = await res.json();
  const reply: string | undefined = data.choices?.[0]?.message?.content?.trim();
  if (!reply) return;

  await postToWebhook({ number: normalized, direction: "in", text: reply });
}
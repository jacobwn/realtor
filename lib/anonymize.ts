import { and, desc, eq, lt } from "drizzle-orm";
import { db } from "@/lib/db";
import { messages } from "@/lib/schema";

/** Writes a one-sentence anonymous summary of a message onto its row. */
export async function summarizeMessage(messageId: number) {
  const [msg] = await db
    .select({
      id: messages.id,
      phoneNumberId: messages.phoneNumberId,
      direction: messages.direction,
      body: messages.body,
    })
    .from(messages)
    .where(eq(messages.id, messageId))
    .limit(1);
  if (!msg) return;

  // A few earlier messages, as context only
  const earlier = await db
    .select({ direction: messages.direction, body: messages.body })
    .from(messages)
    .where(and(eq(messages.phoneNumberId, msg.phoneNumberId), lt(messages.id, msg.id)))
    .orderBy(desc(messages.id))
    .limit(1);
  earlier.reverse();

  const label = (d: "in" | "out") => (d === "in" ? "Buyer" : "Realtor");
  const context = earlier.map((m) => `${label(m.direction)}: ${m.body}`).join("\n");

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
              "You write anonymous one-sentence summaries of WhatsApp messages between a " +
              "realtor and a potential house buyer. Summarize only the message under " +
              "'Message to summarize'; the earlier messages are context only. Never include " +
              "names, phone numbers, email addresses, street addresses, or any other detail " +
              "that identifies a person. Refer to the people as 'the buyer' and 'the realtor'. " +
              "Output only the sentence.",
          },
          {
            role: "user",
            content:
              `Earlier messages:\n${context || "(none)"}\n\n` +
              `Message to summarize:\n${label(msg.direction)}: ${msg.body}`,
          },
        ],
      }),
    },
  );
  if (!res.ok) throw new Error(`Gemini returned ${res.status}`);

  const data = await res.json();
  const summary: string | undefined = data.choices?.[0]?.message?.content?.trim();
  if (!summary) throw new Error("Empty summary");

  await db
    .update(messages)
    .set({ anonymousSummary: summary })
    .where(eq(messages.id, messageId));
}
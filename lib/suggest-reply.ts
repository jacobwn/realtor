import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { messages, phoneNumbers } from "@/lib/schema";

/** Returns a suggested next message from the realtor. Saves nothing. */
export async function generateSuggestion(number: string): Promise<string> {
  const rows = await db
    .select({ direction: messages.direction, body: messages.body })
    .from(messages)
    .innerJoin(phoneNumbers, eq(messages.phoneNumberId, phoneNumbers.id))
    .where(eq(phoneNumbers.number, number))
    .orderBy(desc(messages.id))
    .limit(20);

  // Here the model plays the realtor: our out messages are "assistant", the buyer's in messages are "user".
  const history = rows.reverse().map((m) => ({
    role: m.direction === "out" ? "assistant" : "user",
    content: m.body,
  }));

  // The API needs at least one message, even when the conversation hasn't started.
  if (history.length === 0) {
    history.push({ role: "user", content: "The conversation has not started yet." });
  }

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
              "You are helping a realtor reply to a potential house buyer on WhatsApp. " +
              "Write the next message the realtor should send: friendly, professional, " +
              "one to three short sentences. If the conversation hasn't started, write a " +
              "friendly opening message. Output only the message text, with no quotes or explanation.",
          },
          ...history,
        ],
      }),
    },
  );
  if (!res.ok) throw new Error(`Gemini returned ${res.status}`);

  const data = await res.json();
  const text: string | undefined = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("Empty suggestion");
  return text;
}
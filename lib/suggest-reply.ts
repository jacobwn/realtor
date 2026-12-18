import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { buyerHouses, buyers, houses, messages, phoneNumbers } from "@/lib/schema";

/** Buyer name + the houses they're interested in, or null if the number isn't linked to a buyer. */
async function loadBuyerContext(number: string) {
  const rows = await db
    .select({
      address: houses.address,
      description: houses.description,
      price: houses.price,
      sold: houses.sold,
    })
    .from(phoneNumbers)
    .innerJoin(buyers, eq(phoneNumbers.buyerId, buyers.id))
    .leftJoin(buyerHouses, eq(buyerHouses.buyerId, buyers.id))
    .leftJoin(houses, eq(houses.id, buyerHouses.houseId))
    .where(eq(phoneNumbers.number, number))
    .orderBy(desc(buyerHouses.createdAt)) // most recently added first
    .limit(10); // keep the prompt bounded

  if (rows.length === 0) return null;

  return {
    // A buyer with no houses still returns one row, with null house columns.
    houses: rows.flatMap((r) =>
      r.address
        ? [
            {
              address: r.address,
              description: r.description,
              price: r.price,
              sold: r.sold ?? false,
            },
          ]
        : [],
    ),
  };
}

type BuyerContext = Awaited<ReturnType<typeof loadBuyerContext>>;

function formatContext(ctx: BuyerContext): string {
  if (!ctx) return "";

  const lines: string[] = [];

  if (ctx.houses.length > 0) {
    lines.push("Houses this buyer is interested in:");
    ctx.houses.forEach((h, i) => {
      const status = h.sold ? "SOLD" : "available";
      const price = h.price != null ? h.price.toLocaleString("en-US") : "price not set";
      const detail = h.description
        ? `: ${h.description.slice(0, 600)}`
        : " (no description yet)";
      lines.push(`${i + 1}. ${h.address} [${status}, ${price}]${detail}`);
    });
  } else {
    lines.push("No houses have been linked to this buyer yet.");
  }

  return lines.join("\n");
}

/** Returns a suggested next message from the realtor. Saves nothing. */
export async function generateSuggestion(number: string): Promise<string> {
  const [rows, ctx] = await Promise.all([
    db
      .select({ direction: messages.direction, body: messages.body })
      .from(messages)
      .innerJoin(phoneNumbers, eq(messages.phoneNumberId, phoneNumbers.id))
      .where(eq(phoneNumbers.number, number))
      .orderBy(desc(messages.id))
      .limit(20),
    loadBuyerContext(number),
  ]);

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
              "friendly opening message. Output only the message text, with no quotes or explanation.\n\n" +
              "Use the context below when it helps, for example to refer to a specific house. " +
              "Only state facts that appear in this context. " +
              "If the buyer asks something it doesn't cover (size, viewing times), " +
              "don't guess. Say the realtor will check and get back to them. " +
              "If a house is marked SOLD, don't offer viewings or negotiation for it. " +
              "Tell the buyer it's no longer available and, if other houses are listed, " +
              "suggest one of those instead. " +
              "If a price says 'price not set', don't guess it, say the realtor will check.\n\n" +
              formatContext(ctx),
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
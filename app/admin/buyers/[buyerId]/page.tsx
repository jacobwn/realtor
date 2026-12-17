import { asc, eq, isNull } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { buyers, phoneNumbers } from "@/lib/schema";
import { requireAdmin } from "@/lib/require-admin";
import { linkNumber, unlinkNumber } from "./actions";
import { getMessagesForBuyer } from "@/lib/messages";
import { MessageList } from "./message-list";

export const instant = false;

export default async function BuyerPage({
  params,
}: {
  params: Promise<{ buyerId: string }>;
}) {
  await requireAdmin();

  const { buyerId: raw } = await params;
  const buyerId = Number(raw);
  if (!Number.isInteger(buyerId)) notFound();

  const [buyer] = await db
    .select({ name: buyers.name })
    .from(buyers)
    .where(eq(buyers.id, buyerId))
    .limit(1);
  if (!buyer) notFound();

  const [linked] = await db
    .select({ id: phoneNumbers.id, number: phoneNumbers.number })
    .from(phoneNumbers)
    .where(eq(phoneNumbers.buyerId, buyerId))
    .limit(1);

  const unlinked = linked
    ? []
    : await db
        .select({ id: phoneNumbers.id, number: phoneNumbers.number })
        .from(phoneNumbers)
        .where(isNull(phoneNumbers.buyerId))
        .orderBy(asc(phoneNumbers.createdAt));

  const initialMessages = linked ? await getMessagesForBuyer(buyerId) : [];

  return (
    <div className="mx-auto mt-24 flex max-w-xs flex-col gap-3">
      <h1 className="text-lg font-semibold">{buyer.name}</h1>

      <h2 className="font-semibold">Phone number</h2>

      {linked ? (
        <div className="flex items-center justify-between">
          <span>{linked.number}</span>
          <form action={unlinkNumber.bind(null, buyerId)}>
            <button className="border px-2 py-1">Unlink</button>
          </form>
        </div>
      ) : unlinked.length === 0 ? (
        <p className="text-sm">No unlinked numbers.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {unlinked.map((n) => (
            <li key={n.id} className="flex items-center justify-between">
              <span>{n.number}</span>
              <form action={linkNumber.bind(null, buyerId, n.id)}>
                <button className="bg-black px-2 py-1 text-white">Link</button>
              </form>
            </li>
          ))}
        </ul>
      )}
      {linked && (
        <>
          <h2>Messages</h2>
          <MessageList buyerId={buyerId} initialMessages={initialMessages} />
        </>
      )}
    </div>
  );
}
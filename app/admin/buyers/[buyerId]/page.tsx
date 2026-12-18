import { asc, eq, isNull, and } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { buyers, phoneNumbers, buyerHouses, houses, showings } from "@/lib/schema";
import { requireAdmin } from "@/lib/require-admin";
import {
  linkNumber,
  unlinkNumber,
  addInterest,
  removeInterest,
  addShowing,
  updateShowingComment,
  deleteShowing,
} from "./actions";
import { getMessagesForBuyer } from "@/lib/messages";
import { MessageList } from "./message-list";
import { BuyerCommentForm } from "./buyer-comment-form";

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
    .select({ name: buyers.name, comment: buyers.comment })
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

  const houseRows = await db
    .select({
      id: houses.id,
      address: houses.address,
      interestedId: buyerHouses.houseId, // null when not interested
    })
    .from(houses)
    .leftJoin(
      buyerHouses,
      and(eq(buyerHouses.houseId, houses.id), eq(buyerHouses.buyerId, buyerId)),
    )
    .orderBy(asc(houses.address));

  const interested = houseRows.filter((h) => h.interestedId !== null);
  const available = houseRows.filter((h) => h.interestedId === null);

  const buyerShowings = await db
    .select({
      id: showings.id,
      address: houses.address,
      scheduledAt: showings.scheduledAt,
      comment: showings.comment,
    })
    .from(showings)
    .innerJoin(houses, eq(houses.id, showings.houseId))
    .where(eq(showings.buyerId, buyerId))
    .orderBy(asc(showings.scheduledAt));

  return (
    <div className="mx-auto mt-24 flex max-w-xs flex-col gap-3">
      <h1 className="text-lg font-semibold">{buyer.name}</h1>
      <BuyerCommentForm buyerId={buyerId} initialComment={buyer.comment ?? ""} />

      <h2 className="font-semibold">Phone number</h2>

      <h2 className="font-semibold">Interested in</h2>
      {interested.length === 0 ? (
        <p className="text-sm">No houses selected.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {interested.map((h) => (
            <li key={h.id}>
              <div className="flex items-center justify-between gap-2">
                <span>{h.address}</span>
                <form action={removeInterest.bind(null, buyerId, h.id)}>
                  <button className="border px-2 py-1">Remove</button>
                </form>
              </div>
              <details>
                <summary>Schedule showing</summary>
                <form action={addShowing.bind(null, buyerId, h.id)}>
                  <input type="datetime-local" name="scheduledAt" required />
                  <textarea
                    name="comment"
                    placeholder="Comment (optional)"
                    rows={2}
                  />
                  <button>Add showing</button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      )}

      <h2 className="font-semibold">Other houses</h2>
      {available.length === 0 ? (
        <p className="text-sm">No more houses.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {available.map((h) => (
            <li key={h.id} className="flex items-center justify-between gap-2">
              <span>{h.address}</span>
              <form action={addInterest.bind(null, buyerId, h.id)}>
                <button className="bg-black px-2 py-1 text-white">Select</button>
              </form>
            </li>
          ))}
        </ul>
      )}

      <h2 className="font-semibold">Showings</h2>
      {buyerShowings.length === 0 ? (
        <p>No showings yet.</p>
      ) : (
        <ShowingList items={buyerShowings} buyerId={buyerId} />
      )}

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

type ShowingRow = {
  id: number;
  address: string;
  scheduledAt: Date;
  comment: string | null;
};

function ShowingList({
  items,
  buyerId,
}: {
  items: ShowingRow[];
  buyerId: number;
}) {
  return (
    <ul>
      {items.map((s) => (
        <li key={s.id}>
          <div>{s.address}</div>
          <small>{s.scheduledAt.toLocaleString("en-GB")}</small>
          <form action={updateShowingComment.bind(null, buyerId, s.id)}>
            <textarea
              name="comment"
              defaultValue={s.comment ?? ""}
              placeholder="Comment / feedback"
              rows={2}
            />
            <button>Save</button>
          </form>
          <form action={deleteShowing.bind(null, buyerId, s.id)}>
            <button>Delete</button>
          </form>
        </li>
      ))}
    </ul>
  );
}
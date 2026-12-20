// app/houses/page.tsx
import { createHmac } from "node:crypto";
import { asc, eq, inArray, and, isNotNull } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  houses,
  houseImages,
  user,
  buyerHouses,
  phoneNumbers,
  messages,
  showings,
} from "@/lib/schema";
import { presignView } from "@/lib/s3";
import { Collapsible } from "@/components/collapsible";

export const instant = false;

type HouseRow = {
  id: number;
  address: string;
  finderId: string | null;
  price: number | null;
  commissionPercent: number | null;
  description: string | null;
  descriptionAdded: boolean;
  imagesAdded: boolean;
  sold: boolean;
};

type Images = Map<number, string[]>; // houseId -> signed image URLs

type Summary = {
  id: number;
  direction: "in" | "out";
  text: string;
  at: Date;
};

type Interest = {
  buyerId: number;
  label: string; // "Buyer g4f2g"
  maskedPhone: string | null; // "+*********67"
  summaries: Summary[];
};

type Interests = Map<number, Interest[]>; // houseId -> interested buyers

type Showing = {
  id: number;
  buyerLabel: string; // anonymised, same label as in "Interested buyers"
  scheduledAt: Date;
  comment: string | null;
};

type Showings = Map<number, Showing[]>; // houseId -> showings

const peso = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const pesos = (n: number) => `${peso.format(n)} pesos`;
const num = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const when = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

/**
 * buyers.id is a serial integer, so "first 5 chars of the id" would just be
 * "1", "2", ... (guessable and enumerable). Use a keyed hash instead: stable
 * per buyer, but can't be reversed or guessed without the secret.
 * Set ANON_SALT in your env (falls back to BETTER_AUTH_SECRET).
 */
function anonLabel(buyerId: number) {
  const secret = process.env.ANON_SALT ?? process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("Set ANON_SALT to anonymise buyers");
  const code = createHmac("sha256", secret)
    .update(`buyer:${buyerId}`)
    .digest("hex")
    .slice(0, 5);
  return `Buyer ${code}`;
}

// "+15551234567" -> "+*********67". Only the last two digits survive.
function maskPhone(n: string) {
  const digits = n.replace(/\D/g, "");
  if (digits.length <= 2) return "*".repeat(digits.length);
  const hidden = "*".repeat(digits.length - 2) + digits.slice(-2);
  return n.trim().startsWith("+") ? `+${hidden}` : hidden;
}

function calc(h: HouseRow, share: number | null) {
  if (h.price == null || h.commissionPercent == null) return null;
  const commission = (h.price * h.commissionPercent) / 100;
  if (share == null) return { commission, cut: null };
  return { commission, cut: (commission * share) / 100 };
}

function BuyerInterest({ buyer }: { buyer: Interest }) {
  return (
    <li>
      <Collapsible title={buyer.label}>
        <div>Phone: {buyer.maskedPhone ?? "no number on file"}</div>

        {buyer.summaries.length > 0 && (
          <Collapsible title={`WhatsApp summaries (${buyer.summaries.length})`}>
            <ul
  className="flex flex-col gap-1 p-1.5"
  style={{ maxHeight: 320, overflowY: "auto" }}
>
  {buyer.summaries.map((s) => (
    <li
      key={s.id}
      className={`max-w-[80%] rounded-lg border border-black px-2 py-1 text-sm ${
        s.direction === "in" ? "self-start" : "self-end"
      }`}
    >
      <div>{s.text}</div>
      <small className="block text-right text-[11px] text-gray-500">
        {when.format(s.at)} UTC
      </small>
    </li>
  ))}
</ul>
          </Collapsible>
        )}
      </Collapsible>
    </li>
  );
}

function HouseList({
  houses,
  images,
  interests,
  showings,
  share, // the percent of the commission the viewer keeps on these houses
}: {
  houses: HouseRow[];
  images: Images;
  interests: Interests;
  showings: Showings;
  share: number | null;
}) {
  if (houses.length === 0) return <p>No houses yet.</p>;

  return (
    <ul>
      {houses.map((h) => {
        const c = calc(h, share);
        const imgs = images.get(h.id) ?? [];
        const buyers = interests.get(h.id) ?? [];
        const houseShowings = showings.get(h.id) ?? [];
        return (
          <li key={h.id}>
            <div className="text-2xl text-neutral-500">{h.address}</div>
            {h.sold && (
              <div className="text-sm font-medium text-neutral-700">Sold</div>
            )}
            {(h.price != null || h.commissionPercent != null) && (
              <Collapsible title="Details">
                <div>Sales price: {h.price != null ? pesos(h.price) : "—"}</div>
                <div>
                  Commission:{" "}
                  {c
                    ? `${pesos(c.commission)} (${num.format(h.commissionPercent!)}%)`
                    : "—"}
                </div>
                <div>
                  {h.sold ? "Your cut" : "Your cut if sold"}:{" "}
                  {share == null
                    ? "share not set"
                    : c?.cut != null
                      ? `${pesos(c.cut)} (${num.format(share)}% of the commission)`
                      : "—"}
                </div>
              </Collapsible>
            )}

            {h.descriptionAdded && (
              <Collapsible title="Description done">
                <p>{h.description}</p>
              </Collapsible>
            )}

            {h.imagesAdded && (
              <Collapsible title="Images done">
                <ul>
                  {imgs.map((url, i) => (
                    <li key={i}>
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        Image {i + 1}
                      </a>
                    </li>
                  ))}
                </ul>
              </Collapsible>
            )}

            {buyers.length > 0 && (
              <Collapsible title={`Interested buyers (${buyers.length})`}>
                <ul>
                  {buyers.map((b) => (
                    <BuyerInterest key={b.buyerId} buyer={b} />
                  ))}
                </ul>
              </Collapsible>
            )}

            {houseShowings.length > 0 && (
              <Collapsible title={`Showings (${houseShowings.length})`}>
                <ul>
                  {houseShowings.map((s) => (
                    <li key={s.id}>
                      <div>
                        {when.format(s.scheduledAt)} UTC · {s.buyerLabel}
                      </div>
                      {s.comment && (
                        <div className="text-sm text-gray-500">{s.comment}</div>
                      )}
                    </li>
                  ))}
                </ul>
              </Collapsible>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default async function MyHousesPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  // Read from the DB so the shares are never stale from a cached session
  const [me] = await db
    .select({
      id: user.id,
      commissionShare: user.commissionShare,
      recruitCommissionShare: user.recruitCommissionShare,
    })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1);
  if (!me) redirect("/login");

  const invitees = await db
    .select({ id: user.id, name: user.name })
    .from(user)
    .where(eq(user.invitedBy, me.id))
    .orderBy(asc(user.name));

  const finderIds = [me.id, ...invitees.map((u) => u.id)];

  // Deliberately NOT selecting contactDetails / realtorsComment / findersComment
  const rows: HouseRow[] = await db
    .select({
      id: houses.id,
      address: houses.address,
      finderId: houses.finderId,
      price: houses.price,
      commissionPercent: houses.commissionPercent,
      description: houses.description,
      descriptionAdded: houses.descriptionAdded,
      imagesAdded: houses.imagesAdded,
      sold: houses.sold,
    })
    .from(houses)
    .where(inArray(houses.finderId, finderIds))
    .orderBy(asc(houses.address));

  // Ready images only, for houses flagged as done
  const imageHouseIds = rows.filter((h) => h.imagesAdded).map((h) => h.id);
  const imageRows = imageHouseIds.length
    ? await db
        .select({ houseId: houseImages.houseId, key: houseImages.key })
        .from(houseImages)
        .where(
          and(
            inArray(houseImages.houseId, imageHouseIds),
            eq(houseImages.status, "ready"),
          ),
        )
        .orderBy(asc(houseImages.position))
    : [];

  // Sign every URL in parallel, then group by house (order is preserved)
  const signed = await Promise.all(
    imageRows.map(async (r) => ({
      houseId: r.houseId,
      url: await presignView(r.key),
    })),
  );

  const images: Images = new Map();
  for (const r of signed) {
    const list = images.get(r.houseId) ?? [];
    list.push(r.url);
    images.set(r.houseId, list);
  }

  // ---- Interested buyers (anonymised) ------------------------------------
  const houseIds = rows.map((h) => h.id);

  // One row per (house, buyer), with the buyer's phone number if they have one.
  // Only the columns we need: no buyer name or email ever leaves the DB.
  const interestRows = houseIds.length
    ? await db
        .select({
          houseId: buyerHouses.houseId,
          buyerId: buyerHouses.buyerId,
          phoneId: phoneNumbers.id,
          number: phoneNumbers.number,
        })
        .from(buyerHouses)
        .leftJoin(phoneNumbers, eq(phoneNumbers.buyerId, buyerHouses.buyerId))
        .where(inArray(buyerHouses.houseId, houseIds))
        .orderBy(asc(buyerHouses.createdAt))
    : [];

  // Anonymous summaries only. We never select messages.body.
  const phoneIds = [
    ...new Set(
      interestRows.map((r) => r.phoneId).filter((id): id is number => id != null),
    ),
  ];
  const summaryRows = phoneIds.length
    ? await db
        .select({
          id: messages.id,
          phoneNumberId: messages.phoneNumberId,
          direction: messages.direction,
          text: messages.anonymousSummary,
          at: messages.createdAt,
        })
        .from(messages)
        .where(
          and(
            inArray(messages.phoneNumberId, phoneIds),
            isNotNull(messages.anonymousSummary),
          ),
        )
        .orderBy(asc(messages.createdAt), asc(messages.id))
    : [];

  const summariesByPhone = new Map<number, Summary[]>();
  for (const m of summaryRows) {
    if (m.text == null) continue;
    const list = summariesByPhone.get(m.phoneNumberId) ?? [];
    list.push({ id: m.id, direction: m.direction, text: m.text, at: m.at });
    summariesByPhone.set(m.phoneNumberId, list);
  }

  const interests: Interests = new Map();
  for (const r of interestRows) {
    const list = interests.get(r.houseId) ?? [];
    list.push({
      buyerId: r.buyerId,
      label: anonLabel(r.buyerId),
      maskedPhone: r.number ? maskPhone(r.number) : null,
      summaries: r.phoneId ? (summariesByPhone.get(r.phoneId) ?? []) : [],
    });
    interests.set(r.houseId, list);
  }
  // ------------------------------------------------------------------------

  // ---- Showings (buyers anonymised the same way) --------------------------
  const showingRows = houseIds.length
    ? await db
        .select({
          id: showings.id,
          houseId: showings.houseId,
          buyerId: showings.buyerId,
          scheduledAt: showings.scheduledAt,
          comment: showings.comment,
        })
        .from(showings)
        .where(inArray(showings.houseId, houseIds))
        .orderBy(asc(showings.scheduledAt), asc(showings.id))
    : [];

  const showingsByHouse: Showings = new Map();
  for (const r of showingRows) {
    const list = showingsByHouse.get(r.houseId) ?? [];
    list.push({
      id: r.id,
      buyerLabel: anonLabel(r.buyerId),
      scheduledAt: r.scheduledAt,
      comment: r.comment,
    });
    showingsByHouse.set(r.houseId, list);
  }
  // ------------------------------------------------------------------------

  const byFinder = new Map<string, HouseRow[]>();
  for (const h of rows) {
    if (!h.finderId) continue;
    const list = byFinder.get(h.finderId) ?? [];
    list.push(h);
    byFinder.set(h.finderId, list);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <HouseList
        houses={byFinder.get(me.id) ?? []}
        images={images}
        interests={interests}
        showings={showingsByHouse}
        share={me.commissionShare}
      />

      {invitees.map((invitee) => (
        <section key={invitee.id} className="mt-10">
          <h2 className="mb-3 text-lg font-semibold text-neutral-800">
            {invitee.name}
          </h2>
          {/* On recruits' houses I get my (lower) recruit share */}
          <HouseList
            houses={byFinder.get(invitee.id) ?? []}
            images={images}
            interests={interests}
            showings={showingsByHouse}
            share={me.recruitCommissionShare}
          />
        </section>
      ))}
    </div>
  );
}
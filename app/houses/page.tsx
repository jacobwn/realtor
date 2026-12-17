// app/houses/page.tsx
import { asc, eq, inArray } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { houses, user } from "@/lib/schema";

export const instant = false;

type HouseRow = {
  id: number;
  address: string;
  descriptionAdded: boolean;
  imagesAdded: boolean;
};

function HouseList({ houses }: { houses: HouseRow[] }) {
  if (houses.length === 0) return <p>No houses yet.</p>;

  return (
    <ul>
      {houses.map((h) => (
        <li key={h.id}>
          {h.address} — description added: {String(h.descriptionAdded)}, images
          added: {String(h.imagesAdded)}
        </li>
      ))}
    </ul>
  );
}

export default async function MyHousesPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const me = session.user;

  // Everyone this user invited
  const invitees = await db
    .select({ id: user.id, name: user.name })
    .from(user)
    .where(eq(user.invitedBy, me.id))
    .orderBy(asc(user.name));

  // One query for the houses of me + all invitees
  const finderIds = [me.id, ...invitees.map((u) => u.id)];

  const rows = await db
    .select({
      id: houses.id,
      address: houses.address,
      finderId: houses.finderId,
      descriptionAdded: houses.descriptionAdded,
      imagesAdded: houses.imagesAdded,
    })
    .from(houses)
    .where(inArray(houses.finderId, finderIds))
    .orderBy(asc(houses.address));

  // Group by finder
  const byFinder = new Map<string, HouseRow[]>();
  for (const h of rows) {
    if (!h.finderId) continue;
    const list = byFinder.get(h.finderId) ?? [];
    list.push(h);
    byFinder.set(h.finderId, list);
  }

  return (
    <div>
      <h1>My houses</h1>
      <HouseList houses={byFinder.get(me.id) ?? []} />

      {invitees.map((invitee) => (
        <section key={invitee.id}>
          <h2>{invitee.name}</h2>
          <HouseList houses={byFinder.get(invitee.id) ?? []} />
        </section>
      ))}
    </div>
  );
}
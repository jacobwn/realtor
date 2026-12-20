import { Suspense } from "react";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db"; // adjust to wherever your drizzle instance lives
import { houses, houseImages } from "@/lib/schema"; // adjust to your schema path
import { presignView } from "@/lib/s3";

export default function HousesPage() {
  return (
    <main className="mx-auto max-w-5xl p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <HouseList />
      </Suspense>
    </main>
  );
}

async function HouseList() {
  const allHouses = await db
    .select({ id: houses.id, address: houses.address })
    .from(houses)
    .orderBy(houses.id);

  // First ready image per house (lowest position)
  const firstImages = await db
    .selectDistinctOn([houseImages.houseId], {
      houseId: houseImages.houseId,
      key: houseImages.key,
    })
    .from(houseImages)
    .where(eq(houseImages.status, "ready"))
    .orderBy(houseImages.houseId, houseImages.position);

  const keyByHouse = new Map(firstImages.map((i) => [i.houseId, i.key]));

  const items = await Promise.all(
    allHouses.map(async (h) => {
      const key = keyByHouse.get(h.id);
      return { ...h, imageUrl: key ? await presignView(key) : null };
    }),
  );

  if (items.length === 0) return <p>No houses yet.</p>;

  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((h) => (
        <li key={h.id}>
          <Link href={`/guest-houses/${h.id}`} className="block">
            {h.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={h.imageUrl}
                alt={h.address}
                className="aspect-[4/3] w-full rounded object-cover"
              />
            ) : (
              <div className="aspect-[4/3] w-full rounded bg-gray-200" />
            )}
            <p className="mt-2">{h.address}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
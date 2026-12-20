import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db"; // adjust to wherever your drizzle instance lives
import { houses, houseImages } from "@/lib/schema"; // adjust to your schema path
import { presignView } from "@/lib/s3";

export default function HousePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <Link href="/guest-houses" className="underline">
        ← All houses
      </Link>
      <Suspense fallback={<p className="mt-4">Loading…</p>}>
        <HouseDetails params={params} />
      </Suspense>
    </main>
  );
}

async function HouseDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const houseId = Number(id);
  if (!Number.isInteger(houseId)) notFound();

  // Only public fields: no contact details, commission or internal comments
  const [house] = await db
    .select({ address: houses.address, description: houses.description })
    .from(houses)
    .where(eq(houses.id, houseId));
  if (!house) notFound();

  const images = await db
    .select({ id: houseImages.id, key: houseImages.key })
    .from(houseImages)
    .where(and(eq(houseImages.houseId, houseId), eq(houseImages.status, "ready")))
    .orderBy(houseImages.position);

  const urls = await Promise.all(
    images.map(async (i) => ({ id: i.id, url: await presignView(i.key) })),
  );

  return (
    <>
      <h1 className="mt-4 mb-4 text-2xl font-semibold">{house.address}</h1>

      {house.description && (
        <p className="mb-6 whitespace-pre-line">{house.description}</p>
      )}

      <div className="space-y-4">
        {urls.map((img) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={img.id}
            src={img.url}
            alt={house.address}
            className="w-full rounded"
          />
        ))}
      </div>
    </>
  );
}
import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { houseImages, houses, user } from "@/lib/schema";
import { getAdminSession } from "@/lib/require-admin";
import { presignView } from "@/lib/s3";
import { setContacted } from "./actions";
import { EditForm } from "./edit-form";
import { UploadForm } from "./upload-form";
import { DeleteButton } from "./delete-button";
import { DeleteHouseButton } from "./delete-house-button";

export const instant = false;

export default async function HousePage({
  params,
}: {
  params: Promise<{ houseId: string }>;
}) {
  if (!(await getAdminSession())) notFound();

  const { houseId: raw } = await params;
  const houseId = Number(raw);
  if (!Number.isInteger(houseId)) notFound();

  const [row] = await db
    .select({ house: houses, finderName: user.name })
    .from(houses)
    .leftJoin(user, eq(houses.finderId, user.id))
    .where(eq(houses.id, houseId))
    .limit(1);
  if (!row) notFound();

  const { house, finderName } = row;

  const images = await db
    .select()
    .from(houseImages)
    .where(and(eq(houseImages.houseId, houseId), eq(houseImages.status, "ready")))
    .orderBy(asc(houseImages.position));

  const imageRows = await Promise.all(
    images.map(async (img) => ({
      id: img.id,
      name: img.key.split("/").pop() ?? img.key,
      url: await presignView(img.key),
    })),
  );

  return (
    <main className="mx-auto mt-24 flex max-w-2xl flex-col gap-4 p-6">
      <Link href="/admin/houses" className="text-sm text-gray-500 hover:underline">
        ← All houses
      </Link>
      <h1 className="text-2xl font-semibold">{house.address}</h1>

      <div className="flex flex-col gap-1 text-sm">
        <p>Found by: {finderName ?? "—"}</p>
        <p>Contact details: {house.contactDetails}</p>
        <p className="whitespace-pre-wrap">
          Finder&apos;s comment: {house.findersComment ?? "—"}
        </p>
      </div>

      <EditForm
        houseId={houseId}
        defaults={{
          address: house.address,
          realtorsComment: house.realtorsComment ?? "",
          description: house.description ?? "",
          descriptionAdded: house.descriptionAdded,
          imagesAdded: house.imagesAdded,
          sold: house.sold,
          commissionPercent: house.commissionPercent?.toString() ?? "",
          price: house.price?.toString() ?? "",
          postToFacebook: house.postToFacebook,
        }}
      />

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span>
          Owner contacted:{" "}
          {house.ownerContactedAt
            ? house.ownerContactedAt.toLocaleString("en-GB")
            : "Not yet"}
        </span>
        <form action={setContacted.bind(null, houseId, true)}>
          <button className="border px-2 py-1">Mark contacted now</button>
        </form>
        {house.ownerContactedAt && (
          <form action={setContacted.bind(null, houseId, false)}>
            <button className="border px-2 py-1">Clear</button>
          </form>
        )}
      </div>

      <h2 className="text-xl font-semibold">Images</h2>
      <UploadForm houseId={houseId} />
      {imageRows.length === 0 ? (
        <p className="text-sm text-gray-500">No images yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {imageRows.map((img) => (
            <li key={img.id} className="flex items-center justify-between border p-2">
              <a
                href={img.url}
                target="_blank"
                rel="noreferrer"
                className="truncate text-sm hover:underline"
              >
                {img.name}
              </a>
              <DeleteButton houseId={houseId} imageId={img.id} />
            </li>
          ))}
        </ul>
      )}
      <div>
        <DeleteHouseButton houseId={houseId} />
      </div>
    </main>
  );
}
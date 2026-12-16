// app/admin/houses/[houseId]/images/page.tsx
import { and, asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { houseImages, houses } from "@/lib/schema";
import { getAdminSession } from "@/lib/require-admin";
import { presignView } from "@/lib/s3";
import { DeleteButton } from "./delete-button";
import { UploadForm } from "./upload-form";

export default async function HouseImagesPage({
  params,
}: {
  params: Promise<{ houseId: string }>;
}) {
  if (!(await getAdminSession())) notFound();

  const { houseId: raw } = await params;
  const houseId = Number(raw);
  if (!Number.isInteger(houseId)) notFound();

  const [house] = await db.select({ id: houses.id }).from(houses).where(eq(houses.id, houseId)).limit(1);
  if (!house) notFound();

  const images = await db
    .select()
    .from(houseImages)
    .where(and(eq(houseImages.houseId, houseId), eq(houseImages.status, "ready")))
    .orderBy(asc(houseImages.position));

  const rows = await Promise.all(
    images.map(async (img) => ({
      id: img.id,
      name: img.key.split("/").pop() ?? img.key,
      url: await presignView(img.key),
    })),
  );

  return (
    <div className="flex flex-col gap-3 p-6">
      <h1>House {houseId} images</h1>

      <UploadForm houseId={houseId} />

      {rows.length === 0 ? (
        <p>No images yet.</p>
      ) : (
        <ul>
          {rows.map((img) => (
            <li key={img.id}>
              <a href={img.url} target="_blank" rel="noreferrer">
                {img.name}
              </a>{" "}
              <DeleteButton houseId={houseId} imageId={img.id} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
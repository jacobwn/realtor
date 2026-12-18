// app/admin/houses/page.tsx
import Link from "next/link";
import { asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { houses } from "@/lib/schema";
import { requireAdmin } from "@/lib/require-admin";

export const instant = false;

export default async function AdminHousesPage() {
  await requireAdmin();

  const rows = await db
    .select({ id: houses.id, address: houses.address })
    .from(houses)
    .orderBy(asc(houses.address));

  return (
    <main className="mx-auto mt-24 flex max-w-xs flex-col gap-3">
      <h1 className="text-lg font-semibold">Houses ({rows.length})</h1>

      {rows.length === 0 ? (
        <p className="text-sm text-gray-500">No houses yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((house) => (
            <li key={house.id}>
              <Link
                href={`/admin/houses/${house.id}`}
                className="block border p-2 hover:bg-black hover:text-white"
              >
                {house.address}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
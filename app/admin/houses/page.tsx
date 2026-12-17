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
    <main className="p-6">
      <h1 className="mb-4 text-2xl font-semibold">Houses ({rows.length})</h1>

      {rows.length === 0 ? (
        <p className="text-muted-foreground">No houses yet.</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((house) => (
            <li key={house.id}>
              <Link
                href={`/admin/houses/${house.id}`}
                className="text-blue-600 hover:underline"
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
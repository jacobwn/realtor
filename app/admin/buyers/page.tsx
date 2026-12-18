// app/admin/buyers/page.tsx
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { buyers, phoneNumbers } from "@/lib/schema";
import { requireAdmin } from "@/lib/require-admin";

export default async function BuyersPage() {
  await requireAdmin();

  const rows = await db
    .select({ id: buyers.id, name: buyers.name, number: phoneNumbers.number })
    .from(buyers)
    .leftJoin(phoneNumbers, eq(phoneNumbers.buyerId, buyers.id))
    .orderBy(asc(buyers.name));

  return (
    <main className="mx-auto mt-24 flex max-w-xs flex-col gap-3">
      <h1 className="text-lg font-semibold">Buyers ({rows.length})</h1>

      {rows.length === 0 ? (
        <p className="text-sm text-gray-500">No buyers yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((buyer) => (
            <li key={buyer.id}>
              <Link
                href={`/admin/buyers/${buyer.id}`}
                className="flex justify-between gap-3 border p-2 hover:bg-black hover:text-white"
              >
                <span>{buyer.name}</span>
                <span className="text-sm opacity-60">
                  {buyer.number ?? "no number"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
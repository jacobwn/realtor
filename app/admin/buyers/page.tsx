// app/admin/buyers/page.tsx
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { buyers, phoneNumbers } from "@/lib/schema";
import { requireAdmin } from "@/lib/require-admin";

export const instant = false;

export default async function BuyersPage() {
  await requireAdmin();

  const rows = await db
    .select({ id: buyers.id, name: buyers.name, number: phoneNumbers.number })
    .from(buyers)
    .leftJoin(phoneNumbers, eq(phoneNumbers.buyerId, buyers.id))
    .orderBy(asc(buyers.name));

  return (
    <div>
      <h1>Buyers ({rows.length})</h1>

      {rows.length === 0 ? (
        <p>No buyers yet.</p>
      ) : (
        <ul>
          {rows.map((buyer) => (
            <li key={buyer.id}>
              <Link href={`/admin/buyers/${buyer.id}`}>{buyer.name}</Link>{" "}
              {buyer.number ?? "no number"}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
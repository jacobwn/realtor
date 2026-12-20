import Link from "next/link";
import { asc } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { facebookGroups } from "@/lib/schema";
import { getAdminSession } from "@/lib/require-admin";
import { CreateGroupForm } from "./create-group-form";
import { DeleteGroupButton } from "./delete-group-button";

export const instant = false;

export default async function FacebookGroupsPage() {
  if (!(await getAdminSession())) notFound();

  const groups = await db
    .select()
    .from(facebookGroups)
    .orderBy(asc(facebookGroups.name));

  return (
    <main className="mx-auto mt-24 flex max-w-2xl flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">Facebook groups</h1>

      <CreateGroupForm />

      {groups.length === 0 ? (
        <p className="text-sm text-gray-500">No groups yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {groups.map((g) => (
            <li key={g.id} className="flex items-center justify-between border p-2">
              <a
                href={g.url}
                target="_blank"
                rel="noreferrer"
                className="truncate text-sm hover:underline"
              >
                {g.name}
              </a>
              <span className="flex items-center gap-2">
                <Link
                  href={`/admin/facebook/${g.id}`}
                  className="border px-2 py-1 text-sm"
                >
                  Post
                </Link>
                <DeleteGroupButton groupId={g.id} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
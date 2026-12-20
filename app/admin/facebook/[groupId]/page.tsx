import Link from "next/link";
import { and, asc, eq, notInArray, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import {
  facebookGroups,
  houseFacebookPosts,
  houseImages,
  houses,
} from "@/lib/schema";
import { getAdminSession } from "@/lib/require-admin";
import { presignDownload } from "@/lib/s3";
import { markPosted } from "../actions";
import { CopyButton } from "./copy-button";

export const instant = false;

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function formatAgo(from: Date) {
  const totalMinutes = Math.max(0, Math.floor((Date.now() - from.getTime()) / 60_000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  return `${plural(days, "day")} ${plural(hours, "hour")} ${plural(minutes, "minute")}`;
}

export default async function FacebookPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ groupId: string }>;
  searchParams: Promise<{ skip?: string }>;
}) {
  if (!(await getAdminSession())) notFound();

  const { groupId: raw } = await params;
  const groupId = Number(raw);
  if (!Number.isInteger(groupId)) notFound();

  const [group] = await db
    .select()
    .from(facebookGroups)
    .where(eq(facebookGroups.id, groupId))
    .limit(1);
  if (!group) notFound();

  // Houses skipped during this visit, kept in the URL so they don't change the real order.
  const { skip } = await searchParams;
  const skipped = (skip ?? "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0);

  // Never posted here first (null), then the one posted longest ago.
  const [next] = await db
    .select({ house: houses, lastPostedAt: houseFacebookPosts.lastPostedAt })
    .from(houses)
    .leftJoin(
      houseFacebookPosts,
      and(
        eq(houseFacebookPosts.houseId, houses.id),
        eq(houseFacebookPosts.groupId, groupId),
      ),
    )
    .where(
      and(
        eq(houses.postToFacebook, true),
        eq(houses.sold, false),
        skipped.length > 0 ? notInArray(houses.id, skipped) : undefined,
      ),
    )
    .orderBy(
      sql`${houseFacebookPosts.lastPostedAt} asc nulls first`,
      asc(houses.id),
    )
    .limit(1);

  const header = (
    <>
      <h1 className="text-2xl font-semibold">{group.name}</h1>
      <a
        href={group.url}
        target="_blank"
        rel="noreferrer"
        className="text-sm hover:underline"
      >
        Open group on Facebook
      </a>
    </>
  );

  if (!next) {
    return (
      <main className="mx-auto mt-24 flex max-w-2xl flex-col gap-4 p-6">
        {header}
        <p className="text-sm text-gray-500">No houses left to post.</p>
        {skipped.length > 0 && (
          <Link href={`/admin/facebook/${groupId}`} className="text-sm hover:underline">
            Start over (show skipped houses again)
          </Link>
        )}
      </main>
    );
  }

  const { house, lastPostedAt } = next;

  const images = await db
    .select()
    .from(houseImages)
    .where(and(eq(houseImages.houseId, house.id), eq(houseImages.status, "ready")))
    .orderBy(asc(houseImages.position));

  const imageRows = await Promise.all(
    images.map(async (img, i) => {
      const ext = img.key.split(".").pop() ?? "jpg";
      const filename = `house-${house.id}-${i + 1}.${ext}`;
      return { id: img.id, filename, url: await presignDownload(img.key, filename) };
    }),
  );

  const skipHref = `/admin/facebook/${groupId}?skip=${[...skipped, house.id].join(",")}`;

  return (
    <main className="mx-auto mt-24 flex max-w-2xl flex-col gap-4 p-6">
      {header}

      <h2 className="text-2xl font-semibold">{house.address}</h2>
      <p className="text-2xl font-semibold">
        {lastPostedAt ? `Posted ${formatAgo(lastPostedAt)} ago` : "Never posted here"}
      </p>
      {lastPostedAt && (
        <p className="text-sm text-gray-500">
          {lastPostedAt.toLocaleString("en-GB")}
        </p>
      )}

      {house.description ? (
        <>
          <p className="whitespace-pre-wrap">{house.description}</p>
          <div>
            <CopyButton text={house.description} />
          </div>
        </>
      ) : (
        <p className="text-sm text-red-600">This house has no description yet.</p>
      )}

      <h2 className="text-xl font-semibold">Images</h2>
      {imageRows.length === 0 ? (
        <p className="text-sm text-red-600">This house has no images yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {imageRows.map((img) => (
            <li key={img.id} className="flex items-center justify-between border p-2">
              <a href={img.url} className="truncate text-sm hover:underline">
                Download {img.filename}
              </a>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt="" width="80" />
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center gap-3">
        <form action={markPosted.bind(null, groupId, house.id)}>
          <button className="bg-black px-4 py-2 text-white">Mark as posted</button>
        </form>
        <Link href={skipHref} className="border px-2 py-1 text-sm">
          Skip
        </Link>
      </div>
    </main>
  );
}
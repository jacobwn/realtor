import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { houses } from '@/lib/schema';
import { createHouseSchema } from '@/lib/validation/house';

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

    const parsed = createHouseSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
        return NextResponse.json(
        { error: 'Invalid input', issues: parsed.error.issues },
        { status: 400 }
        );
    }


const [house] = await db
    .insert(houses)
    .values({
      ...parsed.data,
      findersComment: parsed.data.findersComment || null, // empty string -> null
      finderId: session.user.id,
    })
    .returning({ address: houses.address });

  return NextResponse.json({ address: house.address }, { status: 201 });
}
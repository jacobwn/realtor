import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { favouriteFoods } from "@/lib/schema";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";

// GET /api/foods: returns the logged-in user's foods
export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const foods = await db
    .select()
    .from(favouriteFoods)
    .where(eq(favouriteFoods.userId, session.user.id));

  return Response.json(foods);
}

// POST /api/foods with { "name": "Pizza" }: adds a food for the logged-in user
export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) {
    return Response.json({ error: "Name is required" }, { status: 400 });
  }

  const [food] = await db
    .insert(favouriteFoods)
    .values({ userId: session.user.id, name })
    .returning();

  return Response.json(food, { status: 201 });
}
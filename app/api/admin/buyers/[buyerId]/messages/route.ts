import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/require-admin";
import { getMessagesForBuyer } from "@/lib/messages";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ buyerId: string }> },
) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { buyerId: raw } = await params;
  const buyerId = Number(raw);
  const after = Number(new URL(req.url).searchParams.get("after") ?? 0);

  if (!Number.isInteger(buyerId) || !Number.isInteger(after) || after < 0) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const messages = await getMessagesForBuyer(buyerId, after);
  return NextResponse.json({ messages });
}
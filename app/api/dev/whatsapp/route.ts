import { NextResponse } from "next/server";
import { recordIncomingMessage } from "@/lib/messages";

export async function POST(req: Request) {
  if (process.env.NODE_ENV === "production") {
    return new NextResponse("Not found", { status: 404 });
  }

  const { from, text } = await req.json();
  if (typeof from !== "string" || typeof text !== "string" || !text.trim()) {
    return NextResponse.json({ error: "from and text are required" }, { status: 400 });
  }

  try {
    await recordIncomingMessage({ from, body: text.trim() });
  } catch {
    return NextResponse.json({ error: "Invalid phone number" }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
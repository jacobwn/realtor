import { NextResponse } from "next/server";
import { recordMessage } from "@/lib/messages";

export async function POST(req: Request) {
  // Mock webhook for now. The real one will verify the provider's signature
  // and parse its payload before calling recordMessage.
//   if (process.env.NODE_ENV === "production") {
//     return new NextResponse("Not found", { status: 404 });
//   }

  const { number, direction, text, waMessageId } = await req.json();

  if (
    typeof number !== "string" ||
    (direction !== "in" && direction !== "out") ||
    typeof text !== "string" ||
    !text.trim()
  ) {
    return NextResponse.json({ error: "Bad payload" }, { status: 400 });
  }

  try {
    await recordMessage({
      number,
      direction,
      body: text.trim(),
      waMessageId: typeof waMessageId === "string" ? waMessageId : undefined,
    });
  } catch {
    return NextResponse.json({ error: "Invalid phone number" }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
import { after, NextResponse } from "next/server";
import { sendMockMessage, simulateBuyerReply } from "@/lib/mock-whatsapp";

export async function POST(req: Request) {
  if (process.env.NODE_ENV === "production") {
    return new NextResponse("Not found", { status: 404 });
  }

  const { number, text } = await req.json();
  if (typeof number !== "string" || typeof text !== "string" || !text.trim()) {
    return NextResponse.json({ error: "number and text are required" }, { status: 400 });
  }

  try {
    await sendMockMessage(number, text.trim()); // out message, through the webhook
  } catch (e) {
    console.error("Mock send failed", e);
    return NextResponse.json({ error: "Send failed" }, { status: 500 });
  }

  // The LLM reply runs after the response, so curl returns immediately.
  after(async () => {
    try {
      await simulateBuyerReply(number);
    } catch (e) {
      console.error("Fake buyer failed", e);
    }
  });

  return NextResponse.json({ ok: true });
}
  // import { NextResponse } from "next/server";
  // import { randomUUID } from "crypto";
  // import { PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
  // import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
  // import { s3 } from "@/lib/s3";

  // const BUCKET = "my-bucket";
  // const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  // const MAX_BYTES = 4 * 1024 * 1024; // 4 MB

  // // POST /api/images (multipart form with a "file" field) -> uploads, returns { key }
  // export async function POST(req: Request) {
  //   const form = await req.formData();
  //   const file = form.get("file");

  //   if (!(file instanceof File)) {
  //     return NextResponse.json({ error: "No file" }, { status: 400 });
  //   }
  //   if (!ALLOWED.includes(file.type)) {
  //     return NextResponse.json({ error: "Unsupported file type" }, { status: 400 });
  //   }
  //   if (file.size > MAX_BYTES) {
  //     return NextResponse.json({ error: "File too large" }, { status: 400 });
  //   }

  //   const key = `uploads/${randomUUID()}.${file.type.split("/")[1]}`;

  //   await s3.send(
  //     new PutObjectCommand({
  //       Bucket: BUCKET,
  //       Key: key,
  //       Body: Buffer.from(await file.arrayBuffer()),
  //       ContentType: file.type,
  //     }),
  //   );

  //   return NextResponse.json({ key });
  // }

  // // GET /api/images?key=uploads/abc.png -> link to view the image
  // export async function GET(req: Request) {
  //   const key = new URL(req.url).searchParams.get("key");

  //   if (!key || !key.startsWith("uploads/") || key.includes("..")) {
  //     return NextResponse.json({ error: "Invalid key" }, { status: 400 });
  //   }

  //   const url = await getSignedUrl(
  //     s3,
  //     new GetObjectCommand({ Bucket: BUCKET, Key: key }),
  //     { expiresIn: 3600 },
  //   );

  //   return NextResponse.json({ url });
  // }
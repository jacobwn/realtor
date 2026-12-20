// lib/s3.ts
import "server-only";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Change this to whatever env var holds your bucket name.
const Bucket = "my-bucket";

// Region, endpoint and credentials come from the standard AWS_* env vars.
const s3 = new S3Client({
  forcePathStyle: true,
  requestChecksumCalculation: "WHEN_REQUIRED", // keeps presigned PUT URLs free of checksum params
});

/** Short-lived URL that makes the browser download the file instead of showing it. */
export function presignDownload(key: string, filename: string) {
  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket,
      Key: key,
      ResponseContentDisposition: `attachment; filename="${filename}"`,
    }),
    { expiresIn: 3600 },
  );
}

/** Short-lived URL the browser PUTs the file to. The browser must send the same Content-Type. */
export function presignUpload(key: string, contentType: string) {
  return getSignedUrl(s3, new PutObjectCommand({ Bucket, Key: key, ContentType: contentType }), {
    expiresIn: 300,
  });
}

/** Short-lived URL for viewing a private object. */
export function presignView(key: string) {
  return getSignedUrl(s3, new GetObjectCommand({ Bucket, Key: key }), { expiresIn: 3600 });
}

/** Returns size and content type, or null if the object doesn't exist. */
export async function headObject(key: string) {
  try {
    return await s3.send(new HeadObjectCommand({ Bucket, Key: key }));
  } catch {
    return null;
  }
}

export async function deleteObject(key: string) {
  await s3.send(new DeleteObjectCommand({ Bucket, Key: key }));
}
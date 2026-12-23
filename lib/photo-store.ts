import "server-only";

// Product photos in a private S3 bucket (Requirement 5.4). Server code reads and
// writes with the environment's execution role; the bucket is never public.

import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

let client: S3Client | null = null;

function config() {
  const bucket = process.env.PHOTO_BUCKET;
  if (!bucket) throw new Error("PHOTO_BUCKET is not set.");
  return { bucket, region: process.env.PHOTO_BUCKET_REGION || "ap-southeast-2" };
}

function s3() {
  client ??= new S3Client({ region: config().region, maxAttempts: 3 });
  return client;
}

export async function putPhoto(key: string, body: Uint8Array, contentType: string): Promise<void> {
  await s3().send(
    new PutObjectCommand({
      Bucket: config().bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
    { abortSignal: AbortSignal.timeout(20_000) },
  );
}

export async function getPhoto(key: string): Promise<{ body: Uint8Array; contentType?: string } | null> {
  try {
    const out = await s3().send(new GetObjectCommand({ Bucket: config().bucket, Key: key }), {
      abortSignal: AbortSignal.timeout(10_000),
    });
    if (!out.Body) return null;
    return { body: await out.Body.transformToByteArray(), contentType: out.ContentType };
  } catch (error) {
    const name = (error as { name?: string }).name;
    if (name === "NoSuchKey" || name === "NotFound") return null;
    throw error;
  }
}

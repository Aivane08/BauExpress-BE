
import { S3Client } from "@aws-sdk/client-s3";

const endpoint = process.env.SUPABASE_S3_ENDPOINT;
const region = process.env.SUPABASE_S3_REGION;
const accessKeyId = process.env.SUPABASE_S3_ACCESS_KEY_ID;
const secretAccessKey = process.env.SUPABASE_S3_SECRET_ACCESS_KEY;

if (!endpoint || !region || !accessKeyId || !secretAccessKey) {
  throw new Error(
    "Supabase Storage environment variables are missing."
  );
}

export const storageBucket = process.env.SUPABASE_S3_BUCKET;

if (!storageBucket) {
  throw new Error("SUPABASE_S3_BUCKET is missing.");
}

export const s3Client = new S3Client({
  endpoint,
  region,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
  forcePathStyle: true,
});

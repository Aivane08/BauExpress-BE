
import {
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";
import {
  s3Client,
  storageBucket,
} from "../config/storage.js";

const fileExtensions: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

export async function uploadStoredFile(
  file: Buffer,
  contentType: string,
  folder: string
): Promise<string> {
  const extension = fileExtensions[contentType];

  if (!extension) {
    throw new Error("Unsupported file type.");
  }

  const objectKey = `${folder}/${randomUUID()}${extension}`;

  await s3Client.send(
    new PutObjectCommand({
      Bucket: storageBucket,
      Key: objectKey,
      Body: file,
      ContentType: contentType,
    })
  );

  return objectKey;
}

export async function getStoredFile(objectKey: string) {
  return s3Client.send(
    new GetObjectCommand({
      Bucket: storageBucket,
      Key: objectKey,
    })
  );
}

export async function deleteStoredFile(
  objectKey: string
): Promise<void> {
  await s3Client.send(
    new DeleteObjectCommand({
      Bucket: storageBucket,
      Key: objectKey,
    })
  );
}

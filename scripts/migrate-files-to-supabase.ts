
import "dotenv/config";

import fs from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { PutObjectCommand } from "@aws-sdk/client-s3";

const databaseUrl = process.env.DIRECT_URL;

if (!databaseUrl) {
  throw new Error("DIRECT_URL is missing from the environment.");
}

const prisma = new PrismaClient({
  datasourceUrl: databaseUrl,
});

const isApplyMode = process.argv.includes("--apply");

async function main() {
  // Load storage configuration after dotenv has loaded.
  const { s3Client, storageBucket } = await import(
    "../src/config/storage.js"
  );

  const orderSlips = await prisma.order.findMany({
    where: {
      orderSlipUrl: {
        startsWith: "uploads/order-slips/",
      },
    },
    select: {
      id: true,
      orderSlipUrl: true,
    },
  });

  const paymentSlips = await prisma.paymentSubmission.findMany({
    where: {
      imageUrl: {
        startsWith: "uploads/payment-slips/",
      },
    },
    select: {
      id: true,
      imageUrl: true,
    },
  });

  const files = [
    ...orderSlips.map((record) => ({
      id: record.id,
      field: "orderSlipUrl" as const,
      oldPath: record.orderSlipUrl!,
      folder: "order-slips",
      contentType: "application/pdf",
    })),
    ...paymentSlips.map((record) => ({
      id: record.id,
      field: "imageUrl" as const,
      oldPath: record.imageUrl,
      folder: "payment-slips",
      contentType: "image/jpeg",
    })),
  ];

  if (files.length === 0) {
    console.log("No legacy files found to migrate.");
    return;
  }

  // Verify all local files exist before uploading anything.
  for (const file of files) {
    const expectedPrefix = `uploads/${file.folder}/`;

    if (!file.oldPath.startsWith(expectedPrefix)) {
      throw new Error(`Unexpected file path: ${file.oldPath}`);
    }

    const filename = path.basename(file.oldPath);

    if (filename !== file.oldPath.slice(expectedPrefix.length)) {
      throw new Error(`Invalid filename: ${file.oldPath}`);
    }

    const localPath = path.resolve(process.cwd(), file.oldPath);

    await fs.access(localPath);
  }

  console.log("\nMigration preview");
  console.log("-----------------");
  console.log(`Order-slip PDFs: ${orderSlips.length}`);
  console.log(`Payment-slip images: ${paymentSlips.length}`);
  console.log(`Total files: ${files.length}`);
  console.log(`Target bucket: ${storageBucket}`);

  if (!isApplyMode) {
    console.log("\nPREVIEW ONLY: No files or database records were changed.");
    console.log("Review the counts before running with --apply.");
    return;
  }

  console.log("\nUploading files and updating database references...\n");

  for (const file of files) {
    const localPath = path.resolve(process.cwd(), file.oldPath);
    const filename = path.basename(file.oldPath);
    const objectKey = `${file.folder}/${filename}`;

    const fileBuffer = await fs.readFile(localPath);

    await s3Client.send(
      new PutObjectCommand({
        Bucket: storageBucket,
        Key: objectKey,
        Body: fileBuffer,
        ContentType: file.contentType,
      })
    );

    if (file.field === "orderSlipUrl") {
      await prisma.order.update({
        where: { id: file.id },
        data: { orderSlipUrl: objectKey },
      });
    } else {
      await prisma.paymentSubmission.update({
        where: { id: file.id },
        data: { imageUrl: objectKey },
      });
    }

    console.log(`Migrated: ${objectKey}`);
  }

  console.log("\nMigration completed successfully.");
  console.log("Original local files were not deleted.");
}

main()
  .catch((error) => {
    console.error("\nMigration failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

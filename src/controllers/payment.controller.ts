
import type {
  RequestHandler,
  ErrorRequestHandler,
  Response,
} from "express";
import fs from "node:fs/promises";
import path from "node:path";
import multer from "multer";
import { prisma } from "../config/database.js";

import {
  uploadStoredFile,
  getStoredFile,
  deleteStoredFile,
} from "../services/storage.service.js";

import {
  submitPaymentSlip,
  approvePayment,
  rejectPayment,
  PaymentServiceError,
} from "../services/payment.service.js";

class PaymentSlipNotFoundError extends Error {}

class PaymentSlipAccessError extends Error {}

async function sendPaymentSlip(
  imageUrl: string,
  res: Response
): Promise<void> {
  // New files are stored in Supabase Storage.
  if (imageUrl.startsWith("payment-slips/")) {
    const storedFile = await getStoredFile(imageUrl);

    if (!storedFile.Body) {
      throw new PaymentSlipNotFoundError();
    }

    const fileBuffer = await storedFile.Body.transformToByteArray();

    res.setHeader(
      "Content-Type",
      storedFile.ContentType || "application/octet-stream"
    );
    res.setHeader("Cache-Control", "private, no-store");

    res.send(Buffer.from(fileBuffer));
    return;
  }

  // Older files remain accessible from the local uploads folder.
  const uploadsRoot = path.resolve(
    process.cwd(),
    "uploads",
    "payment-slips"
  );

  const imagePath = path.resolve(process.cwd(), imageUrl);
  const relativePath = path.relative(uploadsRoot, imagePath);

  if (
    !relativePath ||
    relativePath.startsWith("..") ||
    path.isAbsolute(relativePath)
  ) {
    throw new PaymentSlipAccessError();
  }

  await fs.access(imagePath);
  res.sendFile(imagePath);
}

// Student submits or replaces a payment slip.
export const uploadStudentPaymentSlip: RequestHandler = async (
  req,
  res
) => {
  const uploadedFile = req.file;

  if (!uploadedFile) {
    res.status(400).json({
      success: false,
      message: "Please select a payment slip image.",
    });
    return;
  }

  let objectKey: string | null = null;

  try {
    const user = res.locals.user;
    const orderId = req.params.orderId;

    if (typeof orderId !== "string" || !orderId.trim()) {
      res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
      return;
    }

    // Upload the image to Supabase Storage.
    objectKey = await uploadStoredFile(
      uploadedFile.buffer,
      uploadedFile.mimetype,
      "payment-slips"
    );

    // Save the Supabase object key in the database.
    const submission = await submitPaymentSlip(
      orderId,
      user.userId,
      objectKey
    );

    res.status(201).json({
      success: true,
      message:
        "Payment slip uploaded successfully. Awaiting verification.",
      data: {
        submission,
      },
    });
  } catch (error) {
    // Remove the newly uploaded object if database submission fails.
    if (objectKey) {
      try {
        await deleteStoredFile(objectKey);
      } catch (deleteError) {
        console.error(
          "Failed to remove unused payment slip:",
          deleteError
        );
      }
    }

    if (error instanceof PaymentServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("Payment slip upload error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to upload payment slip. Please try again.",
    });
  }
};

// Handle Multer upload errors.
export const handlePaymentUploadError: ErrorRequestHandler = (
  error,
  _req,
  res,
  next
) => {
  if (error instanceof multer.MulterError) {
    res.status(400).json({
      success: false,
      message:
        error.code === "LIMIT_FILE_SIZE"
          ? "The image must not exceed 5 MB."
          : "Unable to process the uploaded image.",
    });
    return;
  }

  if (error instanceof Error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
    return;
  }

  next(error);
};

// BAO staff views a payment slip.
export const viewStaffPaymentSlip: RequestHandler = async (
  req,
  res
) => {
  try {
    const { orderId, submissionId } = req.params;

    if (
      typeof orderId !== "string" ||
      typeof submissionId !== "string"
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid order or payment submission ID.",
      });
      return;
    }

    const submission = await prisma.paymentSubmission.findFirst({
      where: {
        id: submissionId,
        orderId,
      },
      select: {
        imageUrl: true,
      },
    });

    if (!submission) {
      res.status(404).json({
        success: false,
        message: "Payment slip not found.",
      });
      return;
    }

    await sendPaymentSlip(submission.imageUrl, res);
  } catch (error) {
    if (
      error instanceof PaymentSlipNotFoundError ||
      (error instanceof Error && "code" in error &&
        error.code === "ENOENT") ||
      (error instanceof Error && error.name === "NoSuchKey")
    ) {
      res.status(404).json({
        success: false,
        message: "Payment slip image does not exist.",
      });
      return;
    }

    if (error instanceof PaymentSlipAccessError) {
      res.status(403).json({
        success: false,
        message: "Invalid payment slip path.",
      });
      return;
    }

    console.error("View staff payment slip error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve payment slip.",
    });
  }
};

// Student views a payment slip belonging to their own order.
export const viewStudentPaymentSlip: RequestHandler = async (
  req,
  res
) => {
  try {
    const { orderId, submissionId } = req.params;
    const student = res.locals.user;

    if (
      typeof orderId !== "string" ||
      typeof submissionId !== "string"
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid order or payment submission ID.",
      });
      return;
    }

    const submission = await prisma.paymentSubmission.findFirst({
      where: {
        id: submissionId,
        orderId,
      },
      select: {
        imageUrl: true,
        order: {
          select: {
            userId: true,
          },
        },
      },
    });

    if (!submission) {
      res.status(404).json({
        success: false,
        message: "Payment slip not found.",
      });
      return;
    }

    // Students may only view payment slips belonging to their orders.
    if (submission.order.userId !== student.userId) {
      res.status(403).json({
        success: false,
        message: "You are not allowed to view this payment slip.",
      });
      return;
    }

    await sendPaymentSlip(submission.imageUrl, res);
  } catch (error) {
    if (
      error instanceof PaymentSlipNotFoundError ||
      (error instanceof Error && "code" in error &&
        error.code === "ENOENT") ||
      (error instanceof Error && error.name === "NoSuchKey")
    ) {
      res.status(404).json({
        success: false,
        message: "Payment slip image does not exist.",
      });
      return;
    }

    if (error instanceof PaymentSlipAccessError) {
      res.status(403).json({
        success: false,
        message: "Invalid payment slip path.",
      });
      return;
    }

    console.error("View student payment slip error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve payment slip.",
    });
  }
};

// BAO staff approves a payment.
export const approveStaffPayment: RequestHandler = async (
  req,
  res
) => {
  try {
    const orderId = req.params.orderId;
    const { orNo } = req.body;
    const staff = res.locals.user;

    if (typeof orderId !== "string" || !orderId.trim()) {
      res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
      return;
    }

    if (typeof orNo !== "string" || !orNo.trim()) {
      res.status(400).json({
        success: false,
        message: "Please provide the O.R. number.",
      });
      return;
    }

    const result = await approvePayment(
      orderId,
      staff.userId,
      orNo.trim()
    );

    res.status(200).json({
      success: true,
      message: "Payment approved successfully.",
      data: result,
    });
  } catch (error) {
    if (error instanceof PaymentServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("Approve payment error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to approve payment.",
    });
  }
};

// BAO staff rejects a payment slip.
export const rejectStaffPayment: RequestHandler = async (
  req,
  res
) => {
  try {
    const orderId = req.params.orderId;
    const { reason } = req.body;
    const staff = res.locals.user;

    if (typeof orderId !== "string" || !orderId.trim()) {
      res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
      return;
    }

    if (typeof reason !== "string" || !reason.trim()) {
      res.status(400).json({
        success: false,
        message: "Please provide a rejection reason.",
      });
      return;
    }

    const result = await rejectPayment(
      orderId,
      staff.userId,
      reason.trim()
    );

    res.status(200).json({
      success: true,
      message: "Payment slip rejected successfully.",
      data: result,
    });
  } catch (error) {
    if (error instanceof PaymentServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("Reject payment error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to reject payment.",
    });
  }
};

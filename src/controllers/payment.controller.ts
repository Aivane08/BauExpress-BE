
import type {RequestHandler,ErrorRequestHandler,} from "express";
import fs from "node:fs/promises";
import path from "node:path";
import multer from "multer";
import { prisma } from "../config/database.js";

import {
  submitPaymentSlip,
  approvePayment,
  rejectPayment,
  PaymentServiceError,
} from "../services/payment.service.js";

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

  try {
    const user = res.locals.user;
    const orderId = req.params.orderId;

    if (typeof orderId !== "string" || !orderId.trim()) {
      await fs.unlink(uploadedFile.path);

      res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
      return;
    }

    const imageUrl = path
      .relative(process.cwd(), uploadedFile.path)
      .replace(/\\/g, "/");

    const submission = await submitPaymentSlip(
      orderId,
      user.userId,
      imageUrl
    );

    res.status(201).json({
      success: true,
      message: "Payment slip uploaded successfully. Awaiting verification.",
      data: {
        submission,
      },
    });
  } catch (error) {
    // Remove the newly uploaded file if database submission fails.
    try {
      await fs.unlink(uploadedFile.path);
    } catch {
      // File may already have been removed.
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

    // Confirm that this payment submission belongs to this order.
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

    // Resolve the stored image path and restrict access to the uploads folder.
    const uploadsRoot = path.resolve(process.cwd(), "uploads");
    const imagePath = path.resolve(process.cwd(), submission.imageUrl);
    const relativePath = path.relative(uploadsRoot, imagePath);

    if (
      relativePath.startsWith("..") ||
      path.isAbsolute(relativePath)
    ) {
      res.status(403).json({
        success: false,
        message: "Invalid payment slip path.",
      });
      return;
    }

    // Check that the image actually exists.
    await fs.access(imagePath);

    // Send the image to the authenticated staff member.
    res.sendFile(imagePath);
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      res.status(404).json({
        success: false,
        message: "Payment slip image does not exist.",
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

    // Find the payment submission and its associated order owner.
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

    // Students may only view payment slips belonging to their own orders.
    if (submission.order.userId !== student.userId) {
      res.status(403).json({
        success: false,
        message: "You are not allowed to view this payment slip.",
      });
      return;
    }

    // Restrict the requested file to the backend uploads folder.
    const uploadsRoot = path.resolve(process.cwd(), "uploads");
    const imagePath = path.resolve(process.cwd(), submission.imageUrl);
    const relativePath = path.relative(uploadsRoot, imagePath);

    if (
      !relativePath ||
      relativePath.startsWith("..") ||
      path.isAbsolute(relativePath)
    ) {
      res.status(403).json({
        success: false,
        message: "Invalid payment slip path.",
      });
      return;
    }

    await fs.access(imagePath);

    res.sendFile(imagePath);
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      res.status(404).json({
        success: false,
        message: "Payment slip image does not exist.",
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


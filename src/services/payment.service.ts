
import { OrderStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "../config/database.js";

export class PaymentServiceError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = "PaymentServiceError";
  }
}

// Student submits or replaces a payment slip.
export async function submitPaymentSlip(
  orderId: string,
  userId: string,
  imageUrl: string
) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: {
        id: orderId,
        userId,
      },
    });

    if (!order) {
      throw new PaymentServiceError("Order not found.", 404);
    }

    if (
      order.status !== OrderStatus.TO_PAY &&
      order.status !== OrderStatus.VERIFYING
    ) {
      throw new PaymentServiceError(
        "This order can no longer accept payment slip uploads.",
        400
      );
    }

    const submission = await tx.paymentSubmission.create({
      data: {
        orderId: order.id,
        imageUrl,
        status: PaymentStatus.PENDING,
      },
    });

    await tx.order.update({
      where: {
        id: order.id,
      },
      data: {
        status: OrderStatus.VERIFYING,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        changedById: userId,
        oldStatus: order.status,
        newStatus: OrderStatus.VERIFYING,
        remarks:
          order.status === OrderStatus.TO_PAY
            ? "Student uploaded a payment slip."
            : "Student replaced the previously uploaded payment slip.",
      },
    });

    return {
      id: submission.id,
      orderId: submission.orderId,
      imageUrl: submission.imageUrl,
      status: submission.status,
      submittedAt: submission.submittedAt,
    };
  });
}

// BAO staff approves the latest pending payment slip.
export async function approvePayment(
  orderId: string,
  staffId: string,
  orNo: string
) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new PaymentServiceError("Order not found.", 404);
    }

    if (order.status !== OrderStatus.VERIFYING) {
      throw new PaymentServiceError(
        "This order is not awaiting payment verification.",
        400
      );
    }

    const submission = await tx.paymentSubmission.findFirst({
      where: {
        orderId,
        status: PaymentStatus.PENDING,
      },
      orderBy: {
        submittedAt: "desc",
      },
    });

    if (!submission) {
      throw new PaymentServiceError(
        "No pending payment slip was found for this order.",
        404
      );
    }

    const updatedSubmission = await tx.paymentSubmission.updateMany({
      where: {
        id: submission.id,
        status: PaymentStatus.PENDING,
      },
      data: {
        status: PaymentStatus.APPROVED,
        orNo,
        reviewedById: staffId,
        reviewedAt: new Date(),
        remarks: null,
      },
    });

    if (updatedSubmission.count !== 1) {
      throw new PaymentServiceError(
        "This payment slip has already been reviewed. Please refresh the order.",
        409
      );
    }

    await tx.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.TO_CLAIM },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        changedById: staffId,
        oldStatus: order.status,
        newStatus: OrderStatus.TO_CLAIM,
        remarks: `Payment approved. O.R. number: ${orNo}`,
      },
    });

    return {
      orderId,
      paymentSubmissionId: submission.id,
      paymentStatus: PaymentStatus.APPROVED,
      orderStatus: OrderStatus.TO_CLAIM,
      orNo,
    };
  });
}

// BAO staff rejects the latest pending payment slip.
export async function rejectPayment(
  orderId: string,
  staffId: string,
  reason: string
) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new PaymentServiceError("Order not found.", 404);
    }

    if (order.status !== OrderStatus.VERIFYING) {
      throw new PaymentServiceError(
        "This order is not awaiting payment verification.",
        400
      );
    }

    const submission = await tx.paymentSubmission.findFirst({
      where: {
        orderId,
        status: PaymentStatus.PENDING,
      },
      orderBy: {
        submittedAt: "desc",
      },
    });

    if (!submission) {
      throw new PaymentServiceError(
        "No pending payment slip was found for this order.",
        404
      );
    }

    const updatedSubmission = await tx.paymentSubmission.updateMany({
      where: {
        id: submission.id,
        status: PaymentStatus.PENDING,
      },
      data: {
        status: PaymentStatus.REJECTED,
        remarks: reason,
        reviewedById: staffId,
        reviewedAt: new Date(),
      },
    });

    if (updatedSubmission.count !== 1) {
      throw new PaymentServiceError(
        "This payment slip has already been reviewed. Please refresh the order.",
        409
      );
    }

    await tx.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.TO_PAY },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        changedById: staffId,
        oldStatus: order.status,
        newStatus: OrderStatus.TO_PAY,
        remarks: `Payment slip rejected: ${reason}`,
      },
    });

    return {
      orderId,
      paymentSubmissionId: submission.id,
      paymentStatus: PaymentStatus.REJECTED,
      orderStatus: OrderStatus.TO_PAY,
      reason,
    };
  });
}

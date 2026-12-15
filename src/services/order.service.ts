
import { randomBytes } from "crypto";
import { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "../config/database.js";

type OrderItemInput = {
  productId: string;
  size: string;
  quantity: number;
};

export class OrderServiceError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = "OrderServiceError";
  }
}

function generateReferenceNo(): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const random = randomBytes(3).toString("hex").toUpperCase();

  return `BEX-${date}-${random}`;
}

export async function createStudentOrder(
  userId: string,
  items: OrderItemInput[]
) {
  return prisma.$transaction(async (tx) => {
    let totalAmount = new Prisma.Decimal(0);

    const orderItems: {
      productId: string;
      variantId: string;
      productName: string;
      size: string;
      quantity: number;
      unitPrice: Prisma.Decimal;
      subtotal: Prisma.Decimal;
    }[] = [];

    for (const item of items) {
      const product = await tx.product.findUnique({
        where: { id: item.productId },
      });

      if (!product || !product.isAvailable) {
        throw new OrderServiceError(
          `Product "${item.productId}" is unavailable.`,
          400
        );
      }

      
      // Books database variant size is null.
      const databaseSize = item.size;

      const variant = await tx.productVariant.findFirst({
        where: {
          productId: item.productId,
          size: databaseSize,
        },
      });

      if (!variant) {
        throw new OrderServiceError(
          `The selected size "${item.size}" is unavailable for ${product.name}.`,
          400
        );
      }

      // Deduct stock only if enough stock is available.
      const stockUpdate = await tx.productVariant.updateMany({
        where: {
          id: variant.id,
          stock: { gte: item.quantity },
        },
        data: {
          stock: { decrement: item.quantity },
        },
      });

      if (stockUpdate.count === 0) {
        throw new OrderServiceError(
          `Not enough stock for ${product.name} (${item.size}).`,
          400
        );
      }

      const unitPrice = variant.price;
      const subtotal = unitPrice.mul(item.quantity);

      totalAmount = totalAmount.add(subtotal);

      orderItems.push({
        productId: product.id,
        variantId: variant.id,
        productName: product.name,
        size: item.size,
        quantity: item.quantity,
        unitPrice,
        subtotal,
      });
    }

    const order = await tx.order.create({
      data: {
        referenceNo: generateReferenceNo(),
        userId,
        totalAmount,
        status: OrderStatus.TO_PAY,
        items: {
          create: orderItems,
        },
        statusHistory: {
          create: {
            changedById: userId,
            oldStatus: null,
            newStatus: OrderStatus.TO_PAY,
            remarks: "Order placed by student.",
          },
        },
      },
      include: {
        items: true,
        statusHistory: true,
        user: {
          select: {
            firstName: true,
            middleName: true,
            lastName: true,
            studentNo: true,
            campus: true,
            college: true,
            program: true,
          },
        },
      },
    });

    return {
      ...order,
      totalAmount: Number(order.totalAmount),
      items: order.items.map((item) => ({
        ...item,
        unitPrice: Number(item.unitPrice),
        subtotal: Number(item.subtotal),
      })),
    };
  });
}


export async function getStudentOrders(userId: string) {
  const orders = await prisma.order.findMany({
    where: {
      userId,
    },
    include: {
      items: true,
      payments: {
        orderBy: {
          submittedAt: "desc",
        },
        select: {
          id: true,
          orderId: true,
          imageUrl: true,
          status: true,
          remarks: true,
          orNo: true,
          submittedAt: true,
          reviewedAt: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return orders.map((order) => ({
    ...order,
    totalAmount: Number(order.totalAmount),
    items: order.items.map((item) => ({
      ...item,
      unitPrice: Number(item.unitPrice),
      subtotal: Number(item.subtotal),
    })),
  }));
}

export async function getAllStaffOrders() {
  const orders = await prisma.order.findMany({
    include: {
      user: {
        select: {
          id: true,
          studentNo: true,
          firstName: true,
          middleName: true,
          lastName: true,
          email: true,
          campus: true,
          college: true,
          program: true,
          role: true,
        },
      },
      items: true,
      payments: {
        orderBy: {
          submittedAt: "desc",
        },
      },
      statusHistory: {
        orderBy: {
          createdAt: "desc",
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return orders.map((order) => ({
    ...order,
    totalAmount: Number(order.totalAmount),
    items: order.items.map((item) => ({
      ...item,
      unitPrice: Number(item.unitPrice),
      subtotal: Number(item.subtotal),
    })),
  }));
}

export async function claimStaffOrder(
  orderId: string,
  staffId: string
) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: {
        id: orderId,
      },
      select: {
        id: true,
        status: true,
        referenceNo: true,
      },
    });

    if (!order) {
      throw new OrderServiceError("Order not found.", 404);
    }

    if (order.status !== OrderStatus.TO_CLAIM) {
      throw new OrderServiceError(
        "This order is not ready to be claimed.",
        409
      );
    }

    const updated = await tx.order.updateMany({
      where: {
        id: orderId,
        status: OrderStatus.TO_CLAIM,
      },
      data: {
        status: OrderStatus.CLAIMED,
      },
    });

    if (updated.count !== 1) {
      throw new OrderServiceError(
        "This order has already been processed.",
        409
      );
    }

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        changedById: staffId,
        oldStatus: OrderStatus.TO_CLAIM,
        newStatus: OrderStatus.CLAIMED,
        remarks: "Order claimed by student.",
      },
    });

    return {
      orderId: order.id,
      referenceNo: order.referenceNo,
      status: OrderStatus.CLAIMED,
    };
  });
}
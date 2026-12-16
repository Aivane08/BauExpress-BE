
import type { RequestHandler } from "express";
import fs from "node:fs";
import path from "node:path";

import { prisma } from "../config/database.js";

import {
  createOrderSchema,
} from "../validators/order.validator.js";

import {
  createStudentOrder,
  getStudentOrders,
  getAllStaffOrders,
  claimStaffOrder,
  OrderServiceError,
} from "../services/order.service.js";

import {
  generateOrderSlipPdf,
} from "../services/pdf.service.js";

import {
  uploadStoredFile,
  getStoredFile,
  deleteStoredFile,
} from "../services/storage.service.js";

export const createOrder: RequestHandler = async (req, res) => {
  const validation = createOrderSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      success: false,
      message: "Invalid order information.",
      errors: validation.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const user = res.locals.user;

    const order = await createStudentOrder(
      user.userId,
      validation.data.items
    );

    let orderSlipUrl: string | null = null;

    try {
      const pdfBuffer = await generateOrderSlipPdf({
        ...order,
        totalAmount: Number(order.totalAmount),
        items: order.items.map((item) => ({
          productName: item.productName,
          size: item.size,
          quantity: item.quantity,
          unitPrice: Number(item.unitPrice),
          subtotal: Number(item.subtotal),
        })),
        user: order.user,
      });

      const uploadedKey = await uploadStoredFile(
        pdfBuffer,
        "application/pdf",
        "order-slips"
      );

      try {
        await prisma.order.update({
          where: {
            id: order.id,
          },
          data: {
            orderSlipUrl: uploadedKey,
          },
        });

        orderSlipUrl = uploadedKey;
      } catch (databaseError) {
        await deleteStoredFile(uploadedKey);
        throw databaseError;
      }
    } catch (pdfError) {
      console.error("Order slip PDF generation error:", pdfError);
    }

    res.status(201).json({
      success: true,
      message: orderSlipUrl
        ? "Order placed and order slip generated successfully."
        : "Order placed successfully, but the PDF could not be generated.",
      data: {
        order: {
          ...order,
          orderSlipUrl,
        },
      },
    });
  } catch (error) {
    if (error instanceof OrderServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("Create order error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create your order. Please try again.",
    });
  }
};

export const getMyOrders: RequestHandler = async (_req, res) => {
  try {
    const user = res.locals.user;

    const orders = await getStudentOrders(user.userId);

    res.status(200).json({
      success: true,
      count: orders.length,
      data: {
        orders,
      },
    });
  } catch (error) {
    console.error("Get student orders error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve your orders.",
    });
  }
};

// Download the PDF slip belonging to the logged-in student.
export const downloadOrderSlip: RequestHandler = async (req, res) => {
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

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId: user.userId,
      },
      select: {
        referenceNo: true,
        orderSlipUrl: true,
      },
    });

    if (!order) {
      res.status(404).json({
        success: false,
        message: "Order not found.",
      });
      return;
    }

    if (!order.orderSlipUrl) {
      res.status(404).json({
        success: false,
        message: "The PDF order slip is not available.",
      });
      return;
    }

    // New PDFs stored in Supabase Storage.
    if (order.orderSlipUrl.startsWith("order-slips/")) {
      const storedFile = await getStoredFile(order.orderSlipUrl);

      if (!storedFile.Body) {
        res.status(404).json({
          success: false,
          message: "The PDF file could not be found.",
        });
        return;
      }

      const pdfBuffer = Buffer.from(
        await storedFile.Body.transformToByteArray()
      );

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${order.referenceNo}.pdf"`
      );
      res.setHeader("Content-Length", pdfBuffer.length);
      res.setHeader("Cache-Control", "private, no-store");

      res.status(200).send(pdfBuffer);
      return;
    }

    // Legacy PDFs still stored on the local filesystem.
    const slipDirectory = path.resolve(
      process.cwd(),
      "uploads",
      "order-slips"
    );

    const filePath = path.resolve(
      process.cwd(),
      order.orderSlipUrl
    );

    if (!filePath.startsWith(slipDirectory + path.sep)) {
      res.status(400).json({
        success: false,
        message: "Invalid order slip location.",
      });
      return;
    }

    if (!fs.existsSync(filePath)) {
      res.status(404).json({
        success: false,
        message: "The PDF file could not be found.",
      });
      return;
    }

    res.download(
      filePath,
      `${order.referenceNo}.pdf`,
      (error) => {
        if (error) {
          console.error("PDF download error:", error);

          if (!res.headersSent) {
            res.status(500).json({
              success: false,
              message: "Unable to download the order slip.",
            });
          }
        }
      }
    );
  } catch (error) {
    console.error("Download order slip error:", error);

    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: "Unable to retrieve the PDF order slip.",
      });
    }
  }
};

export const getAllOrders: RequestHandler = async (_req, res) => {
  try {
    const orders = await getAllStaffOrders();

    res.status(200).json({
      success: true,
      count: orders.length,
      data: {
        orders,
      },
    });
  } catch (error) {
    console.error("Get all staff orders error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve orders.",
    });
  }
};

export const claimOrder: RequestHandler = async (req, res) => {
  try {
    const orderId = req.params.orderId;

    if (typeof orderId !== "string" || !orderId.trim()) {
      res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
      return;
    }

    const staff = res.locals.user;

    const result = await claimStaffOrder(
      orderId,
      staff.userId
    );

    res.status(200).json({
      success: true,
      message: "Order successfully marked as claimed.",
      data: {
        order: result,
      },
    });
  } catch (error) {
    if (error instanceof OrderServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("Claim order error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to claim this order. Please try again.",
    });
  }
};

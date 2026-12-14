
import type { RequestHandler } from "express";
import {
  createOrderSchema,
} from "../validators/order.validator.js";
import {
  createStudentOrder,
  getStudentOrders,
  OrderServiceError,
} from "../services/order.service.js";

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

    res.status(201).json({
      success: true,
      message: "Order placed successfully.",
      data: { order },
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

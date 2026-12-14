
import { Router } from "express";

import {
  authenticate,
  authorize,
} from "../middlewares/auth.middleware.js";

import {
  createOrder,
  getMyOrders,
  downloadOrderSlip,
} from "../controllers/order.controller.js";

const router = Router();

// Retrieve orders belonging to the logged-in student
router.get(
  "/my",
  authenticate,
  authorize("STUDENT"),
  getMyOrders
);

// Download or view the PDF slip for an order
router.get(
  "/:orderId/slip",
  authenticate,
  authorize("STUDENT"),
  downloadOrderSlip
);

// Create a new student order
router.post(
  "/",
  authenticate,
  authorize("STUDENT"),
  createOrder
);

export default router;

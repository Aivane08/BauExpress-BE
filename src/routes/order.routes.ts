
import { Router } from "express";
import {
  authenticate,
  authorize,
} from "../middlewares/auth.middleware.js";

import {
  createOrder,
  getMyOrders,
} from "../controllers/order.controller.js";

const router = Router();

// Retrieve orders belonging to the logged-in student
router.get(
  "/my",
  authenticate,
  authorize("STUDENT"),
  getMyOrders
);

// Create a new student order
router.post(
  "/",
  authenticate,
  authorize("STUDENT"),
  createOrder
);

export default router;

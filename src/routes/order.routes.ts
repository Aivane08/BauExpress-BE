
import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import { createOrder } from "../controllers/order.controller.js";

const router = Router();

router.post(
  "/",
  authenticate,
  authorize("STUDENT"),
  createOrder
);

export default router;


import { Router } from "express";

import {
  authenticate,
  authorize,
} from "../middlewares/auth.middleware.js";

import {
  createOrder,
  getMyOrders,
  downloadOrderSlip,
  getAllOrders,
  claimOrder,
} from "../controllers/order.controller.js";

import {
  uploadStudentPaymentSlip,
  handlePaymentUploadError,
  viewStaffPaymentSlip,
  viewStudentPaymentSlip,
  approveStaffPayment,
  rejectStaffPayment,
} from "../controllers/payment.controller.js";

import {
  uploadPaymentSlip,
} from "../middlewares/upload.middleware.js";


const router = Router();

router.get("/admin", authenticate, authorize("STAFF"), getAllOrders);

// Allow BAO staff to view uploaded student payment slips.
router.get(
  "/admin/:orderId/payment-slips/:submissionId",
  authenticate,
  authorize("STAFF"),
  viewStaffPaymentSlip
);

// BAO staff marks an approved order as claimed.
router.patch(
  "/admin/:orderId/claim",
  authenticate,
  authorize("STAFF"),
  claimOrder
);

// BAO staff approves a payment.
router.patch(
  "/admin/:orderId/approve-payment",
  authenticate,
  authorize("STAFF"),
  approveStaffPayment
);

// BAO staff rejects a payment slip.
router.patch(
  "/admin/:orderId/reject-payment",
  authenticate,
  authorize("STAFF"),
  rejectStaffPayment
);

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

// Upload a stamped payment slip
router.post(
  "/:orderId/payment-slip",
  authenticate,
  authorize("STUDENT"),
  uploadPaymentSlip.single("file"),
  handlePaymentUploadError,
  uploadStudentPaymentSlip
);

// Allow a student to view a payment slip belonging to their own order.
router.get(
  "/:orderId/payment-slips/:submissionId",
  authenticate,
  authorize("STUDENT"),
  viewStudentPaymentSlip
);

// Create a new student order
router.post(
  "/",
  authenticate,
  authorize("STUDENT"),
  createOrder
);

export default router;

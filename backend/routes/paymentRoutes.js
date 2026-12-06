
import express from "express";

import {
  createPayment,
  verifyPayment,
  getMyPayments,
} from "../controllers/paymentController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Create Razorpay Order
router.post("/", protect, createPayment);

// Verify Razorpay Payment
router.post("/verify", protect, verifyPayment);

// Get Logged-in User Payments
router.get("/my-payments", protect, getMyPayments);

export default router;

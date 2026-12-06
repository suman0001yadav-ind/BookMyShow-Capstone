
import express from "express";

import {
  createBooking,
  getMyBookings,
  getAllBookings,
  cancelBooking,
  getBookedSeats,
} from "../controllers/bookingController.js";

import {
  protect,
  adminOnly,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public route: Get booked seats for a show
router.get("/show/:showId/booked-seats", getBookedSeats);

// Admin route: Get all customer bookings
router.get("/admin/all", protect, adminOnly, getAllBookings);

// Protected user routes
router.post("/", protect, createBooking);
router.get("/my-bookings", protect, getMyBookings);
router.put("/:id/cancel", protect, cancelBooking);

export default router;

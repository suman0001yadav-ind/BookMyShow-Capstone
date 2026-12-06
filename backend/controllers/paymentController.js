
import mongoose from "mongoose";
import crypto from "crypto";
import Razorpay from "razorpay";

import Payment from "../models/Payment.js";
import Booking from "../models/Booking.js";
import { sendBookingConfirmationEmail } from "../services/emailService.js";

// CREATE RAZORPAY ORDER
export const createPayment = async (req, res) => {
  try {
    const { bookingId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid booking ID",
      });
    }

    if (
      !process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_") ||
      !process.env.RAZORPAY_KEY_SECRET
    ) {
      return res.status(500).json({
        success: false,
        message: "Razorpay Test Mode keys are not configured",
      });
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      user: req.user._id,
      bookingStatus: "pending",
      paymentStatus: "pending",
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Pending booking not found",
      });
    }

    const existingPayment = await Payment.findOne({
      booking: booking._id,
      paymentStatus: { $in: ["created", "success"] },
    });

    if (existingPayment) {
      return res.status(400).json({
        success: false,
        message: "Payment already exists for this booking",
      });
    }

    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    const amountInPaise = Math.round(booking.totalAmount * 100);

    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `booking_${booking._id}`,
    });

    const payment = await Payment.create({
      booking: booking._id,
      user: req.user._id,
      amount: booking.totalAmount,
      paymentMethod: "razorpay",
      razorpayOrderId: order.id,
      paymentStatus: "created",
    });

    return res.status(201).json({
      success: true,
      message: "Razorpay test order created successfully",
      keyId: process.env.RAZORPAY_KEY_ID,
      order,
      payment,
    });
  } catch (error) {
    console.error("Create Payment Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// VERIFY RAZORPAY PAYMENT
export const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment verification details are required",
      });
    }

    if (
      !process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_") ||
      !process.env.RAZORPAY_KEY_SECRET
    ) {
      return res.status(500).json({
        success: false,
        message: "Razorpay Test Mode keys are not configured",
      });
    }

    const payment = await Payment.findOne({
      razorpayOrderId: razorpay_order_id,
      user: req.user._id,
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment record not found",
      });
    }

    if (payment.paymentStatus === "success") {
      return res.status(400).json({
        success: false,
        message: "Payment has already been verified",
      });
    }

    // Verify Razorpay signature
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "hex");
    const receivedBuffer = Buffer.from(razorpay_signature, "hex");

    if (
      expectedBuffer.length !== receivedBuffer.length ||
      !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature",
      });
    }

    const booking = await Booking.findOne({
      _id: payment.booking,
      user: req.user._id,
      bookingStatus: "pending",
      paymentStatus: "pending",
    });

    if (!booking) {
      return res.status(400).json({
        success: false,
        message: "Booking cannot be confirmed",
      });
    }

    // Confirm booking
    booking.paymentStatus = "paid";
    booking.bookingStatus = "confirmed";
    await booking.save();

    // Update payment record
    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;
    payment.transactionId = razorpay_payment_id;
    payment.paymentStatus = "success";

    await payment.save();

    // Send booking confirmation email
    let emailSent = false;

    try {
      const bookingDetails = await Booking.findById(booking._id)
        .populate("user", "name email")
        .populate({
          path: "show",
          populate: [
            { path: "movie" },
            { path: "theatre" },
          ],
        });

      const user = bookingDetails?.user;
      const show = bookingDetails?.show;
      const movie = show?.movie;
      const theatre = show?.theatre;

      const recipientEmail = user?.email || req.user?.email;

      if (!recipientEmail) {
        throw new Error("User email address was not found");
      }

      // FIX: Show schema uses showDate, not date
      const showDate = show?.showDate
        ? new Date(show.showDate).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "long",
            year: "numeric",
            timeZone: "Asia/Kolkata",
          })
        : "Not available";

      const showTime =
        show?.startTime ||
        show?.time ||
        show?.showTime ||
        "Not available";

      await sendBookingConfirmationEmail({
        to: recipientEmail,
        name: user?.name || req.user?.name || "Customer",
        movieName: movie?.title || movie?.name || "Movie",
        theatreName: theatre?.name || "Theatre",
        showDate,
        showTime,
        seats: bookingDetails?.seats || [],
        totalAmount: bookingDetails?.totalAmount || 0,
        bookingId: bookingDetails?._id?.toString(),
      });

      emailSent = true;

      console.log(
        "Booking confirmation email sent:",
        recipientEmail
      );
    } catch (emailError) {
      console.error("Booking email error:", emailError.message);
    }

    return res.status(200).json({
      success: true,
      message: "Test payment verified and booking confirmed",
      emailSent,
      emailMessage: emailSent
        ? "Booking confirmation email sent"
        : "Booking confirmed, but email could not be sent",
      payment,
      booking,
    });
  } catch (error) {
    console.error("Verify Payment Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET MY PAYMENTS
export const getMyPayments = async (req, res) => {
  try {
    const payments = await Payment.find({
      user: req.user._id,
    })
      .populate(
        "booking",
        "seats numberOfTickets totalAmount bookingStatus"
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: payments.length,
      payments,
    });
  } catch (error) {
    console.error("Get Payments Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

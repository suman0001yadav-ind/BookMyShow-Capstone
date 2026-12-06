
import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Show from "../models/Show.js";
import bookingEmitter from "../events/bookingEvents.js";

// CREATE NEW BOOKING
export const createBooking = async (req, res) => {
  let seatsReserved = false;

  try {
    const { showId, seats } = req.body;

    if (
      !mongoose.Types.ObjectId.isValid(showId) ||
      !Array.isArray(seats) ||
      seats.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid showId and seats",
      });
    }

    if (
      seats.some((seat) => typeof seat !== "string" || !seat.trim()) ||
      new Set(seats).size !== seats.length
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid or duplicate seats selected",
      });
    }

    const show = await Show.findOne({
      _id: showId,
      isActive: true,
    });

    if (!show) {
      return res.status(404).json({
        success: false,
        message: "Active show not found",
      });
    }

    const numberOfTickets = seats.length;

    const existingBooking = await Booking.findOne({
      show: showId,
      bookingStatus: { $in: ["pending", "confirmed"] },
      seats: { $in: seats },
    });

    if (existingBooking) {
      return res.status(400).json({
        success: false,
        message: "One or more selected seats are already reserved",
      });
    }

    const updatedShow = await Show.findOneAndUpdate(
      {
        _id: showId,
        isActive: true,
        availableSeats: { $gte: numberOfTickets },
      },
      {
        $inc: { availableSeats: -numberOfTickets },
      },
      { new: true }
    );

    if (!updatedShow) {
      return res.status(400).json({
        success: false,
        message: "Not enough seats available",
      });
    }

    seatsReserved = true;

    const totalAmount = numberOfTickets * show.ticketPrice;

    const booking = await Booking.create({
      user: req.user._id,
      show: showId,
      seats,
      numberOfTickets,
      totalAmount,
      bookingStatus: "pending",
      paymentStatus: "pending",
    });

    bookingEmitter.emit("seatsUpdated", {
      showId: showId.toString(),
      availableSeats: updatedShow.availableSeats,
      action: "reserved",
      bookingId: booking._id.toString(),
    });

    return res.status(201).json({
      success: true,
      message: "Booking created successfully. Awaiting payment.",
      booking,
    });
  } catch (error) {
    if (
      seatsReserved &&
      mongoose.Types.ObjectId.isValid(req.body.showId) &&
      Array.isArray(req.body.seats)
    ) {
      await Show.findByIdAndUpdate(req.body.showId, {
        $inc: { availableSeats: req.body.seats.length },
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET BOOKED SEATS FOR A SHOW
export const getBookedSeats = async (req, res) => {
  try {
    const { showId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(showId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid show ID",
      });
    }

    const show = await Show.findOne({
      _id: showId,
      isActive: true,
    }).select("_id");

    if (!show) {
      return res.status(404).json({
        success: false,
        message: "Active show not found",
      });
    }

    const bookings = await Booking.find({
      show: showId,
      bookingStatus: { $in: ["pending", "confirmed"] },
    }).select("seats -_id");

    const bookedSeats = [
      ...new Set(bookings.flatMap((booking) => booking.seats)),
    ];

    return res.status(200).json({
      success: true,
      showId,
      count: bookedSeats.length,
      bookedSeats,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET LOGGED-IN USER BOOKINGS
export const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate({
        path: "show",
        populate: [
          { path: "movie", select: "title genre language duration" },
          { path: "theatre", select: "name location" },
        ],
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET ALL BOOKINGS (ADMIN ONLY)
export const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("user", "name email")
      .populate({
        path: "show",
        populate: [
          { path: "movie", select: "title genre language duration" },
          { path: "theatre", select: "name location" },
        ],
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// CANCEL PENDING BOOKING
export const cancelBooking = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID",
      });
    }

    const booking = await Booking.findOne({
      _id: req.params.id,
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

    const updatedBooking = await Booking.findOneAndUpdate(
      {
        _id: booking._id,
        bookingStatus: "pending",
        paymentStatus: "pending",
      },
      {
        bookingStatus: "cancelled",
      },
      { new: true }
    );

    if (!updatedBooking) {
      return res.status(400).json({
        success: false,
        message: "Booking could not be cancelled",
      });
    }

    const updatedShow = await Show.findByIdAndUpdate(
      booking.show,
      {
        $inc: { availableSeats: booking.numberOfTickets },
      },
      { new: true }
    );

    if (updatedShow) {
      bookingEmitter.emit("seatsUpdated", {
        showId: booking.show.toString(),
        availableSeats: updatedShow.availableSeats,
        action: "released",
        bookingId: booking._id.toString(),
      });
    }

    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      booking: updatedBooking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


import Show from "../models/Show.js";
import Movie from "../models/Movie.js";
import Theatre from "../models/Theatre.js";

// Add New Show
export const addShow = async (req, res) => {
  try {
    const {
      movie,
      theatre,
      screenNumber,
      showDate,
      startTime,
      endTime,
      ticketPrice,
      totalSeats,
      availableSeats,
    } = req.body;

    if (
      !movie ||
      !theatre ||
      !screenNumber ||
      !showDate ||
      !startTime ||
      !endTime ||
      !ticketPrice ||
      !totalSeats
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required show details",
      });
    }

    const movieExists = await Movie.findOne({
      _id: movie,
      isActive: true,
    });

    if (!movieExists) {
      return res.status(404).json({
        success: false,
        message: "Active movie not found",
      });
    }

    const theatreExists = await Theatre.findOne({
      _id: theatre,
      isActive: true,
    });

    if (!theatreExists) {
      return res.status(404).json({
        success: false,
        message: "Active theatre not found",
      });
    }

    if (screenNumber > theatreExists.screens) {
      return res.status(400).json({
        success: false,
        message: "Invalid screen number for this theatre",
      });
    }

    const show = await Show.create({
      movie,
      theatre,
      screenNumber,
      showDate,
      startTime,
      endTime,
      ticketPrice,
      totalSeats,
      availableSeats: availableSeats ?? totalSeats,
    });

    return res.status(201).json({
      success: true,
      message: "Show added successfully",
      show,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get All Active Shows
export const getAllShows = async (req, res) => {
  try {
    const shows = await Show.find({ isActive: true })
      .populate("movie", "title genre language duration rating")
      .populate("theatre", "name location screens")
      .sort({ showDate: 1 });

    return res.status(200).json({
      success: true,
      count: shows.length,
      shows,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Show By ID
export const getShowById = async (req, res) => {
  try {
    const show = await Show.findOne({
      _id: req.params.id,
      isActive: true,
    })
      .populate("movie", "title genre language duration rating")
      .populate("theatre", "name location screens");

    if (!show) {
      return res.status(404).json({
        success: false,
        message: "Show not found",
      });
    }

    return res.status(200).json({
      success: true,
      show,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update Show
export const updateShow = async (req, res) => {
  try {
    const show = await Show.findOneAndUpdate(
      { _id: req.params.id, isActive: true },
      req.body,
      { new: true, runValidators: true }
    );

    if (!show) {
      return res.status(404).json({
        success: false,
        message: "Show not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Show updated successfully",
      show,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete Show (Soft Delete)
export const deleteShow = async (req, res) => {
  try {
    const show = await Show.findOneAndUpdate(
      { _id: req.params.id, isActive: true },
      { isActive: false },
      { new: true }
    );

    if (!show) {
      return res.status(404).json({
        success: false,
        message: "Show not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Show deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

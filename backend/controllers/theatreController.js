
import Theatre from "../models/Theatre.js";

// ADD THEATRE (Admin only)
export const addTheatre = async (req, res) => {
  try {
    const { name, location, facilities, screens } = req.body;

    if (
      !name ||
      !location?.address ||
      !location?.city ||
      !location?.state ||
      !screens
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required theatre details",
      });
    }

    const theatre = await Theatre.create({
      name,
      location,
      facilities,
      screens,
    });

    return res.status(201).json({
      success: true,
      message: "Theatre added successfully",
      theatre,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET ALL THEATRES
export const getAllTheatres = async (req, res) => {
  try {
    const theatres = await Theatre.find({ isActive: true }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: theatres.length,
      theatres,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET THEATRE BY ID
export const getTheatreById = async (req, res) => {
  try {
    const theatre = await Theatre.findOne({
      _id: req.params.id,
      isActive: true,
    });

    if (!theatre) {
      return res.status(404).json({
        success: false,
        message: "Theatre not found",
      });
    }

    return res.status(200).json({
      success: true,
      theatre,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// UPDATE THEATRE (Admin only)
export const updateTheatre = async (req, res) => {
  try {
    const theatre = await Theatre.findOneAndUpdate(
      { _id: req.params.id, isActive: true },
      req.body,
      { new: true, runValidators: true }
    );

    if (!theatre) {
      return res.status(404).json({
        success: false,
        message: "Theatre not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Theatre updated successfully",
      theatre,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// DELETE THEATRE (Soft Delete)
export const deleteTheatre = async (req, res) => {
  try {
    const theatre = await Theatre.findOneAndUpdate(
      { _id: req.params.id, isActive: true },
      { isActive: false },
      { new: true }
    );

    if (!theatre) {
      return res.status(404).json({
        success: false,
        message: "Theatre not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Theatre deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

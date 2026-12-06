
import mongoose from "mongoose";
import Movie from "../models/Movie.js";

// Allowed movie fields
const allowedMovieFields = [
  "title",
  "description",
  "genre",
  "language",
  "duration",
  "releaseDate",
  "posterUrl",
  "rating",
];

// 1. ADD NEW MOVIE (Admin)
export const addMovie = async (req, res) => {
  try {
    const {
      title,
      description,
      genre,
      language,
      duration,
      releaseDate,
      posterUrl,
      rating,
    } = req.body;

    if (
      !title?.trim() ||
      !description?.trim() ||
      !genre ||
      !language?.trim() ||
      !duration ||
      !releaseDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required movie details",
      });
    }

    if (
      !Number.isFinite(Number(duration)) ||
      Number(duration) <= 0 ||
      Number.isNaN(new Date(releaseDate).getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid duration and release date",
      });
    }

    // Check duplicate movie with same title and release date
    const startDate = new Date(releaseDate);
    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);

    const existingMovie = await Movie.findOne({
      title: { $regex: `^${title.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
      releaseDate: {
        $gte: startDate,
        $lt: endDate,
      },
    });

    if (existingMovie) {
      return res.status(409).json({
        success: false,
        message: "This movie already exists",
      });
    }

    const movie = await Movie.create({
      title: title.trim(),
      description: description.trim(),
      genre,
      language: language.trim(),
      duration: Number(duration),
      releaseDate,
      posterUrl,
      rating,
    });

    return res.status(201).json({
      success: true,
      message: "Movie added successfully",
      movie,
    });
  } catch (error) {
    console.error("Add Movie Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 2. GET ALL ACTIVE MOVIES
export const getAllMovies = async (req, res) => {
  try {
    const movies = await Movie.find({
      isActive: true,
    }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: movies.length,
      movies,
    });
  } catch (error) {
    console.error("Get Movies Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 3. GET SINGLE MOVIE
export const getMovieById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid movie ID",
      });
    }

    const movie = await Movie.findOne({
      _id: id,
      isActive: true,
    });

    if (!movie) {
      return res.status(404).json({
        success: false,
        message: "Movie not found",
      });
    }

    return res.status(200).json({
      success: true,
      movie,
    });
  } catch (error) {
    console.error("Get Movie Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 4. UPDATE MOVIE (Admin)
export const updateMovie = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid movie ID",
      });
    }

    // Only allow approved movie fields
    const updateData = {};

    for (const field of allowedMovieFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid movie fields provided",
      });
    }

    if (
      updateData.duration !== undefined &&
      (!Number.isFinite(Number(updateData.duration)) ||
        Number(updateData.duration) <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid movie duration",
      });
    }

    if (
      updateData.releaseDate !== undefined &&
      Number.isNaN(new Date(updateData.releaseDate).getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid release date",
      });
    }

    if (updateData.title !== undefined) {
      updateData.title = updateData.title.trim();

      if (!updateData.title) {
        return res.status(400).json({
          success: false,
          message: "Movie title cannot be empty",
        });
      }
    }

    const movie = await Movie.findOneAndUpdate(
      {
        _id: id,
        isActive: true,
      },
      updateData,
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!movie) {
      return res.status(404).json({
        success: false,
        message: "Active movie not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Movie updated successfully",
      movie,
    });
  } catch (error) {
    console.error("Update Movie Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 5. DELETE MOVIE (Admin - Soft Delete)
export const deleteMovie = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid movie ID",
      });
    }

    const movie = await Movie.findOneAndUpdate(
      {
        _id: id,
        isActive: true,
      },
      {
        $set: { isActive: false },
      },
      {
        returnDocument: "after",
      }
    );

    if (!movie) {
      return res.status(404).json({
        success: false,
        message: "Active movie not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Movie deleted successfully",
    });
  } catch (error) {
    console.error("Delete Movie Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

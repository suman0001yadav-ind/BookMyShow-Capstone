
import mongoose from "mongoose";

const movieSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    genre: {
      type: [String],
      required: true,
      validate: {
        validator: (genres) =>
          Array.isArray(genres) &&
          genres.length > 0 &&
          genres.every((genre) => genre.trim().length > 0),
        message: "At least one valid movie genre is required",
      },
    },

    language: {
      type: String,
      required: true,
      trim: true,
    },

    duration: {
      type: Number,
      required: true,
      min: 1,
    },

    releaseDate: {
      type: Date,
      required: true,
    },

    posterUrl: {
      type: String,
      default: "",
      trim: true,
    },

    rating: {
      type: Number,
      min: 0,
      max: 10,
      default: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index for active movie listings
movieSchema.index({
  isActive: 1,
  createdAt: -1,
});

const Movie = mongoose.model("Movie", movieSchema);

export default Movie;

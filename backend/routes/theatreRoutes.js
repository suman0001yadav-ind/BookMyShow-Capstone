
import express from "express";

import {
  addTheatre,
  getAllTheatres,
  getTheatreById,
  updateTheatre,
  deleteTheatre,
} from "../controllers/theatreController.js";

import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public routes
router.get("/", getAllTheatres);
router.get("/:id", getTheatreById);

// Admin-only routes
router.post("/", protect, adminOnly, addTheatre);
router.put("/:id", protect, adminOnly, updateTheatre);
router.delete("/:id", protect, adminOnly, deleteTheatre);

export default router;

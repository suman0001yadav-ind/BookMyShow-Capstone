
import express from "express";

import {
  addShow,
  getAllShows,
  getShowById,
  updateShow,
  deleteShow,
} from "../controllers/showController.js";

import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get All Shows
router.get("/", getAllShows);

// Get Show By ID
router.get("/:id", getShowById);

// Add New Show (Admin Only)
router.post("/", protect, adminOnly, addShow);

// Update Show (Admin Only)
router.put("/:id", protect, adminOnly, updateShow);

// Delete Show (Admin Only)
router.delete("/:id", protect, adminOnly, deleteShow);

export default router;

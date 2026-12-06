import express from "express";

import {
  registerUser,
  loginUser,
  githubLogin,
  githubLoginCallback,
  getGitHubSession,
} from "../controllers/authController.js";

const router = express.Router();

// Normal authentication
router.post("/register", registerUser);
router.post("/login", loginUser);

// GitHub OAuth
router.get("/github", githubLogin);
router.get("/github/callback", githubLoginCallback);
router.get("/github/session", getGitHubSession);

export default router;
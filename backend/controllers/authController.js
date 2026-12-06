import User from "../models/User.js";
import jwt from "jsonwebtoken";
import { randomBytes } from "crypto";

/* =========================
   JWT TOKEN
========================= */

const generateToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

/* =========================
   REGISTER USER
========================= */

export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide name, email and password.",
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User already exists with this email.",
      });
    }

    const user = await User.create({
      name,
      email,
      password,
    });

    const token = generateToken(user._id);

    return res.status(201).json({
      success: true,
      message: "Registration successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Register Error:", error);

    return res.status(500).json({
      success: false,
      message: "Registration failed.",
    });
  }
};

/* =========================
   LOGIN USER
========================= */

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and password.",
      });
    }

    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed.",
    });
  }
};

/* =========================
   GITHUB COOKIE SETTINGS
========================= */

const isProduction = process.env.NODE_ENV === "production";

const stateCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
  maxAge: 10 * 60 * 1000,
  path: "/api/auth/github/callback",
};

const sessionCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
  maxAge: 2 * 60 * 1000,
  path: "/api/auth/github/session",
};

/* =========================
   START GITHUB LOGIN
========================= */

export const githubLogin = (req, res) => {
  try {
    const clientId = process.env.GITHUB_CLIENT_ID;

    if (!clientId || !process.env.GITHUB_CLIENT_SECRET) {
      return res.status(500).send("GitHub OAuth credentials are missing.");
    }

    const state = randomBytes(32).toString("hex");

    res.cookie("github_oauth_state", state, stateCookieOptions);

    const callbackUrl =
      process.env.GITHUB_CALLBACK_URL ||
      "http://localhost:5000/api/auth/github/callback";

    const githubUrl = new URL(
      "https://github.com/login/oauth/authorize"
    );

    githubUrl.searchParams.set("client_id", clientId);
    githubUrl.searchParams.set("redirect_uri", callbackUrl);
    githubUrl.searchParams.set("scope", "read:user user:email");
    githubUrl.searchParams.set("state", state);

    return res.redirect(githubUrl.toString());
  } catch (error) {
    console.error("GitHub Login Error:", error);
    return res.status(500).send("Unable to start GitHub login.");
  }
};

/* =========================
   GITHUB CALLBACK
========================= */

export const githubLoginCallback = async (req, res) => {
  const clientOrigin =
    process.env.CLIENT_ORIGIN || "http://localhost:5173";

  const redirectWithError = (reason) => {
    return res.redirect(
      `${clientOrigin}/?github=error&reason=${encodeURIComponent(reason)}`
    );
  };

  try {
    const { code, state } = req.query;
    const savedState = req.cookies?.github_oauth_state;

    res.clearCookie("github_oauth_state", {
      ...stateCookieOptions,
      maxAge: undefined,
    });

    // Verify OAuth state to protect against CSRF.
    if (!state || !savedState || state !== savedState) {
      return redirectWithError("Invalid OAuth state. Please try again.");
    }

    if (!code) {
      return redirectWithError("GitHub authorization was not completed.");
    }

    // Exchange authorization code for GitHub access token.
    const tokenResponse = await fetch(
      "https://github.com/login/oauth/access_token",
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          client_id: process.env.GITHUB_CLIENT_ID,
          client_secret: process.env.GITHUB_CLIENT_SECRET,
          code,
          redirect_uri:
            process.env.GITHUB_CALLBACK_URL ||
            "http://localhost:5000/api/auth/github/callback",
        }),
      }
    );

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok || tokenData.error || !tokenData.access_token) {
      console.error("GitHub Token Error:", tokenData);
      return redirectWithError("Could not verify your GitHub account.");
    }

    const accessToken = tokenData.access_token;

    // Fetch GitHub profile.
    const profileResponse = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "BookMyShow-Capstone",
      },
    });

    if (!profileResponse.ok) {
      return redirectWithError("Could not retrieve your GitHub profile.");
    }

    const profile = await profileResponse.json();

    // Fetch verified email addresses.
    const emailResponse = await fetch("https://api.github.com/user/emails", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "BookMyShow-Capstone",
      },
    });

    if (!emailResponse.ok) {
      return redirectWithError("Could not retrieve your verified GitHub email.");
    }

    const emails = await emailResponse.json();

    const verifiedEmail = emails.find(
      (item) => item.primary && item.verified
    ) || emails.find((item) => item.verified);

    if (!verifiedEmail?.email) {
      return redirectWithError(
        "Your GitHub account does not have a verified email address."
      );
    }

    const githubId = String(profile.id);
    const email = verifiedEmail.email.toLowerCase();

    // Find an existing GitHub account first.
    let user = await User.findOne({ githubId });

    if (!user) {
      // Link an existing account only when GitHub provides a verified email.
      user = await User.findOne({ email });

      if (user) {
        if (user.githubId && user.githubId !== githubId) {
          return redirectWithError(
            "This email is already linked to another GitHub account."
          );
        }

        user.githubId = githubId;

        if (!user.password) {
          user.authProvider = "github";
        }

        await user.save();
      } else {
        user = await User.create({
          name: profile.name || profile.login || "GitHub User",
          email,
          githubId,
          authProvider: "github",
        });
      }
    }

    const token = generateToken(user._id);

    // Keep JWT in an HTTP-only cookie, not in the redirect URL.
    res.cookie(
      "github_oauth_token",
      token,
      sessionCookieOptions
    );

    return res.redirect(`${clientOrigin}/?github=success`);
  } catch (error) {
    console.error("GitHub Callback Error:", error);
    return redirectWithError("GitHub login failed. Please try again.");
  }
};

/* =========================
   GET GITHUB LOGIN SESSION
========================= */

export const getGitHubSession = async (req, res) => {
  try {
    const token = req.cookies?.github_oauth_token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "GitHub session not found.",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    res.clearCookie("github_oauth_token", {
      ...sessionCookieOptions,
      maxAge: undefined,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "GitHub login successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.clearCookie("github_oauth_token", {
      ...sessionCookieOptions,
      maxAge: undefined,
    });

    console.error("GitHub Session Error:", error);

    return res.status(401).json({
      success: false,
      message: "GitHub session is invalid or expired.",
    });
  }
};
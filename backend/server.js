
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { createServer } from "http";
import { Server } from "socket.io";

import connectDB from "./config/db.js";

import authRoutes from "./routes/authRoutes.js";
import movieRoutes from "./routes/movieRoutes.js";
import theatreRoutes from "./routes/theatreRoutes.js";
import showRoutes from "./routes/showRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";

import bookingEmitter from "./events/bookingEvents.js";

dotenv.config();

const app = express();
const httpServer = createServer(app);

const PORT = process.env.PORT || 5000;

// =====================================
// ALLOWED FRONTEND ORIGINS
// =====================================

const CLIENT_ORIGINS = (
  process.env.CLIENT_ORIGINS ||
  process.env.CLIENT_ORIGIN ||
  "http://localhost:5173"
)
  .split(",")
  .map((url) => url.trim().replace(/\/$/, ""))
  .filter(Boolean);

console.log("Configured Frontend Origins:", CLIENT_ORIGINS);

// =====================================
// CORS CONFIGURATION
// =====================================

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests without Origin header
    if (!origin || CLIENT_ORIGINS.includes(origin)) {
      return callback(null, true);
    }

    console.log("Blocked CORS Origin:", origin);

    return callback(new Error("Not allowed by CORS"));
  },

  methods: [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS",
  ],

  allowedHeaders: [
    "Content-Type",
    "Authorization",
  ],

  credentials: true,

  optionsSuccessStatus: 204,
};

// =====================================
// SOCKET.IO CONFIGURATION
// =====================================

const io = new Server(httpServer, {
  cors: corsOptions,
});

app.set("io", io);

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("disconnect", (reason) => {
    console.log("User disconnected:", socket.id, reason);
  });
});

// =====================================
// EVENT EMITTER + SOCKET.IO
// =====================================

bookingEmitter.on("seatsUpdated", (data) => {
  console.log("Seats Updated Event:", data);

  io.emit("seatsUpdated", data);
});

// =====================================
// SECURITY MIDDLEWARE
// =====================================

app.use(helmet());

// CORS middleware handles preflight OPTIONS requests
app.use(cors(corsOptions));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// =====================================
// RATE LIMITER
// =====================================

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use("/api", limiter);

// =====================================
// API ROUTES
// =====================================

app.use("/api/auth", authRoutes);
app.use("/api/movies", movieRoutes);
app.use("/api/theatres", theatreRoutes);
app.use("/api/shows", showRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/payments", paymentRoutes);

// =====================================
// HOME ROUTE
// =====================================

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to Book My Show API!",
  });
});

// =====================================
// HEALTH CHECK
// =====================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Book My Show backend is running!",
    database: "Connected",
    socketIO: "Enabled",
    eventEmitter: "Enabled",
    timestamp: new Date(),
  });
});

// =====================================
// 404 HANDLER
// =====================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

// =====================================
// ERROR HANDLER
// =====================================

app.use((err, req, res, next) => {
  console.error("Server Error:", err.message);

  if (err.message === "Not allowed by CORS") {
    return res.status(403).json({
      success: false,
      message: "CORS blocked this request.",
    });
  }

  res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
});

// =====================================
// SERVER START
// =====================================

const startServer = async () => {
  try {
    await connectDB();

    httpServer.listen(PORT, () => {
      console.log("=================================");
      console.log("Book My Show Backend Started");
      console.log(`Server running on port: ${PORT}`);
      console.log("Allowed Frontend Origins:", CLIENT_ORIGINS);
      console.log("Socket.IO: Enabled");
      console.log("EventEmitter: Enabled");
      console.log("=================================");
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();

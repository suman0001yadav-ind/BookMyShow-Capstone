
import { Server } from "socket.io";
import bookingEvents from "../events/bookingEvents.js";

export const initializeSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // Bridge EventEmitter events to Socket.IO clients
  bookingEvents.on("seatsUpdated", (data) => {
    io.to(`show:${data.showId}`).emit("seatsUpdated", data);
  });

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    // Join a particular show's room
    socket.on("joinShow", (showId) => {
      if (
        typeof showId === "string" &&
        /^[a-f\d]{24}$/i.test(showId)
      ) {
        socket.join(`show:${showId}`);
        console.log(`Client joined show: ${showId}`);
      }
    });

    // Leave a particular show's room
    socket.on("leaveShow", (showId) => {
      if (
        typeof showId === "string" &&
        /^[a-f\d]{24}$/i.test(showId)
      ) {
        socket.leave(`show:${showId}`);
      }
    });

    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
    });
  });

  return io;
};

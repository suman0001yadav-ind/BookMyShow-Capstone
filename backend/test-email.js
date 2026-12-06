
import "dotenv/config";

import { sendBookingConfirmationEmail } from "./services/emailService.js";

try {
  await sendBookingConfirmationEmail({
    to: process.env.GMAIL_USER,
    name: "Test User",
    movieName: "Email Test",
    theatreName: "Test Theatre",
    showDate: "05 Dec 2026",
    showTime: "2:00 PM",
    seats: ["A1"],
    totalAmount: 0,
    bookingId: "EMAIL-TEST",
  });

  console.log("Test email sent successfully!");
} catch (error) {
  console.error("EMAIL TEST FAILED:", error.message);
}

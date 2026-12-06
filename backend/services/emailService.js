
import nodemailer from "nodemailer";

// Escape dynamic values before inserting them into HTML
const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);

export const sendBookingConfirmationEmail = async ({
  to,
  name,
  movieName,
  theatreName,
  showDate,
  showTime,
  seats,
  totalAmount,
  bookingId,
}) => {
  // Read environment variables when email is actually sent
  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");

  console.log("GMAIL CONFIG CHECK:", {
    userConfigured: Boolean(gmailUser),
    passwordConfigured: Boolean(gmailPassword),
  });

  if (!gmailUser || !gmailPassword) {
    throw new Error("Gmail environment variables are missing or empty");
  }

  // Create transporter at send time
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: gmailUser,
      pass: gmailPassword,
    },
  });

  const safeName = escapeHtml(name || "Customer");
  const safeMovie = escapeHtml(movieName || "Not available");
  const safeTheatre = escapeHtml(theatreName || "Not available");
  const safeDate = escapeHtml(showDate || "Not available");
  const safeTime = escapeHtml(showTime || "Not available");
  const safeSeats = escapeHtml(
    Array.isArray(seats) ? seats.join(", ") : seats
  );

  const mailOptions = {
    from: `"BookMyShow" <${gmailUser}>`,
    to,
    subject: "Your Movie Ticket Booking is Confirmed!",
    text: `
Hello ${name || "Customer"},

Your booking has been confirmed!

Movie: ${movieName}
Theatre: ${theatreName}
Date: ${showDate}
Time: ${showTime}
Seats: ${Array.isArray(seats) ? seats.join(", ") : seats}
Total Amount: ₹${totalAmount}
Booking ID: ${bookingId}

Thank you for booking with BookMyShow!
    `,
    html: `
      <div style="font-family: Arial; max-width: 600px; margin: auto; padding: 24px;">
        <h2 style="color: #e11d48;">BookMyShow</h2>
        <h3>Booking Confirmed!</h3>
        <p>Hello ${safeName},</p>
        <p>Your movie booking has been successfully confirmed.</p>
        <hr />
        <p><b>Movie:</b> ${safeMovie}</p>
        <p><b>Theatre:</b> ${safeTheatre}</p>
        <p><b>Date:</b> ${safeDate}</p>
        <p><b>Time:</b> ${safeTime}</p>
        <p><b>Seats:</b> ${safeSeats}</p>
        <p><b>Total Amount:</b> ₹${escapeHtml(totalAmount)}</p>
        <p><b>Booking ID:</b> ${escapeHtml(bookingId)}</p>
        <hr />
        <p>Thank you for booking with BookMyShow!</p>
      </div>
    `,
  };

  const result = await transporter.sendMail(mailOptions);

  console.log("BOOKING EMAIL SENT:", result.messageId);

  return result;
};

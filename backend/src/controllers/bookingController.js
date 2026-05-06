const pool = require("../config/db");
const { findUserById } = require("../models/userModel");
const {
  createBooking,
  getBookingForCancellation,
  getEventForBooking,
  reduceEventSeats,
  restoreEventSeats,
  cancelBookingById,
  getBookingsByUser,
  getAllBookings,
  getAllBookingsForExport
} = require("../models/bookingModel");
const notificationModel = require("../models/notificationModel");
const OTPVerification = require("../models/otpModel");
const { parsePagination, createPaginationMeta } = require("../utils/pagination");
const { sendBookingConfirmation } = require("../services/emailService");

function detectCardBrand(cardNumber) {
  if (/^4/.test(cardNumber)) return "Visa";
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(cardNumber)) return "Mastercard";
  if (/^3[47]/.test(cardNumber)) return "American Express";
  if (/^6(?:011|5)/.test(cardNumber)) return "Discover";
  if (/^35/.test(cardNumber)) return "JCB";
  if (/^30[0-5]|^36|^38/.test(cardNumber)) return "Diners Club";
  return "Card";
}

function maskUpiId(upiId) {
  const [handle, provider] = String(upiId || "").split("@");
  if (!handle || !provider) return "";
  if (handle.length <= 2) return `${handle[0] || "*"}*@${provider}`;
  return `${handle.slice(0, 2)}${"*".repeat(Math.max(1, handle.length - 2))}@${provider}`;
}

async function createTicketBooking(req, res, next) {
  let connection;
  try {
    connection = await pool.getConnection();
    const {
      eventId,
      ticketsCount,
      paymentMethod,
      cardHolderName,
      cardNumber,
      upiId,
      otpId
    } = req.body;
    const userId = req.user.id;
    const user = await findUserById(userId);
    const otpRecord = await OTPVerification.findById(otpId);

    if (
      !otpRecord ||
      otpRecord.user_id !== userId ||
      otpRecord.email !== user.email ||
      otpRecord.purpose !== "payment" ||
      !otpRecord.is_used
    ) {
      return res.status(400).json({
        success: false,
        message: "Please verify the payment OTP before booking"
      });
    }

    const normalizedPaymentMethod = String(paymentMethod || "").trim().toLowerCase();
    const cardLast4 =
      normalizedPaymentMethod === "card"
        ? cardNumber.slice(-4)
        : String(upiId || "")
            .replace(/[^a-zA-Z0-9]/g, "")
            .slice(-4)
            .padStart(4, "*")
            .slice(-4);
    const cardBrand = normalizedPaymentMethod === "card" ? detectCardBrand(cardNumber) : "UPI";
    const maskedUpiId = normalizedPaymentMethod === "upi" ? maskUpiId(upiId) : null;

    await connection.beginTransaction();

    // Row locking prevents race conditions and overbooking.
    const event = await getEventForBooking(connection, eventId);
    if (!event) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }

    if (event.seats < ticketsCount) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: `Only ${event.seats} seats available`
      });
    }

    const bookingId = await createBooking(connection, {
      userId,
      eventId,
      ticketsCount,
      paymentMethod: normalizedPaymentMethod,
      upiId: normalizedPaymentMethod === "upi" ? upiId : null,
      cardHolderName,
      cardLast4,
      cardBrand,
      paymentStatus: "paid"
    });
    await reduceEventSeats(connection, eventId, ticketsCount);

    await connection.commit();

    try {
      await sendBookingConfirmation(user, event, ticketsCount);
    } catch (emailError) {
      console.warn("Booking created, but email failed:", emailError.message);
    }

    // Create notification for user
    try {
      await notificationModel.createNotification(
        userId,
        "booking_confirmed",
        "Booking Confirmed",
        `Your booking for "${event.title}" on ${new Date(event.date).toLocaleDateString()} has been confirmed with ${ticketsCount} ticket(s).`,
        eventId,
        bookingId
      );

      // Emit real-time notification via WebSocket
      const io = req.app.locals.io;
      if (io) {
        io.to(`user_${userId}`).emit("notification", {
          type: "booking_confirmed",
          title: "Booking Confirmed",
          message: `Your booking for "${event.title}" has been confirmed`,
          bookingId,
          eventId
        });
      }
    } catch (notifError) {
      console.warn("Notification failed:", notifError.message);
    }

    return res.status(201).json({
      success: true,
      message: "Booking confirmed",
      data: {
        bookingId,
        eventId,
        ticketsCount,
        remainingSeats: event.seats - ticketsCount,
        paymentMethod: normalizedPaymentMethod,
        paymentStatus: "paid",
        cardHolderName,
        cardBrand,
        cardLast4,
        upiId: maskedUpiId
      }
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    return next(error);
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

async function listMyBookings(req, res, next) {
  try {
    const bookings = await getBookingsByUser(req.user.id);
    return res.json({
      success: true,
      data: bookings
    });
  } catch (error) {
    return next(error);
  }
}

async function listAllBookings(req, res, next) {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const { sortBy, order } = req.query;

    const result = await getAllBookings({
      page,
      limit,
      offset,
      sortBy,
      order
    });

    return res.json({
      success: true,
      data: result.rows,
      pagination: createPaginationMeta(result.total, page, limit)
    });
  } catch (error) {
    return next(error);
  }
}

async function cancelMyBooking(req, res, next) {
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const booking = await getBookingForCancellation(connection, req.params.id, req.user.id);
    if (!booking) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Booking not found"
      });
    }

    if (booking.status === "cancelled") {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: "Booking is already cancelled"
      });
    }

    await cancelBookingById(connection, booking.id);
    await restoreEventSeats(connection, booking.event_id, booking.tickets_count);
    await connection.commit();

    return res.json({
      success: true,
      message: "Booking cancelled and seats restored"
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    return next(error);
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

function escapeCsvValue(value) {
  if (value === null || value === undefined) return "";
  const stringValue = String(value);
  if (/[",\n\r]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
}

async function exportBookingsCsv(req, res, next) {
  try {
    const bookings = await getAllBookingsForExport();
    const headers = [
      "Booking ID",
      "User",
      "Email",
      "Event",
      "Category",
      "Event Date",
      "Venue",
      "Tickets",
      "Payment Method",
      "Payment Status",
      "Booking Status",
      "Booked At",
      "Cancelled At"
    ];

    const rows = bookings.map((booking) => [
      booking.id,
      booking.user_name,
      booking.user_email,
      booking.event_title,
      booking.event_category,
      booking.event_date,
      booking.event_venue,
      booking.tickets_count,
      booking.payment_method,
      booking.payment_status,
      booking.status,
      booking.created_at,
      booking.cancelled_at || ""
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsvValue).join(","))
      .join("\n");

    res.header("Content-Type", "text/csv");
    res.attachment("event-bookings.csv");
    return res.send(csv);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createTicketBooking,
  listMyBookings,
  listAllBookings,
  cancelMyBooking,
  exportBookingsCsv
};

const pool = require("../config/db");

const BOOKING_SORTABLE_COLUMNS = ["created_at", "tickets_count"];

function getSafeSortOptions(sortBy, order) {
  const safeSortBy = BOOKING_SORTABLE_COLUMNS.includes(sortBy) ? sortBy : "created_at";
  const safeOrder = String(order || "desc").toLowerCase() === "asc" ? "ASC" : "DESC";
  return { safeSortBy, safeOrder };
}

async function createBooking(connection, booking) {
  const {
    userId,
    eventId,
    ticketsCount,
    paymentMethod,
    upiId,
    cardHolderName,
    cardLast4,
    cardBrand,
    paymentStatus
  } = booking;
  const [result] = await connection.query(
    `
      INSERT INTO bookings (
        user_id,
        event_id,
        tickets_count,
        payment_method,
        upi_id,
        card_holder_name,
        card_last4,
        card_brand,
        payment_status
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [userId, eventId, ticketsCount, paymentMethod, upiId || null, cardHolderName, cardLast4, cardBrand, paymentStatus]
  );
  return result.insertId;
}

async function getBookingForCancellation(connection, bookingId, userId) {
  const [rows] = await connection.query(
    `
      SELECT b.id, b.user_id, b.event_id, b.tickets_count, b.status, e.date AS event_date
      FROM bookings b
      INNER JOIN events e ON e.id = b.event_id
      WHERE b.id = ? AND b.user_id = ?
      FOR UPDATE
    `,
    [bookingId, userId]
  );
  return rows[0] || null;
}

async function getEventForBooking(connection, eventId) {
  const [rows] = await connection.query(
    "SELECT id, title, date, venue, seats FROM events WHERE id = ? FOR UPDATE",
    [eventId]
  );
  return rows[0] || null;
}

async function reduceEventSeats(connection, eventId, ticketsCount) {
  await connection.query("UPDATE events SET seats = seats - ? WHERE id = ?", [ticketsCount, eventId]);
}

async function restoreEventSeats(connection, eventId, ticketsCount) {
  await connection.query("UPDATE events SET seats = seats + ? WHERE id = ?", [ticketsCount, eventId]);
}

async function cancelBookingById(connection, bookingId) {
  await connection.query(
    "UPDATE bookings SET status = 'cancelled', payment_status = 'refunded', cancelled_at = NOW() WHERE id = ?",
    [bookingId]
  );
}

async function getBookingsByUser(userId) {
  const [rows] = await pool.query(
    `
      SELECT
        b.id,
        b.tickets_count,
        b.payment_method,
        b.upi_id,
        b.card_holder_name,
        b.card_last4,
        b.card_brand,
        b.payment_status,
        b.status,
        b.cancelled_at,
        b.created_at,
        e.id AS event_id,
        e.title AS event_title,
        e.date AS event_date,
        e.venue AS event_venue,
        e.image_url AS event_image_url
      FROM bookings b
      INNER JOIN events e ON e.id = b.event_id
      WHERE b.user_id = ?
      ORDER BY b.created_at DESC
    `,
    [userId]
  );

  return rows;
}

async function getAllBookings({ page, limit, offset, sortBy, order }) {
  const [countRows] = await pool.query("SELECT COUNT(*) AS total FROM bookings");
  const total = countRows[0].total;
  const { safeSortBy, safeOrder } = getSafeSortOptions(sortBy, order);

  const [rows] = await pool.query(
    `
      SELECT
        b.id,
        b.tickets_count,
        b.payment_method,
        b.upi_id,
        b.card_holder_name,
        b.card_last4,
        b.card_brand,
        b.payment_status,
        b.status,
        b.cancelled_at,
        b.created_at,
        u.id AS user_id,
        u.name AS user_name,
        u.email AS user_email,
        e.id AS event_id,
        e.title AS event_title,
        e.date AS event_date,
        e.venue AS event_venue
      FROM bookings b
      INNER JOIN users u ON u.id = b.user_id
      INNER JOIN events e ON e.id = b.event_id
      ORDER BY b.${safeSortBy} ${safeOrder}
      LIMIT ? OFFSET ?
    `,
    [limit, offset]
  );

  return { rows, total, page, limit };
}

async function getAllBookingsForExport() {
  const [rows] = await pool.query(
    `
      SELECT
        b.id,
        b.tickets_count,
        b.payment_method,
        b.card_brand,
        b.card_last4,
        b.payment_status,
        b.status,
        b.created_at,
        b.cancelled_at,
        u.name AS user_name,
        u.email AS user_email,
        e.title AS event_title,
        e.category AS event_category,
        e.date AS event_date,
        e.venue AS event_venue
      FROM bookings b
      INNER JOIN users u ON u.id = b.user_id
      INNER JOIN events e ON e.id = b.event_id
      ORDER BY b.created_at DESC
    `
  );

  return rows;
}

async function findByIdWithDetails(bookingId) {
  const [rows] = await pool.query(
    `
      SELECT
        b.id,
        b.user_id,
        b.event_id,
        b.tickets_count,
        b.payment_method,
        b.upi_id,
        b.card_holder_name,
        b.card_last4,
        b.card_brand,
        b.payment_status,
        b.status,
        b.cancelled_at,
        b.created_at,
        u.name AS user_name,
        u.email AS user_email,
        e.title AS event_title,
        e.date AS event_date,
        e.venue AS event_venue,
        e.category AS event_category
      FROM bookings b
      INNER JOIN users u ON u.id = b.user_id
      INNER JOIN events e ON e.id = b.event_id
      WHERE b.id = ?
    `,
    [bookingId]
  );

  return rows[0] || null;
}

module.exports = {
  createBooking,
  getBookingForCancellation,
  getEventForBooking,
  reduceEventSeats,
  restoreEventSeats,
  cancelBookingById,
  getBookingsByUser,
  getAllBookings,
  getAllBookingsForExport,
  findByIdWithDetails
};

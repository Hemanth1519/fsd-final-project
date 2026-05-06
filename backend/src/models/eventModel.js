const pool = require("../config/db");

const EVENT_SORTABLE_COLUMNS = ["date", "title", "venue", "seats", "category", "created_at"];

function getSafeSortOptions(sortBy, order) {
  const safeSortBy = EVENT_SORTABLE_COLUMNS.includes(sortBy) ? sortBy : "date";
  const safeOrder = String(order || "asc").toLowerCase() === "desc" ? "DESC" : "ASC";
  return { safeSortBy, safeOrder };
}

async function getEvents(filters) {
  const {
    search,
    venue,
    category,
    dateFrom,
    dateTo,
    page,
    limit,
    offset,
    sortBy,
    order
  } = filters;
  const where = [];
  const values = [];

  if (search) {
    where.push("(title LIKE ? OR description LIKE ?)");
    values.push(`%${search}%`, `%${search}%`);
  }

  if (venue) {
    where.push("venue LIKE ?");
    values.push(`%${venue}%`);
  }

  if (category) {
    where.push("category = ?");
    values.push(category);
  }

  if (dateFrom) {
    where.push("date >= ?");
    values.push(dateFrom);
  }

  if (dateTo) {
    where.push("date <= ?");
    values.push(dateTo);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const { safeSortBy, safeOrder } = getSafeSortOptions(sortBy, order);

  const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM events ${whereSql}`, values);
  const total = countRows[0].total;

  const [rows] = await pool.query(
    `
        SELECT id, title, description, category, date, venue, seats, image_url, created_at, updated_at
      FROM events
      ${whereSql}
      ORDER BY ${safeSortBy} ${safeOrder}
      LIMIT ? OFFSET ?
    `,
    [...values, limit, offset]
  );

  return { rows, total, page, limit };
}

async function getEventById(id) {
  const [rows] = await pool.query("SELECT * FROM events WHERE id = ?", [id]);
  return rows[0] || null;
}

async function createEvent({ title, description, category, date, venue, seats, imageUrl }) {
  const [result] = await pool.query(
    `
      INSERT INTO events (title, description, category, date, venue, seats, image_url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    [title, description, category, date, venue, seats, imageUrl || null]
  );

  return getEventById(result.insertId);
}

async function updateEvent(id, { title, description, category, date, venue, seats, imageUrl }) {
  await pool.query(
    `
      UPDATE events
      SET title = ?, description = ?, category = ?, date = ?, venue = ?, seats = ?, image_url = ?, updated_at = NOW()
      WHERE id = ?
    `,
    [title, description, category, date, venue, seats, imageUrl || null, id]
  );

  return getEventById(id);
}

async function deleteEvent(id) {
  const [result] = await pool.query("DELETE FROM events WHERE id = ?", [id]);
  return result.affectedRows > 0;
}

module.exports = {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent
};

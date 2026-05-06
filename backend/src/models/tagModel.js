const pool = require("../config/db");

async function ensureTagTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS tags (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL UNIQUE,
      color VARCHAR(7) DEFAULT '#007bff',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS event_tags (
      event_id INT NOT NULL,
      tag_id INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (event_id, tag_id),
      CONSTRAINT fk_event_tags_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
      CONSTRAINT fk_event_tags_tag FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    INSERT IGNORE INTO tags (name, color) VALUES
      ('Webinar', '#3498db'),
      ('Workshop', '#e74c3c'),
      ('Seminar', '#2ecc71'),
      ('Conference', '#f39c12'),
      ('Networking', '#9b59b6'),
      ('Training', '#1abc9c')
  `);
}

// Get all tags
async function getAllTags() {
  const query = `
    SELECT id, name, color, created_at
    FROM tags
    ORDER BY name
  `;
  
  const [tags] = await pool.query(query);
  return tags;
}

// Get tag by ID
async function getTagById(tagId) {
  const query = `
    SELECT id, name, color, created_at
    FROM tags
    WHERE id = ?
  `;
  
  const [result] = await pool.query(query, [tagId]);
  return result[0] || null;
}

// Create a new tag
async function createTag(name, color = "#007bff") {
  const query = `
    INSERT INTO tags (name, color)
    VALUES (?, ?)
  `;
  
  try {
    const [result] = await pool.query(query, [name, color]);
    return result.insertId;
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      throw new Error("Tag already exists");
    }
    throw error;
  }
}

// Update a tag
async function updateTag(tagId, name, color) {
  const query = `
    UPDATE tags
    SET name = ?, color = ?
    WHERE id = ?
  `;
  
  const [result] = await pool.query(query, [name, color, tagId]);
  return result.affectedRows > 0;
}

// Delete a tag
async function deleteTag(tagId) {
  const query = `
    DELETE FROM tags
    WHERE id = ?
  `;
  
  const [result] = await pool.query(query, [tagId]);
  return result.affectedRows > 0;
}

// Add tag to event
async function addTagToEvent(eventId, tagId) {
  const query = `
    INSERT IGNORE INTO event_tags (event_id, tag_id)
    VALUES (?, ?)
  `;
  
  const [result] = await pool.query(query, [eventId, tagId]);
  return result.affectedRows > 0;
}

// Remove tag from event
async function removeTagFromEvent(eventId, tagId) {
  const query = `
    DELETE FROM event_tags
    WHERE event_id = ? AND tag_id = ?
  `;
  
  const [result] = await pool.query(query, [eventId, tagId]);
  return result.affectedRows > 0;
}

// Get tags for an event
async function getEventTags(eventId) {
  const query = `
    SELECT t.id, t.name, t.color
    FROM tags t
    INNER JOIN event_tags et ON t.id = et.tag_id
    WHERE et.event_id = ?
    ORDER BY t.name
  `;
  
  const [tags] = await pool.query(query, [eventId]);
  return tags;
}

// Get events by tag
async function getEventsByTag(tagId, limit = 50, offset = 0) {
  const query = `
    SELECT DISTINCT e.id, e.title, e.description, e.category, e.date, e.venue, e.seats, e.image_url, e.created_at, e.updated_at
    FROM events e
    INNER JOIN event_tags et ON e.id = et.event_id
    WHERE et.tag_id = ?
    ORDER BY e.date DESC
    LIMIT ? OFFSET ?
  `;
  
  const [events] = await pool.query(query, [tagId, limit, offset]);
  return events;
}

// Update event tags
async function updateEventTags(eventId, tagIds) {
  // Remove all existing tags for this event
  await pool.query("DELETE FROM event_tags WHERE event_id = ?", [eventId]);
  
  // Add new tags
  for (const tagId of tagIds) {
    await addTagToEvent(eventId, tagId);
  }
  
  return true;
}

module.exports = {
  ensureTagTables,
  getAllTags,
  getTagById,
  createTag,
  updateTag,
  deleteTag,
  addTagToEvent,
  removeTagFromEvent,
  getEventTags,
  getEventsByTag,
  updateEventTags
};

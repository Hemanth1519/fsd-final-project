const {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent
} = require("../models/eventModel");
const tagModel = require("../models/tagModel");
const notificationModel = require("../models/notificationModel");
const { parsePagination, createPaginationMeta } = require("../utils/pagination");

async function listEvents(req, res, next) {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const { search, venue, category, dateFrom, dateTo, sortBy, order, tag } = req.query;

    const result = await getEvents({
      search,
      venue,
      category,
      dateFrom,
      dateTo,
      sortBy,
      order,
      page,
      limit,
      offset
    });

    // Add tags to each event
    const eventsWithTags = await Promise.all(
      result.rows.map(async (event) => {
        const tags = await tagModel.getEventTags(event.id);
        return { ...event, tags };
      })
    );

    return res.json({
      success: true,
      data: eventsWithTags,
      pagination: createPaginationMeta(result.total, page, limit)
    });
  } catch (error) {
    return next(error);
  }
}

async function getSingleEvent(req, res, next) {
  try {
    const event = await getEventById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }

    // Get tags for this event
    const tags = await tagModel.getEventTags(event.id);
    event.tags = tags;

    return res.json({
      success: true,
      data: event
    });
  } catch (error) {
    return next(error);
  }
}

async function createSingleEvent(req, res, next) {
  try {
    const event = await createEvent({
      title: req.body.title,
      description: req.body.description,
      category: req.body.category,
      date: req.body.date,
      venue: req.body.venue,
      seats: req.body.seats,
      imageUrl: req.body.imageUrl
    });

    // Add tags to event if provided
    if (req.body.tagIds && Array.isArray(req.body.tagIds) && req.body.tagIds.length > 0) {
      await tagModel.updateEventTags(event.id, req.body.tagIds);
    }

    // Get tags for response
    const tags = await tagModel.getEventTags(event.id);
    event.tags = tags;

    // Send notification to all users about new event
    const io = req.app.locals.io;
    if (io) {
      io.emit("event_created", {
        event: { ...event, id: event.id },
        message: `New event: ${event.title}`
      });
    }

    return res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: event
    });
  } catch (error) {
    return next(error);
  }
}

async function updateSingleEvent(req, res, next) {
  try {
    const existingEvent = await getEventById(req.params.id);
    if (!existingEvent) {
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }

    const updatedEvent = await updateEvent(req.params.id, {
      title: req.body.title,
      description: req.body.description,
      category: req.body.category,
      date: req.body.date,
      venue: req.body.venue,
      seats: req.body.seats,
      imageUrl: req.body.imageUrl
    });

    // Update tags if provided
    if (req.body.tagIds && Array.isArray(req.body.tagIds)) {
      await tagModel.updateEventTags(req.params.id, req.body.tagIds);
    }

    // Get tags for response
    const tags = await tagModel.getEventTags(updatedEvent.id);
    updatedEvent.tags = tags;

    return res.json({
      success: true,
      message: "Event updated successfully",
      data: updatedEvent
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteSingleEvent(req, res, next) {
  try {
    const removed = await deleteEvent(req.params.id);
    if (!removed) {
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }

    return res.json({
      success: true,
      message: "Event deleted successfully"
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteSingleEvent(req, res, next) {
  try {
    const removed = await deleteEvent(req.params.id);
    if (!removed) {
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }

    return res.json({
      success: true,
      message: "Event deleted successfully"
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listEvents,
  getSingleEvent,
  createSingleEvent,
  updateSingleEvent,
  deleteSingleEvent
};

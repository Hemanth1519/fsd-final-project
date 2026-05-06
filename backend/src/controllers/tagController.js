const tagModel = require("../models/tagModel");
const { validationResult } = require("express-validator");

// Get all tags
exports.getAllTags = async (req, res) => {
  try {
    const tags = await tagModel.getAllTags();
    res.json({
      success: true,
      data: tags
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch tags",
      error: error.message
    });
  }
};

// Create a new tag (admin only)
exports.createTag = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { name, color } = req.body;
    const tagId = await tagModel.createTag(name, color || "#007bff");

    res.status(201).json({
      success: true,
      message: "Tag created successfully",
      data: { id: tagId, name, color: color || "#007bff" }
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to create tag",
      error: error.message
    });
  }
};

// Update a tag (admin only)
exports.updateTag = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { tagId } = req.params;
    const { name, color } = req.body;

    const tag = await tagModel.getTagById(tagId);
    if (!tag) {
      return res.status(404).json({
        success: false,
        message: "Tag not found"
      });
    }

    const success = await tagModel.updateTag(tagId, name, color);

    res.json({
      success: true,
      message: "Tag updated successfully",
      data: { id: tagId, name, color }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update tag",
      error: error.message
    });
  }
};

// Delete a tag (admin only)
exports.deleteTag = async (req, res) => {
  try {
    const { tagId } = req.params;

    const tag = await tagModel.getTagById(tagId);
    if (!tag) {
      return res.status(404).json({
        success: false,
        message: "Tag not found"
      });
    }

    await tagModel.deleteTag(tagId);

    res.json({
      success: true,
      message: "Tag deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete tag",
      error: error.message
    });
  }
};

// Get events by tag
exports.getEventsByTag = async (req, res) => {
  try {
    const { tagId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const tag = await tagModel.getTagById(tagId);
    if (!tag) {
      return res.status(404).json({
        success: false,
        message: "Tag not found"
      });
    }

    const events = await tagModel.getEventsByTag(tagId, limit, offset);

    res.json({
      success: true,
      data: {
        tag,
        events,
        page,
        limit
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch events",
      error: error.message
    });
  }
};

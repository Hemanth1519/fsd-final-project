const express = require("express");
const router = express.Router();
const tagController = require("../controllers/tagController");
const authMiddleware = require("../middlewares/authMiddleware");
const adminMiddleware = require("../middlewares/adminMiddleware");
const { body } = require("express-validator");

// Get all tags (public)
router.get("/", tagController.getAllTags);

// Get events by tag (public)
router.get("/:tagId/events", tagController.getEventsByTag);

// Create tag (admin only)
router.post(
  "/",
  authMiddleware,
  adminMiddleware,
  [
    body("name").trim().notEmpty().withMessage("Tag name is required"),
    body("color").optional().matches(/^#[0-9A-F]{6}$/i).withMessage("Invalid color format")
  ],
  tagController.createTag
);

// Update tag (admin only)
router.put(
  "/:tagId",
  authMiddleware,
  adminMiddleware,
  [
    body("name").trim().notEmpty().withMessage("Tag name is required"),
    body("color").optional().matches(/^#[0-9A-F]{6}$/i).withMessage("Invalid color format")
  ],
  tagController.updateTag
);

// Delete tag (admin only)
router.delete(
  "/:tagId",
  authMiddleware,
  adminMiddleware,
  tagController.deleteTag
);

module.exports = router;

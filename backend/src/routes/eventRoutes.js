const express = require("express");
const {
  listEvents,
  getSingleEvent,
  createSingleEvent,
  updateSingleEvent,
  deleteSingleEvent
} = require("../controllers/eventController");
const authMiddleware = require("../middlewares/authMiddleware");
const adminMiddleware = require("../middlewares/adminMiddleware");
const validationMiddleware = require("../middlewares/validationMiddleware");
const { eventValidation } = require("../validations/eventValidation");

const router = express.Router();

router.get("/", listEvents);
router.get("/:id", getSingleEvent);
router.post("/", authMiddleware, adminMiddleware, eventValidation, validationMiddleware, createSingleEvent);
router.put("/:id", authMiddleware, adminMiddleware, eventValidation, validationMiddleware, updateSingleEvent);
router.delete("/:id", authMiddleware, adminMiddleware, deleteSingleEvent);

module.exports = router;

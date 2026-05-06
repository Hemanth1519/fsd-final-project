const express = require("express");
const {
  createTicketBooking,
  listMyBookings,
  listAllBookings,
  cancelMyBooking,
  exportBookingsCsv
} = require("../controllers/bookingController");
const authMiddleware = require("../middlewares/authMiddleware");
const adminMiddleware = require("../middlewares/adminMiddleware");
const validationMiddleware = require("../middlewares/validationMiddleware");
const { bookingValidation } = require("../validations/bookingValidation");

const router = express.Router();

router.use(authMiddleware);
router.post("/", bookingValidation, validationMiddleware, createTicketBooking);
router.get("/me", listMyBookings);
router.patch("/:id/cancel", cancelMyBooking);
router.get("/export.csv", adminMiddleware, exportBookingsCsv);
router.get("/", adminMiddleware, listAllBookings);

module.exports = router;

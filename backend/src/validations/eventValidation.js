const { body } = require("express-validator");

const eventValidation = [
  body("title").trim().notEmpty().withMessage("Title is required").isLength({ max: 255 }),
  body("description").trim().notEmpty().withMessage("Description is required"),
  body("category").trim().notEmpty().withMessage("Category is required").isLength({ max: 60 }),
  body("date")
    .notEmpty()
    .withMessage("Date is required")
    .isISO8601()
    .withMessage("Date must be a valid ISO date"),
  body("venue").trim().notEmpty().withMessage("Venue is required").isLength({ max: 255 }),
  body("seats")
    .isInt({ min: 0 })
    .withMessage("Seats must be a non-negative integer")
];

module.exports = {
  eventValidation
};

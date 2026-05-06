const { body } = require("express-validator");

function isFutureExpiry(value, { req }) {
  const month = Number(req.body.expiryMonth);
  const year = Number(value);
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  if (year < currentYear) return false;
  if (year === currentYear && month < currentMonth) return false;
  return true;
}

function isCardPayment(req) {
  return String(req.body.paymentMethod || "").trim().toLowerCase() === "card";
}

function isUpiPayment(req) {
  return String(req.body.paymentMethod || "").trim().toLowerCase() === "upi";
}

const bookingValidation = [
  body("eventId").isInt({ min: 1 }).withMessage("Event ID must be a positive integer"),
  body("ticketsCount")
    .isInt({ min: 1, max: 10 })
    .withMessage("Tickets count must be between 1 and 10"),
  body("paymentMethod")
    .trim()
    .isIn(["card", "upi"])
    .withMessage("Payment method must be card or upi"),
  body("cardHolderName")
    .if((value, { req }) => isCardPayment(req) || isUpiPayment(req))
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Payer name is required"),
  body("cardNumber")
    .if((value, { req }) => isCardPayment(req))
    .customSanitizer((value) => String(value || "").replace(/\s+/g, ""))
    .isCreditCard()
    .withMessage("Enter a valid card number"),
  body("expiryMonth")
    .if((value, { req }) => isCardPayment(req))
    .isInt({ min: 1, max: 12 })
    .withMessage("Expiry month must be between 1 and 12"),
  body("expiryYear")
    .if((value, { req }) => isCardPayment(req))
    .isInt({ min: new Date().getFullYear(), max: new Date().getFullYear() + 20 })
    .withMessage("Expiry year is invalid")
    .custom(isFutureExpiry)
    .withMessage("Card expiry must be in the future"),
  body("cvv")
    .if((value, { req }) => isCardPayment(req))
    .trim()
    .matches(/^\d{3,4}$/)
    .withMessage("CVV must be 3 or 4 digits"),
  body("upiId")
    .if((value, { req }) => isUpiPayment(req))
    .trim()
    .matches(/^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}$/)
    .withMessage("Enter a valid UPI ID"),
  body("otpId")
    .isInt({ min: 1 })
    .withMessage("Payment OTP verification is required")
];

module.exports = {
  bookingValidation
};

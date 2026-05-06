const express = require("express");
const { signup, login, getMe } = require("../controllers/authController");
const { signupValidation, loginValidation } = require("../validations/authValidation");
const validationMiddleware = require("../middlewares/validationMiddleware");
const authMiddleware = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/signup", signupValidation, validationMiddleware, signup);
router.post("/login", loginValidation, validationMiddleware, login);
router.get("/me", authMiddleware, getMe);

module.exports = router;

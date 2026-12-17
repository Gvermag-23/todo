const express = require("express");
const auth = require("../middleware/auth");
const controller = require("../controllers/authController");

const router = express.Router();

router.post("/signup", controller.signup);
router.post("/login", controller.login);
router.post("/logout", auth, controller.logout);
router.get("/me", auth, controller.me);

module.exports = router;

const express = require("express");
const router = express.Router();

const impactController = require("../controllers/impactController");
const auth = require("../middleware/authMiddleware");

router.get("/impact", auth, impactController.getImpact);

module.exports = router;

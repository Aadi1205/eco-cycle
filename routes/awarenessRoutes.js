const express = require("express");
const router = express.Router();

const awarenessController = require("../controllers/awarenessController");
const auth = require("../middleware/authMiddleware");

router.get("/awareness", auth, awarenessController.getAwarenessPage);

module.exports = router;

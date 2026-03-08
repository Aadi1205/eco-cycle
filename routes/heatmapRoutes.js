const express = require("express");
const router = express.Router();

const heatmapController = require("../controllers/heatmapController");
const auth = require("../middleware/authMiddleware");

router.get("/heatmap", auth, heatmapController.getHeatmap);

module.exports = router;

const express = require("express");
const router = express.Router();

const wasteController = require("../controllers/wasteController");
const auth = require("../middleware/authMiddleware");

router.get("/addWaste", auth, (req, res) => {
  res.render("addWaste");
});

router.post("/addWaste", auth, wasteController.addWaste);

module.exports = router;

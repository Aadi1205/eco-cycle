const express = require("express");
const router = express.Router();

const Waste = require("../models/Waste");

router.get("/dashboard", async (req, res) => {
  const wastes = await Waste.find({ status: "pending" }).populate("userId");

  res.render("dashboard", { wastes });
});

module.exports = router;

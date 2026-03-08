const mongoose = require("mongoose");

const heatmapSchema = new mongoose.Schema({
  city: String,
  latitude: Number,
  longitude: Number,
  wasteCount: Number,
});

module.exports = mongoose.model("Heatmap", heatmapSchema);

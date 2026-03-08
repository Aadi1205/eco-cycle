const mongoose = require("mongoose");

const impactSchema = new mongoose.Schema({
  device: String,
  co2: Number,
  toxicWaste: Number,
  energy: Number,
});

module.exports = mongoose.model("Impact", impactSchema);

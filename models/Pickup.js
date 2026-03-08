const mongoose = require("mongoose");

const pickupSchema = new mongoose.Schema({
  wasteId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Waste",
  },
  scrapperId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  qrCode: String,
  status: {
    type: String,
    default: "requested",
  },
});

module.exports = mongoose.model("Pickup", pickupSchema);

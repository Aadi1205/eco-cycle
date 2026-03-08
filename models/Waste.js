const mongoose = require("mongoose");

const wasteSchema = new mongoose.Schema({
  device: String,

  quantity: Number,

  condition: String,
  city: {
    type: String,
    default: "Unknown",
  },

  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },

  status: {
    type: String,
    default: "pending",
  },
});

module.exports = mongoose.model("Waste", wasteSchema);

const Pickup = require("../models/Pickup");
const Waste = require("../models/Waste");
const User = require("../models/User");

exports.createPickup = async (req, res) => {

const pickup = new Pickup({
  wasteId: req.body.wasteId
});

await pickup.save();

res.redirect("/pickups");

};

exports.viewPickups = async (req, res) => {

const pickups = await Pickup.find().populate("wasteId");

res.render("pickups", { pickups });

};

exports.verifyPickup = async (req, res) => {

const pickup = await Pickup.findById(req.params.id).populate("wasteId");

pickup.status = "completed";

await pickup.save();

await Waste.findByIdAndUpdate(pickup.wasteId._id,{
status:"completed"
});

res.redirect("/pickups");

};
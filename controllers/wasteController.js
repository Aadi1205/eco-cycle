const Waste = require("../models/Waste");
const User = require("../models/User");

const DEVICE_POINT_RULES = [
  { keywords: ["mobile", "phone"], points: 10 },
  { keywords: ["laptop", "pc", "computer"], points: 25 },
  { keywords: ["tablet"], points: 15 },
  { keywords: ["monitor"], points: 15 },
  { keywords: ["printer"], points: 20 },
  { keywords: ["battery"], points: 8 },
  { keywords: ["keyboard"], points: 5 },
  { keywords: ["mouse"], points: 5 },
  { keywords: ["charger"], points: 4 },
];

function getDevicePoints(deviceName) {
  const normalized = String(deviceName || "").toLowerCase();

  const rule = DEVICE_POINT_RULES.find((item) =>
    item.keywords.some((keyword) => normalized.includes(keyword)),
  );

  return rule ? rule.points : 5;
}

exports.addWaste = async (req, res) => {
  if (!req.session.user) {
    return res.send("Please login first");
  }

  const quantity = Math.max(0, Number(req.body.quantity) || 0);
  const city = String(req.body.city || "").trim() || "Unknown";
  const pointsPerUnit = getDevicePoints(req.body.device);
  const earnedPoints = pointsPerUnit * quantity;

  const waste = new Waste({
    device: req.body.device,
    quantity,
    condition: req.body.condition,
    city,
    userId: req.session.user._id,
  });

  await waste.save();
  await User.findByIdAndUpdate(req.session.user._id, { $inc: { points: earnedPoints } });

  req.session.user.points = (req.session.user.points || 0) + earnedPoints;

  res.redirect("/dashboard");
};

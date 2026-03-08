const Waste = require("../models/Waste");

const IMPACT_FACTORS = {
  mobile: { co2: 30, toxicWaste: 0.4, energy: 18 },
  laptop: { co2: 120, toxicWaste: 2, energy: 50 },
  tablet: { co2: 45, toxicWaste: 0.7, energy: 24 },
  monitor: { co2: 65, toxicWaste: 1.2, energy: 30 },
  printer: { co2: 75, toxicWaste: 1.5, energy: 35 },
  battery: { co2: 12, toxicWaste: 0.8, energy: 6 },
  keyboard: { co2: 8, toxicWaste: 0.2, energy: 3 },
  mouse: { co2: 6, toxicWaste: 0.1, energy: 2 },
  charger: { co2: 5, toxicWaste: 0.15, energy: 2 },
  unknown: { co2: 20, toxicWaste: 0.3, energy: 10 },
};

const DEVICE_MATCHERS = [
  { type: "mobile", keywords: ["mobile", "phone"] },
  { type: "laptop", keywords: ["laptop", "pc", "computer"] },
  { type: "tablet", keywords: ["tablet"] },
  { type: "monitor", keywords: ["monitor"] },
  { type: "printer", keywords: ["printer"] },
  { type: "battery", keywords: ["battery"] },
  { type: "keyboard", keywords: ["keyboard"] },
  { type: "mouse", keywords: ["mouse"] },
  { type: "charger", keywords: ["charger"] },
];

const DEVICE_LABELS = {
  mobile: "Mobile / Phone",
  laptop: "Laptop / PC",
  tablet: "Tablet",
  monitor: "Monitor",
  printer: "Printer",
  battery: "Battery",
  keyboard: "Keyboard",
  mouse: "Mouse",
  charger: "Charger",
  unknown: "Unknown Device",
};

function resolveDeviceType(deviceName) {
  const normalized = String(deviceName || "").toLowerCase();

  const matched = DEVICE_MATCHERS.find((item) =>
    item.keywords.some((keyword) => normalized.includes(keyword)),
  );

  return matched ? matched.type : "unknown";
}

function buildImpactSummary(wastes) {
  const totals = {
    units: 0,
    co2: 0,
    toxicWaste: 0,
    energy: 0,
  };

  const byDevice = new Map();

  wastes.forEach((waste) => {
    const quantity = Math.max(0, Number(waste.quantity) || 0);
    if (quantity === 0) return;

    const deviceType = resolveDeviceType(waste.device);
    const factors = IMPACT_FACTORS[deviceType] || IMPACT_FACTORS.unknown;

    const co2 = factors.co2 * quantity;
    const toxicWaste = factors.toxicWaste * quantity;
    const energy = factors.energy * quantity;

    totals.units += quantity;
    totals.co2 += co2;
    totals.toxicWaste += toxicWaste;
    totals.energy += energy;

    if (!byDevice.has(deviceType)) {
      byDevice.set(deviceType, {
        deviceType,
        label: DEVICE_LABELS[deviceType] || DEVICE_LABELS.unknown,
        units: 0,
        co2: 0,
        toxicWaste: 0,
        energy: 0,
      });
    }

    const deviceSummary = byDevice.get(deviceType);
    deviceSummary.units += quantity;
    deviceSummary.co2 += co2;
    deviceSummary.toxicWaste += toxicWaste;
    deviceSummary.energy += energy;
  });

  return {
    totals,
    breakdown: Array.from(byDevice.values()).sort((a, b) => b.co2 - a.co2),
  };
}

exports.getImpact = async (req, res) => {
  const currentUser = req.session && req.session.user ? req.session.user : null;

  const completedQuery = { status: "completed" };
  const myQuery = currentUser
    ? { status: "completed", userId: currentUser._id }
    : completedQuery;

  const [myWastes, allCompletedWastes] = await Promise.all([
    Waste.find(myQuery).lean(),
    Waste.find(completedQuery).lean(),
  ]);

  const myImpact = buildImpactSummary(myWastes);
  const platformImpact = buildImpactSummary(allCompletedWastes);

  res.render("impact", {
    myImpact,
    platformImpact,
    hasUser: Boolean(currentUser),
  });
};

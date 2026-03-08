const fs = require("fs");
const path = require("path");
const xlsx = require("xlsx");

const Heatmap = require("../models/Heatmap");
const Waste = require("../models/Waste");

const DATASET_PATH = path.join(process.cwd(), "database", "E-WASTE VALUE.xlsx");
const DATASET_SHEET = "STATE WISE WASTE GENERATION2023";

const STATE_COORDINATES = {
  chandigarh: { latitude: 30.7333, longitude: 76.7794 },
  chhattisgarh: { latitude: 21.2787, longitude: 81.8661 },
  "madhya pradesh": { latitude: 23.4733, longitude: 77.9479 },
  delhi: { latitude: 28.6139, longitude: 77.209 },
  gujarat: { latitude: 22.2587, longitude: 71.1924 },
  telangana: { latitude: 18.1124, longitude: 79.0193 },
  karnataka: { latitude: 15.3173, longitude: 75.7139 },
  "andaman and nicobar islands": { latitude: 11.7401, longitude: 92.6586 },
  maharashtra: { latitude: 19.7515, longitude: 75.7139 },
  "andhra pradesh": { latitude: 15.9129, longitude: 79.74 },
  "uttar pradesh": { latitude: 26.8467, longitude: 80.9462 },
  odisha: { latitude: 20.9517, longitude: 85.0985 },
  goa: { latitude: 15.2993, longitude: 74.124 },
  uttarakhand: { latitude: 30.0668, longitude: 79.0193 },
  manipur: { latitude: 24.6637, longitude: 93.9063 },
  "himachal pradesh": { latitude: 31.1048, longitude: 77.1734 },
  "jammu and kashmir": { latitude: 33.7782, longitude: 76.5762 },
  kerala: { latitude: 10.8505, longitude: 76.2711 },
  haryana: { latitude: 29.0588, longitude: 76.0856 },
  assam: { latitude: 26.2006, longitude: 92.9376 },
  "tamil nadu": { latitude: 11.1271, longitude: 78.6569 },
  tripura: { latitude: 23.9408, longitude: 91.9882 },
  "dadra and nagar haveli and daman and diu": { latitude: 20.2734, longitude: 73.0081 },
  punjab: { latitude: 31.1471, longitude: 75.3412 },
  jharkhand: { latitude: 23.61, longitude: 85.2799 },
  ladakh: { latitude: 34.2996, longitude: 78.2932 },
  rajasthan: { latitude: 27.0238, longitude: 74.2179 },
  sikkim: { latitude: 27.533, longitude: 88.5122 },
  "arunachal pradesh": { latitude: 28.218, longitude: 94.7278 },
  bihar: { latitude: 25.0961, longitude: 85.3131 },
  "west bengal": { latitude: 22.9868, longitude: 87.855 },
  puducherry: { latitude: 11.9416, longitude: 79.8083 },
  nagaland: { latitude: 26.1584, longitude: 94.5624 },
  meghalaya: { latitude: 25.467, longitude: 91.3662 },
  mizoram: { latitude: 23.1645, longitude: 92.9376 },
};

const CITY_COORDINATES = {
  shirpur: { latitude: 21.3505, longitude: 74.8799 },
  dhule: { latitude: 20.9042, longitude: 74.7749 },
  nashik: { latitude: 19.9975, longitude: 73.7898 },
  mumbai: { latitude: 19.076, longitude: 72.8777 },
  pune: { latitude: 18.5204, longitude: 73.8567 },
  bengaluru: { latitude: 12.9716, longitude: 77.5946 },
  hyderabad: { latitude: 17.385, longitude: 78.4867 },
  chennai: { latitude: 13.0827, longitude: 80.2707 },
  ahmedabad: { latitude: 23.0225, longitude: 72.5714 },
  indore: { latitude: 22.7196, longitude: 75.8577 },
  jaipur: { latitude: 26.9124, longitude: 75.7873 },
};

function normalizeKey(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function toDisplayName(value) {
  const cleaned = String(value || "").trim();
  if (!cleaned) return "Unknown";

  return cleaned
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

function parseNumeric(value) {
  if (value === null || value === undefined) return 0;
  const parsed = Number(String(value).replace(/,/g, "").trim());
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, parsed);
}

function buildResponsePayload(entries, sourceLabel) {
  const sorted = [...entries].sort((a, b) => b.wasteCount - a.wasteCount);
  const locations = sorted.filter(
    (entry) =>
      Number.isFinite(entry.latitude) &&
      Number.isFinite(entry.longitude) &&
      entry.wasteCount > 0,
  );

  const totalWasteUnits = sorted.reduce((total, entry) => total + entry.wasteCount, 0);

  return {
    locations,
    citySummary: sorted,
    totalWasteUnits,
    dataSource: sourceLabel,
  };
}

function buildFromDataset() {
  if (!fs.existsSync(DATASET_PATH)) return null;

  const workbook = xlsx.readFile(DATASET_PATH);
  const worksheet = workbook.Sheets[DATASET_SHEET];
  if (!worksheet) return null;

  const rows = xlsx.utils.sheet_to_json(worksheet, { defval: "", raw: false });
  if (!rows.length) return null;

  const entries = rows
    .map((row) => {
      const state = row["State/UT"];
      const wasteCount = parseNumeric(row["Waste Generation (in TPD)"]);
      if (!state || wasteCount <= 0) return null;

      const key = normalizeKey(state);
      const coords = STATE_COORDINATES[key] || null;

      return {
        city: toDisplayName(state),
        latitude: coords ? coords.latitude : null,
        longitude: coords ? coords.longitude : null,
        wasteCount,
      };
    })
    .filter(Boolean);

  if (!entries.length) return null;

  return buildResponsePayload(entries, "Excel Dataset (STATE WISE WASTE GENERATION2023)");
}

async function buildFromDatabaseFallback() {
  const [manualLocations, wasteRows] = await Promise.all([
    Heatmap.find().lean(),
    Waste.find({}).select("city quantity").lean(),
  ]);

  const locationMap = new Map();

  manualLocations.forEach((entry) => {
    const key = normalizeKey(entry.city);
    if (!key) return;

    locationMap.set(key, {
      city: toDisplayName(entry.city),
      latitude: Number(entry.latitude),
      longitude: Number(entry.longitude),
      wasteCount: parseNumeric(entry.wasteCount),
    });
  });

  wasteRows.forEach((waste) => {
    const key = normalizeKey(waste.city);
    if (!key) return;

    const quantity = parseNumeric(waste.quantity);
    if (quantity <= 0) return;

    const existing = locationMap.get(key);
    if (existing) {
      existing.wasteCount += quantity;
      return;
    }

    const coords = CITY_COORDINATES[key] || null;

    locationMap.set(key, {
      city: toDisplayName(waste.city),
      latitude: coords ? coords.latitude : null,
      longitude: coords ? coords.longitude : null,
      wasteCount: quantity,
    });
  });

  const entries = Array.from(locationMap.values());
  return buildResponsePayload(entries, "Application Database");
}

exports.getHeatmap = async (req, res) => {
  const datasetPayload = buildFromDataset();

  if (datasetPayload) {
    return res.render("heatmap", datasetPayload);
  }

  const fallbackPayload = await buildFromDatabaseFallback();
  return res.render("heatmap", fallbackPayload);
};

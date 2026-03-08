const express = require("express");
const session = require("express-session");
const bodyParser = require("body-parser");
require("dotenv").config({ override: true });

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const wasteRoutes = require("./routes/wasteRoutes");
const pickupRoutes = require("./routes/pickupRoutes");
const leaderboardRoutes = require("./routes/leaderboardRoutes");
const detectRoutes = require("./routes/detectRoutes");
const impactRoutes = require("./routes/impactRoutes");
const heatmapRoutes = require("./routes/heatmapRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const awarenessRoutes = require("./routes/awarenessRoutes");

const app = express();

connectDB();

app.set("view engine", "ejs");

app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json({ limit: "15mb" }));

app.use(express.static("public"));

app.use(
  session({
    secret: "secretkey",
    resave: false,
    saveUninitialized: false,
  }),
);

app.use("/", authRoutes);
app.use("/", wasteRoutes);

app.use("/", pickupRoutes);

app.use("/", leaderboardRoutes);

app.use("/", detectRoutes);

app.use("/", impactRoutes);

app.use("/", heatmapRoutes);

app.use("/", dashboardRoutes);

app.use("/", awarenessRoutes);

app.get("/", (req, res) => {
  res.render("index");
});

app.get("/detect", (req, res) => {
  res.render("detect");
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});

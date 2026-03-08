const express = require("express");
const router = express.Router();

const pickupController = require("../controllers/pickupController");

router.post("/requestPickup", pickupController.createPickup);
router.get("/pickups", pickupController.viewPickups);
router.get("/verifyPickup/:id", pickupController.verifyPickup);

module.exports = router;
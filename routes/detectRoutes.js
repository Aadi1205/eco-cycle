const express = require("express");
const router = express.Router();
const detectController = require("../controllers/detectController");

router.get("/detect", (req, res) => {
  // let view know which backend API will be used
  const useGemini = Boolean(process.env.GEMINI_API_KEY);
  res.render("detectWaste", { useGemini });
});
router.post("/api/detect/gemini", detectController.detectWithGemini);
router.post("/api/detect/grok", detectController.detectWithGrok);
router.post("/api/detect/openrouter", detectController.detectWithOpenRouter);

module.exports = router;

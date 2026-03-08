function extractTextFromChatResponse(payload) {
  const choices = payload && Array.isArray(payload.choices) ? payload.choices : [];
  const first = choices[0];
  if (!first || !first.message) return "";

  const content = first.message.content;
  if (typeof content === "string") {
    return content.trim();
  }

  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part.text === "string") return part.text;
        return "";
      })
      .join("\n")
      .trim();
  }

  return "";
}

function extractTextFromGeminiResponse(payload) {
  const candidates = payload && Array.isArray(payload.candidates) ? payload.candidates : [];
  const first = candidates[0];
  const parts = first && first.content && Array.isArray(first.content.parts) ? first.content.parts : [];

  return parts
    .map((part) => (part && typeof part.text === "string" ? part.text : ""))
    .join("\n")
    .trim();
}

function parseJsonFromText(text) {
  if (!text) return null;

  const withoutFences = text.replace(/```json|```/gi, "").trim();
  try {
    return JSON.parse(withoutFences);
  } catch (error) {
    const start = withoutFences.indexOf("{");
    const end = withoutFences.lastIndexOf("}");
    if (start === -1 || end === -1 || end <= start) return null;

    const slice = withoutFences.slice(start, end + 1);
    try {
      return JSON.parse(slice);
    } catch (innerError) {
      return null;
    }
  }
}

function normalizeResponse(data) {
  const fallbackMaterials = {
    Plastic: "Unknown",
    Metal: "Unknown",
    Glass: "Unknown",
    Battery: "Unknown",
    Copper: "Unknown",
    Gold: "Unknown",
    Lithium: "Unknown",
  };

  return {
    brandName: data.brand_name || "Unknown",
    detectedType: data.detected_type || "Unknown Electronic Device",
    recyclable: data.recyclable || "Unknown",
    hazardLevel: data.hazard_level || "Unknown",
    carbonEmissionRisk: data.carbon_emission_risk || "Unknown",
    notes: data.notes || "No additional notes provided.",
    materialRecoveryPotential: {
      Plastic:
        (data.material_recovery_potential && data.material_recovery_potential.Plastic) ||
        fallbackMaterials.Plastic,
      Metal:
        (data.material_recovery_potential && data.material_recovery_potential.Metal) ||
        fallbackMaterials.Metal,
      Glass:
        (data.material_recovery_potential && data.material_recovery_potential.Glass) ||
        fallbackMaterials.Glass,
      Battery:
        (data.material_recovery_potential && data.material_recovery_potential.Battery) ||
        fallbackMaterials.Battery,
      Copper:
        (data.material_recovery_potential && data.material_recovery_potential.Copper) ||
        fallbackMaterials.Copper,
      Gold:
        (data.material_recovery_potential && data.material_recovery_potential.Gold) ||
        fallbackMaterials.Gold,
      Lithium:
        (data.material_recovery_potential && data.material_recovery_potential.Lithium) ||
        fallbackMaterials.Lithium,
    },
  };
}

function buildPrompt() {
  return [
    "You are an e-waste analysis assistant.",
    "Analyze this electronics image and respond with STRICT JSON only.",
    "Include estimated brand/model if visible, otherwise Unknown.",
    "Use this exact schema:",
    "{",
    '  "brand_name": "string",',
    '  "detected_type": "string",',
    '  "recyclable": "Yes|No|Partially|Unknown",',
    '  "hazard_level": "Low|Medium|High|Very High|Unknown",',
    '  "carbon_emission_risk": "Low|Medium|High|Very High|Unknown",',
    '  "notes": "string",',
    '  "material_recovery_potential": {',
    '    "Plastic": "string",',
    '    "Metal": "string",',
    '    "Glass": "string",',
    '    "Battery": "string",',
    '    "Copper": "string",',
    '    "Gold": "string",',
    '    "Lithium": "string"',
    "  }",
    "}",
    "Material values should be percentage-like strings when possible (example: 45%).",
    "No markdown, no explanation, JSON only.",
  ].join("\n");
}

exports.detectWithGrok = async (req, res) => {
  const apiKey = String(process.env.GROK_API_KEY || process.env.XAI_API_KEY || "").trim();
  const model = process.env.GROK_MODEL || "grok-2-vision-latest";
  const { imageBase64, mimeType } = req.body || {};

  if (!apiKey) {
    return res.status(500).json({ error: "Missing GROK_API_KEY (or XAI_API_KEY) in .env" });
  }
  if (!imageBase64) {
    return res.status(400).json({ error: "imageBase64 is required" });
  }
  if (apiKey.startsWith("gsk_")) {
    return res.status(400).json({
      error: "Invalid key for xAI",
      message: "Detected a Groq key (gsk_...). Use an xAI key from https://console.x.ai.",
    });
  }

  try {
    const response = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: buildPrompt() },
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType || "image/jpeg"};base64,${imageBase64}`,
                },
              },
            ],
          },
        ],
      }),
    });

    const raw = await response.text();
    let payload = {};
    try {
      payload = raw ? JSON.parse(raw) : {};
    } catch {
      payload = { raw };
    }

    if (!response.ok) {
      const apiMessage =
        (payload && payload.error && payload.error.message) ||
        (payload && payload.error) ||
        (payload && payload.message) ||
        (payload && payload.raw) ||
        "Unknown API error";
      return res.status(response.status).json({ error: "Grok API request failed", message: apiMessage, details: payload });
    }

    const text = extractTextFromChatResponse(payload);
    const parsed = parseJsonFromText(text);
    if (!parsed) {
      return res.status(502).json({ error: "Grok response was not valid JSON", raw: text });
    }
    return res.json(normalizeResponse(parsed));
  } catch (error) {
    return res.status(500).json({ error: "Detection failed", details: error.message });
  }
};

exports.detectWithGemini = async (req, res) => {
  const apiKey = String(process.env.GEMINI_API_KEY || "").trim();
  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const { imageBase64, mimeType } = req.body || {};

  if (!apiKey) {
    return res.status(500).json({ error: "Missing GEMINI_API_KEY in .env" });
  }
  if (!imageBase64) {
    return res.status(400).json({ error: "imageBase64 is required" });
  }
  if (!apiKey.startsWith("AIza")) {
    return res.status(400).json({
      error: "Invalid key for Gemini",
      message: "Gemini API key should start with AIza and be from Google AI Studio.",
    });
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: buildPrompt() },
                {
                  inline_data: {
                    mime_type: mimeType || "image/jpeg",
                    data: imageBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
          },
        }),
      },
    );

    const raw = await response.text();
    let payload = {};
    try {
      payload = raw ? JSON.parse(raw) : {};
    } catch {
      payload = { raw };
    }

    if (!response.ok) {
      const apiMessage =
        (payload && payload.error && payload.error.message) ||
        (payload && payload.error) ||
        (payload && payload.message) ||
        (payload && payload.raw) ||
        "Unknown API error";
      return res.status(response.status).json({ error: "Gemini API request failed", message: apiMessage, details: payload });
    }

    const text = extractTextFromGeminiResponse(payload);
    const parsed = parseJsonFromText(text);
    if (!parsed) {
      return res.status(502).json({ error: "Gemini response was not valid JSON", raw: text });
    }
    return res.json(normalizeResponse(parsed));
  } catch (error) {
    return res.status(500).json({ error: "Detection failed", details: error.message });
  }
};

exports.detectWithOpenRouter = exports.detectWithGrok;

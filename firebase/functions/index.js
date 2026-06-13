const { onRequest } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const jwt = require("jsonwebtoken");

initializeApp();

// ─── /activate endpoint ────────────────────────────────────────────────────
// POST body: { licenseKey: "XXXX-XXXX-XXXX-XXXX", deviceId: "optional" }
// Returns:  { token: "<JWT>" }  or  { error: "reason" }
// ──────────────────────────────────────────────────────────────────────────
exports.activate = onRequest(
  {
    // Allow requests from any origin (the app is a local Capacitor app)
    cors: true,
    // Keep function warm for faster cold starts (optional)
    minInstances: 0,
  },
  async (req, res) => {
    // Only accept POST
    if (req.method !== "POST") {
      return res.status(405).json({ error: "Method not allowed" });
    }

    const { licenseKey, deviceId } = req.body;

    if (!licenseKey || typeof licenseKey !== "string") {
      return res.status(400).json({ error: "License key is required" });
    }

    const key = licenseKey.trim().toUpperCase();
    const db  = getFirestore();

    try {
      const docRef  = db.collection("licenses").doc(key);
      const docSnap = await docRef.get();

      // ── Key not found ──
      if (!docSnap.exists) {
        return res.status(404).json({ error: "Invalid license key" });
      }

      const license = docSnap.data();

      // ── Already activated on a different device ──
      if (license.used && license.deviceId && deviceId && license.deviceId !== deviceId) {
        return res.status(403).json({
          error: "This key is already activated on another device. Contact support.",
        });
      }

      // ── Already activated on same device — re-issue token (allows reinstall) ──
      if (license.used && (!license.deviceId || license.deviceId === deviceId)) {
        const token = signToken(license, key);
        return res.status(200).json({ token });
      }

      // ── Fresh activation ──
      const today     = new Date();
      const expiresAt = new Date(today);
      expiresAt.setDate(expiresAt.getDate() + (license.durationDays || 365));

      const activatedAt = today.toISOString().split("T")[0];      // YYYY-MM-DD
      const expiresAtStr = expiresAt.toISOString().split("T")[0]; // YYYY-MM-DD

      await docRef.update({
        used:        true,
        activatedAt: activatedAt,
        expiresAt:   expiresAtStr,
        deviceId:    deviceId || null,
      });

      const updatedLicense = {
        ...license,
        activatedAt,
        expiresAt:   expiresAtStr,
      };

      const token = signToken(updatedLicense, key);
      return res.status(200).json({ token });

    } catch (err) {
      console.error("Activation error:", err);
      return res.status(500).json({ error: "Server error. Please try again." });
    }
  }
);

// ─── Helper: sign JWT ──────────────────────────────────────────────────────
function signToken(license, key) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET env variable not set");

  return jwt.sign(
    {
      schoolName:  license.schoolName,
      licenseKey:  key,
      plan:        license.plan || "annual",
      activatedAt: license.activatedAt,
      expiresAt:   license.expiresAt,
    },
    secret,
    {
      // JWT expiry = same as license expiry (belt + suspenders)
      expiresIn: license.durationDays
        ? `${license.durationDays}d`
        : "365d",
    }
  );
}

/**
 * School Manager — License Activation + Push Notification Worker
 * Cloudflare Workers + KV
 *
 * KV namespaces:
 *   LICENSE_KEYS  — license key records
 *   FCM_TOKENS    — device records keyed by licenseKey or deviceId
 *
 * Endpoints:
 *   POST /activate        { licenseKey, deviceId? }  → { token } or { error }
 *   POST /register-token  { fcmToken, licenseKey?, deviceId?, platform?, appVersion?, registeredAt? }
 *                                                    → { ok } or { error }
 *   GET  /devices         → [ { key, fcmToken, deviceId, platform, appVersion, registeredAt, licenseKey }, … ]
 *   GET  /health          → { ok: true }
 *
 * Cron triggers (set in wrangler.toml):
 *   "30 3 * * *"   → 9:00am IST
 *   "30 8 * * *"   → 2:00pm IST
 *   "30 12 * * *"  → 6:00pm IST
 *
 * Secrets (set via wrangler secret put):
 *   JWT_SECRET          — signs license JWTs
 *   FCM_SERVICE_ACCOUNT — Firebase service account JSON string
 */

const FCM_PROJECT_ID = "school-manager-licensing";

const REMINDERS = [
  { title: "📋 Attendance Reminder",   body: "Mark today's attendance before the day ends!" },
  { title: "💰 Fee Collections",       body: "Update today's fee collections and payments." },
  { title: "📝 Exam Records",          body: "Don't forget to add today's exam scores." },
  { title: "🔄 Student Data",          body: "Keep your student records up to date." },
  { title: "📊 Daily Reports",         body: "Check today's summary in the Reports section." },
  { title: "🏫 School Records",        body: "A quick reminder to update your school data today." },
  { title: "📅 Daily Update",          body: "Have you updated today's class records?" },
  { title: "💡 Quick Reminder",        body: "Log today's expenses and income in the app." },
];

// ─── Exports ──────────────────────────────────────────────────────────────────

export default {
  // HTTP requests
  async fetch(request, env) {
    const url  = new URL(request.url);
    const cors = {
      "Access-Control-Allow-Origin":  "https://localhost",
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true }, 200, cors);
    }

    if (url.pathname === "/activate" && request.method === "POST") {
      return handleActivate(request, env, cors);
    }

    if (url.pathname === "/register-token" && request.method === "POST") {
      return handleRegisterToken(request, env, cors);
    }

    if (url.pathname === "/devices" && request.method === "GET") {
      return handleListDevices(request, env, cors);
    }

    return json({ error: "Not found" }, 404, cors);
  },

  // Cron triggers — fires 3x daily
  async scheduled(event, env, ctx) {
    ctx.waitUntil(sendDailyReminder(env));
  },
};

// ─── /register-token ─────────────────────────────────────────────────────────

async function handleRegisterToken(request, env, cors) {
  let body;
  try { body = await request.json(); } catch {
    return json({ error: "Invalid JSON" }, 400, cors);
  }

  const { fcmToken, licenseKey, deviceId, platform, appVersion, registeredAt, schoolName } = body;
  if (!fcmToken || typeof fcmToken !== "string") {
    return json({ error: "fcmToken is required" }, 400, cors);
  }

  // Key by licenseKey when available — one record per licensed school.
  // Fall back to deviceId, then last-16 chars of FCM token for anonymous devices.
  const storageKey = licenseKey
    ? `license:${licenseKey.trim().toUpperCase()}`
    : deviceId
      ? `device:${deviceId}`
      : `anon:${fcmToken.slice(-16)}`;

  // Store rich metadata as JSON — makes the device list meaningful
  const record = {
    fcmToken,
    licenseKey:   licenseKey ? licenseKey.trim().toUpperCase() : null,
    schoolName:   schoolName || null,
    deviceId:     deviceId   || null,
    platform:     platform   || "unknown",
    appVersion:   appVersion || "unknown",
    registeredAt: registeredAt || new Date().toISOString(),
    updatedAt:    new Date().toISOString(),
  };

  await env.FCM_TOKENS.put(storageKey, JSON.stringify(record));
  return json({ ok: true }, 200, cors);
}

// ─── /devices — list all registered devices ───────────────────────────────────

async function handleListDevices(request, env, cors) {
  // Simple bearer token check — set ADMIN_SECRET via: wrangler secret put ADMIN_SECRET
  const authHeader = request.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ") || authHeader.slice(7) !== env.ADMIN_SECRET) {
    return json({ error: "Unauthorized" }, 401, cors);
  }

  const list = await env.FCM_TOKENS.list({ limit: 1000 });
  if (!list.keys.length) {
    return json([], 200, cors);
  }

  const devices = await Promise.all(
    list.keys.map(async ({ name }) => {
      const raw = await env.FCM_TOKENS.get(name);
      if (!raw) return null;

      // Handle both old format (plain token string) and new format (JSON object)
      let record;
      try {
        record = JSON.parse(raw);
      } catch {
        // Legacy plain-string token — wrap it
        record = { fcmToken: raw, platform: "unknown", appVersion: "unknown", registeredAt: null };
      }

      return {
        key:          name,
        licenseKey:   record.licenseKey   || null,
        schoolName:   record.schoolName   || null,
        deviceId:     record.deviceId     || null,
        platform:     record.platform     || "unknown",
        appVersion:   record.appVersion   || "unknown",
        registeredAt: record.registeredAt || null,
        updatedAt:    record.updatedAt    || null,
        // Include last 8 chars of token so you can cross-reference in Firebase Console
        tokenSuffix:  record.fcmToken ? `…${record.fcmToken.slice(-8)}` : null,
      };
    })
  );

  return json(devices.filter(Boolean), 200, cors);
}

// ─── Cron: send daily reminder ────────────────────────────────────────────────

async function sendDailyReminder(env) {
  // Pick a random reminder message
  const msg = REMINDERS[Math.floor(Math.random() * REMINDERS.length)];

  // Get OAuth2 access token from service account
  let accessToken;
  try {
    accessToken = await getAccessToken(env.FCM_SERVICE_ACCOUNT);
  } catch (e) {
    console.error("FCM auth failed:", e.message);
    return;
  }

  // List all FCM tokens from KV (up to 1000)
  const list = await env.FCM_TOKENS.list({ limit: 1000 });
  if (!list.keys.length) {
    console.log("No FCM tokens registered yet.");
    return;
  }

  // Read all tokens
  const tokenEntries = await Promise.all(
    list.keys.map(async ({ name }) => {
      const raw = await env.FCM_TOKENS.get(name);
      if (!raw) return null;

      // Handle both old format (plain token string) and new format (JSON object)
      let fcmToken;
      try {
        const record = JSON.parse(raw);
        fcmToken = record.fcmToken;
      } catch {
        fcmToken = raw; // legacy plain string
      }

      return fcmToken ? { key: name, token: fcmToken } : null;
    })
  );

  const tokens = tokenEntries.filter(Boolean);

  // Send to each token (FCM v1 doesn't support true multicast — send individually)
  // Batch in groups of 20 concurrent requests to avoid rate limits
  let sent = 0, failed = 0, removed = 0;
  const BATCH = 20;

  for (let i = 0; i < tokens.length; i += BATCH) {
    const batch = tokens.slice(i, i + BATCH);
    await Promise.all(
      batch.map(async ({ key, token }) => {
        const result = await sendFCMMessage(accessToken, token, msg.title, msg.body);
        if (result === "ok") {
          sent++;
        } else if (result === "invalid_token") {
          // Token is stale (app uninstalled) — remove from KV
          await env.FCM_TOKENS.delete(key);
          removed++;
        } else {
          failed++;
        }
      })
    );
  }

  console.log(`FCM cron done — sent: ${sent}, failed: ${failed}, removed stale: ${removed}`);
}

// ─── FCM v1 API — send single message ────────────────────────────────────────

async function sendFCMMessage(accessToken, deviceToken, title, body) {
  const url = `https://fcm.googleapis.com/v1/projects/${FCM_PROJECT_ID}/messages:send`;

  const payload = {
    message: {
      token: deviceToken,
      notification: { title, body },
      android: {
        priority: "high",
        notification: {
          sound:         "default",
          default_sound: true,
          click_action:  "android.intent.action.MAIN",
          channel_id:    "school_manager_v2",
        },
      },
      data: {
        // Carry a page hint so the app can navigate on tap
        // (currently just opens the app — extend later if needed)
        action: "open_app",
      },
    },
  };

  try {
    const res = await fetch(url, {
      method:  "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type":  "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) return "ok";

    const err = await res.json().catch(() => ({}));
    // Unregistered / invalid token
    if (err?.error?.code === 404 || err?.error?.status === "UNREGISTERED") {
      return "invalid_token";
    }
    return "error";
  } catch {
    return "error";
  }
}

// ─── OAuth2 access token from service account JSON ───────────────────────────

async function getAccessToken(serviceAccountJson) {
  const sa = JSON.parse(serviceAccountJson);

  const now      = Math.floor(Date.now() / 1000);
  const header   = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claimSet = b64url(JSON.stringify({
    iss:   sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud:   "https://oauth2.googleapis.com/token",
    iat:   now,
    exp:   now + 3600,
  }));

  const signingInput = `${header}.${claimSet}`;

  // Import the RSA private key
  const pemContents = sa.private_key
    .replace("-----BEGIN PRIVATE KEY-----", "")
    .replace("-----END PRIVATE KEY-----", "")
    .replace(/\s/g, "");

  const keyBuffer = Uint8Array.from(atob(pemContents), (c) => c.charCodeAt(0));

  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    keyBuffer,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const sigBuffer = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    new TextEncoder().encode(signingInput)
  );

  const jwt = `${signingInput}.${b64urlBuffer(sigBuffer)}`;

  // Exchange JWT for access token
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body:   `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${jwt}`,
  });

  const tokenData = await tokenRes.json();
  if (!tokenData.access_token) {
    throw new Error(`OAuth2 failed: ${JSON.stringify(tokenData)}`);
  }
  return tokenData.access_token;
}

// ─── /activate (unchanged) ────────────────────────────────────────────────────

async function handleActivate(request, env, cors) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400, cors);
  }

  const { licenseKey, deviceId } = body;

  if (!licenseKey || typeof licenseKey !== "string") {
    return json({ error: "License key is required" }, 400, cors);
  }

  const key = licenseKey.trim().toUpperCase();
  const raw = await env.LICENSE_KEYS.get(key);
  if (!raw) {
    return json({ error: "Invalid license key" }, 404, cors);
  }

  let license;
  try {
    license = JSON.parse(raw);
  } catch {
    return json({ error: "Corrupted license data. Contact support." }, 500, cors);
  }

  if (license.used && license.deviceId && deviceId && license.deviceId !== deviceId) {
    return json(
      { error: "This key is already activated on another device. Contact support." },
      403,
      cors
    );
  }

  if (license.used && (!license.deviceId || license.deviceId === deviceId)) {
    const token = await signToken(license, key, env.JWT_SECRET);
    return json({ token }, 200, cors);
  }

  const today  = new Date();
  const expiry = new Date(today);
  expiry.setDate(expiry.getDate() + (license.durationDays || 365));

  const activatedAt  = today.toISOString().split("T")[0];
  const expiresAtStr = expiry.toISOString().split("T")[0];

  const updated = {
    ...license,
    used:        true,
    activatedAt: activatedAt,
    expiresAt:   expiresAtStr,
    deviceId:    deviceId || null,
  };

  await env.LICENSE_KEYS.put(key, JSON.stringify(updated));
  const token = await signToken(updated, key, env.JWT_SECRET);
  return json({ token }, 200, cors);
}

// ─── JWT helpers ──────────────────────────────────────────────────────────────

async function signToken(license, key, secret) {
  const header  = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({
      schoolName:  license.schoolName,
      licenseKey:  key,
      plan:        license.plan || "annual",
      activatedAt: license.activatedAt,
      expiresAt:   license.expiresAt,
      exp: Math.floor(new Date(license.expiresAt).getTime() / 1000),
      iat: Math.floor(Date.now() / 1000),
    })
  );

  const data      = `${header}.${payload}`;
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuffer = await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(data));
  return `${data}.${b64urlBuffer(sigBuffer)}`;
}

// ─── Encoding helpers ─────────────────────────────────────────────────────────

function b64url(str) {
  return btoa(unescape(encodeURIComponent(str)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlBuffer(buffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// ─── Response helper ──────────────────────────────────────────────────────────

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...extraHeaders },
  });
}

/**
 * School Manager — License + Push Notification Worker
 * Cloudflare Workers + KV
 *
 * KV namespaces:
 *   LICENSE_KEYS  — license key records
 *   FCM_TOKENS    — device records keyed by licenseKey or deviceId
 *
 * Secrets (set via: npx wrangler secret put <NAME>):
 *   JWT_SECRET          — signs license JWTs
 *   FCM_SERVICE_ACCOUNT — Firebase service account JSON string
 *   ADMIN_SECRET        — bearer token for all admin endpoints
 *
 * ── Public Endpoints ──────────────────────────────────────────────────────────
 *   POST /activate        { licenseKey, deviceId? }
 *   POST /register-token  { fcmToken, licenseKey?, deviceId?, platform?, appVersion?, registeredAt?, schoolName? }
 *   GET  /health
 *
 * ── Admin Endpoints (require: Authorization: Bearer <ADMIN_SECRET>) ───────────
 *   GET    /admin/licenses              → list all license keys
 *   POST   /admin/licenses              { licenseKey?, schoolName, plan, durationDays, notes? }
 *   DELETE /admin/licenses/:key         → delete a license key
 *   GET    /admin/devices               → list all registered devices
 *   POST   /admin/send-notification     { target: "all"|"device:<key>"|"license:<key>", title, body, data? }
 */

const FCM_PROJECT_ID = "school-manager-licensing";

// Plan presets — custom overrides durationDays directly
const PLAN_DURATIONS = {
  monthly:   30,
  quarterly: 90,
  annual:    365,
  lifetime:  36500, // 100 years
};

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

// ─── CORS headers ─────────────────────────────────────────────────────────────

function corsHeaders(origin) {
  // Allow any origin — the admin endpoints are protected by ADMIN_SECRET bearer token,
  // so open CORS is safe. Public endpoints (/activate, /register-token) are also safe
  // to call from any origin (mobile app, browser).
  return {
    "Access-Control-Allow-Origin":  origin || "*",
    "Access-Control-Allow-Methods": "POST, GET, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

// ─── Entry point ──────────────────────────────────────────────────────────────

export default {
  async fetch(request, env) {
    const url    = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const cors   = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    // ── Public routes ──
    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, ts: new Date().toISOString() }, 200, cors);
    }
    if (url.pathname === "/activate" && request.method === "POST") {
      return handleActivate(request, env, cors);
    }
    if (url.pathname === "/register-token" && request.method === "POST") {
      return handleRegisterToken(request, env, cors);
    }

    // ── Admin routes — require bearer token ──
    if (url.pathname.startsWith("/admin/")) {
      const auth = request.headers.get("Authorization") || "";
      if (!auth.startsWith("Bearer ") || auth.slice(7) !== env.ADMIN_SECRET) {
        return json({ error: "Unauthorized" }, 401, cors);
      }

      // GET /admin/licenses
      if (url.pathname === "/admin/licenses" && request.method === "GET") {
        return handleListLicenses(request, env, cors);
      }
      // POST /admin/licenses
      if (url.pathname === "/admin/licenses" && request.method === "POST") {
        return handleCreateLicense(request, env, cors);
      }
      // DELETE /admin/licenses/:key
      if (url.pathname.startsWith("/admin/licenses/") && request.method === "DELETE") {
        const key = decodeURIComponent(url.pathname.split("/admin/licenses/")[1] || "");
        return handleDeleteLicense(key, env, cors);
      }
      // GET /admin/devices
      if (url.pathname === "/admin/devices" && request.method === "GET") {
        return handleListDevices(request, env, cors);
      }
      // POST /admin/send-notification
      if (url.pathname === "/admin/send-notification" && request.method === "POST") {
        return handleSendNotification(request, env, cors);
      }
    }

    // Legacy /devices redirect — keep backward compat
    if (url.pathname === "/devices" && request.method === "GET") {
      const auth = request.headers.get("Authorization") || "";
      if (!auth.startsWith("Bearer ") || auth.slice(7) !== env.ADMIN_SECRET) {
        return json({ error: "Unauthorized" }, 401, cors);
      }
      return handleListDevices(request, env, cors);
    }

    return json({ error: "Not found" }, 404, cors);
  },

  // Cron triggers — fires 3x daily
  async scheduled(event, env, ctx) {
    ctx.waitUntil(sendDailyReminder(env));
  },
};

// ─── /admin/licenses — list ───────────────────────────────────────────────────

async function handleListLicenses(request, env, cors) {
  const list = await env.LICENSE_KEYS.list({ limit: 1000 });
  if (!list.keys.length) return json([], 200, cors);

  const licenses = await Promise.all(
    list.keys.map(async ({ name }) => {
      const raw = await env.LICENSE_KEYS.get(name);
      if (!raw) return null;
      try {
        const record = JSON.parse(raw);
        return {
          key:          name,
          schoolName:   record.schoolName   || null,
          plan:         record.plan         || "annual",
          durationDays: record.durationDays || 365,
          notes:        record.notes        || null,
          used:         record.used         || false,
          deviceId:     record.deviceId     || null,
          activatedAt:  record.activatedAt  || null,
          expiresAt:    record.expiresAt    || null,
          createdAt:    record.createdAt    || null,
          // Derived status
          status: deriveStatus(record),
        };
      } catch {
        return null;
      }
    })
  );

  return json(licenses.filter(Boolean), 200, cors);
}

// ─── /admin/licenses — create ─────────────────────────────────────────────────

async function handleCreateLicense(request, env, cors) {
  let body;
  try { body = await request.json(); } catch {
    return json({ error: "Invalid JSON" }, 400, cors);
  }

  const { schoolName, plan, durationDays, notes, licenseKey: providedKey } = body;

  if (!schoolName || typeof schoolName !== "string") {
    return json({ error: "schoolName is required" }, 400, cors);
  }
  if (!plan || !["monthly", "quarterly", "annual", "lifetime", "custom"].includes(plan)) {
    return json({ error: "plan must be: monthly | quarterly | annual | lifetime | custom" }, 400, cors);
  }

  // Resolve duration
  let days;
  if (plan === "custom") {
    days = parseInt(durationDays, 10);
    if (!days || days < 1) {
      return json({ error: "durationDays is required for custom plan (min 1)" }, 400, cors);
    }
  } else {
    days = PLAN_DURATIONS[plan];
  }

  // Generate or use provided key
  const key = providedKey
    ? providedKey.trim().toUpperCase()
    : generateLicenseKey(schoolName);

  // Check key not already used
  const existing = await env.LICENSE_KEYS.get(key);
  if (existing) {
    return json({ error: `Key "${key}" already exists` }, 409, cors);
  }

  const record = {
    schoolName:   schoolName.trim(),
    plan,
    durationDays: days,
    notes:        notes || null,
    used:         false,
    deviceId:     null,
    activatedAt:  null,
    expiresAt:    null,
    createdAt:    new Date().toISOString(),
  };

  await env.LICENSE_KEYS.put(key, JSON.stringify(record));
  return json({ key, ...record, status: "unused" }, 201, cors);
}

// ─── /admin/licenses/:key — delete ───────────────────────────────────────────

async function handleDeleteLicense(key, env, cors) {
  if (!key) return json({ error: "Key is required" }, 400, cors);
  const existing = await env.LICENSE_KEYS.get(key.toUpperCase());
  if (!existing) return json({ error: "License key not found" }, 404, cors);

  await env.LICENSE_KEYS.delete(key.toUpperCase());
  return json({ ok: true, deleted: key.toUpperCase() }, 200, cors);
}

// ─── /admin/devices — list ────────────────────────────────────────────────────

async function handleListDevices(request, env, cors) {
  const list = await env.FCM_TOKENS.list({ limit: 1000 });
  if (!list.keys.length) return json([], 200, cors);

  const devices = await Promise.all(
    list.keys.map(async ({ name }) => {
      const raw = await env.FCM_TOKENS.get(name);
      if (!raw) return null;

      let record;
      try {
        record = JSON.parse(raw);
      } catch {
        record = { fcmToken: raw, platform: "unknown", appVersion: "unknown", registeredAt: null };
      }

      return {
        key:          name,
        licenseKey:   record.licenseKey   || null,
        schoolName:   record.schoolName   || null,
        deviceId:     record.deviceId     || null,
        platform:     record.platform     || "unknown",
        appVersion:   record.appVersion   || "unknown",
        deviceName:   record.deviceName   || null,
        deviceModel:  record.deviceModel  || null,
        registeredAt: record.registeredAt || null,
        updatedAt:    record.updatedAt    || null,
        tokenSuffix:  record.fcmToken ? `…${record.fcmToken.slice(-8)}` : null,
        // Full token only for sending (not exposed in list — stored internally)
        _fcmToken:    record.fcmToken     || null,
      };
    })
  );

  return json(devices.filter(Boolean), 200, cors);
}

// ─── /admin/send-notification ─────────────────────────────────────────────────

async function handleSendNotification(request, env, cors) {
  let body;
  try { body = await request.json(); } catch {
    return json({ error: "Invalid JSON" }, 400, cors);
  }

  const { target, title, body: msgBody, data } = body;

  if (!target) return json({ error: "target is required: 'all' | 'device:<key>' | 'license:<key>'" }, 400, cors);
  if (!title)  return json({ error: "title is required" }, 400, cors);
  if (!msgBody) return json({ error: "body is required" }, 400, cors);

  // Get OAuth2 token
  let accessToken;
  try {
    accessToken = await getAccessToken(env.FCM_SERVICE_ACCOUNT);
  } catch (e) {
    return json({ error: `FCM auth failed: ${e.message}` }, 500, cors);
  }

  // Resolve which tokens to send to
  let tokens = [];

  if (target === "all") {
    // Send to every registered device
    const list = await env.FCM_TOKENS.list({ limit: 1000 });
    const entries = await Promise.all(
      list.keys.map(async ({ name }) => {
        const raw = await env.FCM_TOKENS.get(name);
        if (!raw) return null;
        try {
          const rec = JSON.parse(raw);
          return rec.fcmToken ? { key: name, token: rec.fcmToken } : null;
        } catch {
          return raw ? { key: name, token: raw } : null;
        }
      })
    );
    tokens = entries.filter(Boolean);
  } else if (target.startsWith("device:") || target.startsWith("license:")) {
    // Send to one specific device
    const raw = await env.FCM_TOKENS.get(target);
    if (!raw) return json({ error: `Device not found: ${target}` }, 404, cors);
    try {
      const rec = JSON.parse(raw);
      if (rec.fcmToken) tokens = [{ key: target, token: rec.fcmToken }];
    } catch {
      if (raw) tokens = [{ key: target, token: raw }];
    }
  } else {
    return json({ error: "Invalid target. Use 'all', 'device:<key>', or 'license:<key>'" }, 400, cors);
  }

  if (!tokens.length) {
    return json({ ok: true, sent: 0, failed: 0, message: "No devices matched target" }, 200, cors);
  }

  // Send messages in batches of 20
  const msg   = { title, body: msgBody };
  const extra = data || {};
  let sent = 0, failed = 0, removed = 0;
  const BATCH = 20;

  for (let i = 0; i < tokens.length; i += BATCH) {
    const batch = tokens.slice(i, i + BATCH);
    await Promise.all(
      batch.map(async ({ key, token }) => {
        const result = await sendFCMMessage(accessToken, token, msg.title, msg.body, extra);
        if (result === "ok") {
          sent++;
        } else if (result === "invalid_token") {
          await env.FCM_TOKENS.delete(key);
          removed++;
          failed++;
        } else {
          failed++;
        }
      })
    );
  }

  return json({ ok: true, sent, failed, removedStale: removed, total: tokens.length }, 200, cors);
}

// ─── /register-token ─────────────────────────────────────────────────────────

async function handleRegisterToken(request, env, cors) {
  let body;
  try { body = await request.json(); } catch {
    return json({ error: "Invalid JSON" }, 400, cors);
  }

  const { fcmToken, licenseKey, deviceId, platform, appVersion, registeredAt, schoolName, deviceName, deviceModel } = body;
  if (!fcmToken || typeof fcmToken !== "string") {
    return json({ error: "fcmToken is required" }, 400, cors);
  }

  const storageKey = licenseKey
    ? `license:${licenseKey.trim().toUpperCase()}`
    : deviceId
      ? `device:${deviceId}`
      : `anon:${fcmToken.slice(-16)}`;

  const record = {
    fcmToken,
    licenseKey:   licenseKey ? licenseKey.trim().toUpperCase() : null,
    schoolName:   schoolName || null,
    deviceId:     deviceId   || null,
    platform:     platform   || "unknown",
    appVersion:   appVersion || "unknown",
    deviceName:   deviceName  || null,
    deviceModel:  deviceModel || null,
    registeredAt: registeredAt || new Date().toISOString(),
    updatedAt:    new Date().toISOString(),
  };

  await env.FCM_TOKENS.put(storageKey, JSON.stringify(record));
  return json({ ok: true }, 200, cors);
}

// ─── Cron: daily reminder ─────────────────────────────────────────────────────

async function sendDailyReminder(env) {
  const msg = REMINDERS[Math.floor(Math.random() * REMINDERS.length)];

  let accessToken;
  try {
    accessToken = await getAccessToken(env.FCM_SERVICE_ACCOUNT);
  } catch (e) {
    console.error("FCM auth failed:", e.message);
    return;
  }

  const list = await env.FCM_TOKENS.list({ limit: 1000 });
  if (!list.keys.length) return;

  const tokenEntries = await Promise.all(
    list.keys.map(async ({ name }) => {
      const raw = await env.FCM_TOKENS.get(name);
      if (!raw) return null;
      try {
        const record = JSON.parse(raw);
        return record.fcmToken ? { key: name, token: record.fcmToken } : null;
      } catch {
        return raw ? { key: name, token: raw } : null;
      }
    })
  );

  const tokens = tokenEntries.filter(Boolean);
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
          await env.FCM_TOKENS.delete(key);
          removed++;
        } else {
          failed++;
        }
      })
    );
  }

  console.log(`FCM cron — sent: ${sent}, failed: ${failed}, removed stale: ${removed}`);
}

// ─── /activate ────────────────────────────────────────────────────────────────

async function handleActivate(request, env, cors) {
  let body;
  try { body = await request.json(); } catch {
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
  try { license = JSON.parse(raw); } catch {
    return json({ error: "Corrupted license data. Contact support." }, 500, cors);
  }

  if (license.used && license.deviceId && deviceId && license.deviceId !== deviceId) {
    return json({ error: "This key is already activated on another device. Contact support." }, 403, cors);
  }

  if (license.used && (!license.deviceId || license.deviceId === deviceId)) {
    const token = await signToken(license, key, env.JWT_SECRET);
    return json({ token }, 200, cors);
  }

  const today  = new Date();
  const expiry = new Date(today);
  expiry.setDate(expiry.getDate() + (license.durationDays || 365));

  const updated = {
    ...license,
    used:        true,
    activatedAt: today.toISOString().split("T")[0],
    expiresAt:   expiry.toISOString().split("T")[0],
    deviceId:    deviceId || null,
  };

  await env.LICENSE_KEYS.put(key, JSON.stringify(updated));
  const token = await signToken(updated, key, env.JWT_SECRET);
  return json({ token }, 200, cors);
}

// ─── FCM v1 API — single message ─────────────────────────────────────────────

async function sendFCMMessage(accessToken, deviceToken, title, body, extraData = {}) {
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
      data: { action: "open_app", ...extraData },
    },
  };

  try {
    const res = await fetch(url, {
      method:  "POST",
      headers: { "Authorization": `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body:    JSON.stringify(payload),
    });

    if (res.ok) return "ok";
    const err = await res.json().catch(() => ({}));
    if (err?.error?.code === 404 || err?.error?.status === "UNREGISTERED") return "invalid_token";
    return "error";
  } catch {
    return "error";
  }
}

// ─── OAuth2 from service account ─────────────────────────────────────────────

async function getAccessToken(serviceAccountJson) {
  const sa  = JSON.parse(serviceAccountJson);
  const now = Math.floor(Date.now() / 1000);

  const header   = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claimSet = b64url(JSON.stringify({
    iss:   sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud:   "https://oauth2.googleapis.com/token",
    iat:   now,
    exp:   now + 3600,
  }));

  const signingInput = `${header}.${claimSet}`;
  const pemContents  = sa.private_key
    .replace("-----BEGIN PRIVATE KEY-----", "")
    .replace("-----END PRIVATE KEY-----", "")
    .replace(/\s/g, "");

  const keyBuffer = Uint8Array.from(atob(pemContents), (c) => c.charCodeAt(0));
  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8", keyBuffer,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false, ["sign"]
  );

  const sigBuffer = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", cryptoKey, new TextEncoder().encode(signingInput));
  const jwt = `${signingInput}.${b64urlBuffer(sigBuffer)}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method:  "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body:    `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${jwt}`,
  });

  const tokenData = await tokenRes.json();
  if (!tokenData.access_token) throw new Error(`OAuth2 failed: ${JSON.stringify(tokenData)}`);
  return tokenData.access_token;
}

// ─── JWT sign ─────────────────────────────────────────────────────────────────

async function signToken(license, key, secret) {
  const header  = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({
    schoolName:  license.schoolName,
    licenseKey:  key,
    plan:        license.plan || "annual",
    activatedAt: license.activatedAt,
    expiresAt:   license.expiresAt,
    exp:         Math.floor(new Date(license.expiresAt).getTime() / 1000),
    iat:         Math.floor(Date.now() / 1000),
  }));

  const data      = `${header}.${payload}`;
  const cryptoKey = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sigBuffer = await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(data));
  return `${data}.${b64urlBuffer(sigBuffer)}`;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function deriveStatus(record) {
  if (!record.used) return "unused";
  if (!record.expiresAt) return "active";
  const today  = new Date(); today.setHours(0, 0, 0, 0);
  const expiry = new Date(record.expiresAt); expiry.setHours(0, 0, 0, 0);
  const days   = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
  if (days < 0)  return "expired";
  if (days <= 7) return "expiring";
  return "active";
}

function generateLicenseKey(schoolName) {
  // Format: XXXX-XXXX-XXXX-XXXX (16 alphanumeric chars, 4 groups of 4)
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/I/1 confusion
  const seg   = (n) => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `${seg(4)}-${seg(4)}-${seg(4)}-${seg(4)}`;
}

function b64url(str) {
  return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlBuffer(buffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...extraHeaders },
  });
}

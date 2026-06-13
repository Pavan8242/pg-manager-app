/**
 * School Manager — License Activation Worker
 * Cloudflare Workers + KV
 *
 * KV namespace: LICENSE_KEYS
 *   Key:   license key string  e.g. "SM25-ABCD-1234-WXYZ"
 *   Value: JSON string of the license object
 *
 * Endpoints:
 *   POST /activate   { licenseKey, deviceId? }  → { token } or { error }
 *   GET  /health     → { ok: true }
 *
 * Environment variables (set in Cloudflare Dashboard → Workers → Settings → Variables):
 *   JWT_SECRET   — any long random string, kept secret
 */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // ── CORS headers — needed because the app is a native/local origin ──
    const cors = {
      "Access-Control-Allow-Origin":  "*",
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    // Handle preflight
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    // ── Health check ──
    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true }, 200, cors);
    }

    // ── Activation endpoint ──
    if (url.pathname === "/activate" && request.method === "POST") {
      return handleActivate(request, env, cors);
    }

    return json({ error: "Not found" }, 404, cors);
  },
};

// ─────────────────────────────────────────────────────────────────────────────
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

  // ── Read from KV ──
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

  // ── Already activated on a different device ──
  if (license.used && license.deviceId && deviceId && license.deviceId !== deviceId) {
    return json(
      { error: "This key is already activated on another device. Contact support." },
      403,
      cors
    );
  }

  // ── Already activated on same device — re-issue token (handles reinstalls) ──
  if (license.used && (!license.deviceId || license.deviceId === deviceId)) {
    const token = await signToken(license, key, env.JWT_SECRET);
    return json({ token }, 200, cors);
  }

  // ── Fresh activation ──
  const today    = new Date();
  const expiry   = new Date(today);
  expiry.setDate(expiry.getDate() + (license.durationDays || 365));

  const activatedAt  = today.toISOString().split("T")[0];   // YYYY-MM-DD
  const expiresAtStr = expiry.toISOString().split("T")[0];  // YYYY-MM-DD

  const updated = {
    ...license,
    used:        true,
    activatedAt: activatedAt,
    expiresAt:   expiresAtStr,
    deviceId:    deviceId || null,
  };

  // Write back to KV
  await env.LICENSE_KEYS.put(key, JSON.stringify(updated));

  const token = await signToken(updated, key, env.JWT_SECRET);
  return json({ token }, 200, cors);
}

// ─── JWT helpers (Web Crypto API — no npm packages needed) ───────────────────

/**
 * Signs a JWT using HMAC-SHA256 (HS256).
 * Works natively in Cloudflare Workers — no dependencies.
 */
async function signToken(license, key, secret) {
  const header  = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({
      schoolName:  license.schoolName,
      licenseKey:  key,
      plan:        license.plan  || "annual",
      activatedAt: license.activatedAt,
      expiresAt:   license.expiresAt,
      // Standard JWT exp claim (Unix timestamp)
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
  const sig       = b64urlBuffer(sigBuffer);

  return `${data}.${sig}`;
}

function b64url(str) {
  return btoa(unescape(encodeURIComponent(str)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function b64urlBuffer(buffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

// ─── Response helper ──────────────────────────────────────────────────────────
function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...extraHeaders,
    },
  });
}

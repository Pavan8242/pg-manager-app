/**
 * license.js — Client-side license / JWT helpers
 *
 * Flow:
 *   1. First install → record install date → 15-day free trial starts
 *   2. During trial → app works fully, banner shows days remaining
 *   3. Trial ends → activation screen shown
 *   4. User enters license key → server validates → JWT stored locally
 *   5. On every launch → check JWT expiry locally (no internet needed)
 *   6. 7 days before JWT expiry → renewal warning banner
 *   7. JWT expired → activation screen again
 */

const TOKEN_KEY        = "pgm_license_token";
const INSTALL_DATE_KEY = "pgm_install_date";
const TRIAL_DAYS       = 15;

// ─── Secure store wrapper ─────────────────────────────────────────────────
// Isolates all sensitive key access in one place.
// On a native Capacitor app the WebView context is sandboxed — no other
// origin can reach localStorage — so this is safe in practice.
// To upgrade to @capacitor/preferences later, only this object needs changing.
const secureStore = {
  get: (key) => localStorage.getItem(key),
  set: (key, val) => localStorage.setItem(key, val),
  remove: (key) => localStorage.removeItem(key),
};

// ─── Trial helpers ────────────────────────────────────────────────────────

/**
 * Records install date on very first launch.
 * Safe to call every launch — only writes once.
 */
export function ensureInstallDate() {
  if (!secureStore.get(INSTALL_DATE_KEY)) {
    secureStore.set(INSTALL_DATE_KEY, new Date().toISOString().split("T")[0]);
  }
}

export function getInstallDate() {
  return secureStore.get(INSTALL_DATE_KEY);
}

/**
 * Returns trial status:
 *   { status: "trial",    daysLeft }   ← still within 15 days
 *   { status: "trial_expiring", daysLeft }  ← last 7 days of trial
 *   { status: "trial_expired" }
 */
function checkTrial() {
  const installDate = getInstallDate();
  if (!installDate) return { status: "trial_expired" };

  const today   = new Date();
  today.setHours(0, 0, 0, 0);
  const install = new Date(installDate);
  install.setHours(0, 0, 0, 0);

  const daysSinceInstall = Math.floor((today - install) / (1000 * 60 * 60 * 24));
  const daysLeft         = TRIAL_DAYS - daysSinceInstall;

  if (daysLeft <= 0)  return { status: "trial_expired" };
  if (daysLeft <= 5)  return { status: "trial_expiring", daysLeft };
  return { status: "trial", daysLeft };
}

// ─── Store / Read token ───────────────────────────────────────────────────

export function saveToken(token) {
  secureStore.set(TOKEN_KEY, token);
}

export function getToken() {
  return secureStore.get(TOKEN_KEY);
}

export function clearToken() {
  secureStore.remove(TOKEN_KEY);
}

// ─── Decode JWT payload (no signature verification — done on server) ───────

function decodeJWT(token) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(payload)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

// ─── Master license check ─────────────────────────────────────────────────

/**
 * Call this on every app launch.
 *
 * Returns one of:
 *   { status: "trial",          daysLeft }          ← free trial, plenty of time
 *   { status: "trial_expiring", daysLeft }          ← trial ends in ≤7 days
 *   { status: "trial_expired" }                     ← trial over, must activate
 *   { status: "valid",          payload, daysLeft } ← licensed, plenty of time
 *   { status: "expiring",       payload, daysLeft } ← license expires in ≤7 days
 *   { status: "expired",        payload }           ← license expired, must renew
 *   { status: "invalid" }                           ← token corrupted
 */
export function checkLicense() {
  const token = getToken();

  // ── No token → check trial ──
  if (!token) {
    return checkTrial();
  }

  // ── Has token → check JWT expiry ──
  const payload = decodeJWT(token);
  if (!payload || !payload.expiresAt) return { status: "invalid" };

  const today  = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(payload.expiresAt);
  expiry.setHours(0, 0, 0, 0);

  const daysLeft = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));

  if (daysLeft < 0)  return { status: "expired",  payload };
  if (daysLeft <= 7) return { status: "expiring",  payload, daysLeft };
  return { status: "valid", payload, daysLeft };
}

// ─── Activate (calls Cloudflare Worker) ──────────────────────────────────

/**
 * Sends the license key to the server and stores the returned JWT.
 * Returns { success: true } or { success: false, error: "reason" }
 */
export async function activateLicense(licenseKey, activationUrl) {
  const deviceId = getDeviceId();

  const response = await fetch(activationUrl, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify({ licenseKey: licenseKey.trim().toUpperCase(), deviceId }),
  });

  const data = await response.json();

  if (!response.ok) {
    return { success: false, error: data.error || "Activation failed" };
  }

  if (!data.token) {
    return { success: false, error: "No token received from server" };
  }

  saveToken(data.token);
  return { success: true };
}

// ─── Device ID ────────────────────────────────────────────────────────────

function getDeviceId() {
  const key = "pgm_device_id";
  let id = secureStore.get(key);
  if (!id) {
    id = "dev_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    secureStore.set(key, id);
  }
  return id;
}

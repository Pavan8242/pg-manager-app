/**
 * fcm.js — FCM token registration for push notifications
 *
 * Flow:
 *   1. App launches and license is valid
 *   2. Request notification permission
 *   3. Get FCM device token from @capacitor-firebase/messaging
 *   4. POST token + device metadata to Cloudflare Worker /register-token
 *   5. Cache token locally — skip re-registration if token unchanged
 *
 * Device metadata stored (no PII — all technical/operational data):
 *   deviceId     — stable random ID generated on first install (sm_device_id)
 *   platform     — "android" or "web"
 *   appVersion   — Capacitor app version string
 *   registeredAt — ISO timestamp of this registration
 */

import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import { Device } from "@capacitor/device";
import { REGISTER_TOKEN_URL } from "../constants.js";

const FCM_TOKEN_SENT_KEY     = "pgm_fcm_token_sent";
const FCM_TOKEN_VERSION_KEY  = "pgm_fcm_token_version";
const LICENSE_KEY_STORAGE    = "pgm_license_token";
const DEVICE_ID_KEY          = "pgm_device_id";

// ─── Secure store wrapper ────────────────────────────────────────────────
const secureStore = {
  get:    (key) => localStorage.getItem(key),
  set:    (key, val) => localStorage.setItem(key, val),
  remove: (key) => localStorage.removeItem(key),
};

/**
 * Main entry point — call this once after license check passes.
 * Safe to call every launch — skips silently if token unchanged.
 * Only runs on native Android — skips in browser/dev mode.
 */
export async function registerFCMToken() {
  // Only works on native Android — skip in browser dev mode
  if (!Capacitor.isNativePlatform()) return;

  try {
    // Lazy-load the plugin — only available on native Android
    const { FirebaseMessaging } = await import("@capacitor-firebase/messaging");

    // Get the FCM token — permission is already granted by requestAppPermissions()
    const { token } = await FirebaseMessaging.getToken();
    if (!token) return;

    // Skip if we already sent this exact token AND app version hasn't changed
    const lastSentToken   = secureStore.get(FCM_TOKEN_SENT_KEY);
    const lastSentVersion = secureStore.get(FCM_TOKEN_VERSION_KEY);
    const appVersion      = await getAppVersion();
    if (lastSentToken === token && lastSentVersion === appVersion) return;

    // Get the license key + property name from stored JWT
    const licenseToken  = secureStore.get(LICENSE_KEY_STORAGE);
    const jwtPayload    = licenseToken ? extractJWTPayload(licenseToken) : null;
    const licenseKey    = jwtPayload?.licenseKey    || null;
    const propertyName  = jwtPayload?.propertyName  || null;

    // Collect device metadata — no PII, purely technical identifiers
    const deviceId   = getOrCreateDeviceId();
    const platform   = Capacitor.getPlatform(); // "android" | "ios" | "web"
    const { deviceName, deviceModel } = await getDeviceInfo();

    // POST token + metadata to Cloudflare Worker
    const response = await fetch(REGISTER_TOKEN_URL, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({
        fcmToken:     token,
        licenseKey,
        propertyName,
        deviceId,
        platform,
        appVersion,
        deviceName,
        deviceModel,
        registeredAt: new Date().toISOString(),
      }),
    });

    if (response.ok) {
      // Cache token + version — re-register if either changes
      secureStore.set(FCM_TOKEN_SENT_KEY,    token);
      secureStore.set(FCM_TOKEN_VERSION_KEY, appVersion);
    }
  } catch {
    // Silently fail — notifications are non-critical
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Returns the stable device ID stored in localStorage.
 * Created on first launch; persists across app sessions.
 */
function getOrCreateDeviceId() {
  let id = secureStore.get(DEVICE_ID_KEY);
  if (!id) {
    id = "dev_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    secureStore.set(DEVICE_ID_KEY, id);
  }
  return id;
}

/**
 * Gets the app version from Capacitor's App plugin.
 * Falls back to "unknown" if not available.
 */
async function getAppVersion() {
  try {
    const info = await CapApp.getInfo();
    return info.version || "unknown";
  } catch {
    return "unknown";
  }
}

/**
 * Gets the device name and model via @capacitor/device.
 * Falls back to null if not available (e.g. web/dev mode).
 */
async function getDeviceInfo() {
  try {
    const info = await Device.getInfo();
    return {
      deviceName:  info.name         || null, // e.g. "Pavan's Phone"
      deviceModel: info.model        || null, // e.g. "Pixel 7"
    };
  } catch {
    return { deviceName: null, deviceModel: null };
  }
}

/**
 * Decodes the JWT payload (base64) and returns the parsed object.
 * Returns null if token is missing or malformed.
 */
function extractJWTPayload(jwtToken) {
  try {
    const parts   = jwtToken.split(".");
    if (parts.length !== 3) return null;
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json    = decodeURIComponent(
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

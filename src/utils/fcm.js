/**
 * fcm.js — FCM token registration for push notifications
 *
 * Flow:
 *   1. App launches and license is valid
 *   2. Request notification permission
 *   3. Get FCM device token from @capacitor-firebase/messaging
 *   4. POST token to Cloudflare Worker /register-token
 *   5. Cache token locally — skip re-registration if token unchanged
 */

import { FirebaseMessaging } from "@capacitor-firebase/messaging";
import { Capacitor } from "@capacitor/core";
import { REGISTER_TOKEN_URL } from "../constants.js";

const FCM_TOKEN_KEY         = "sm_fcm_token";
const FCM_TOKEN_SENT_KEY    = "sm_fcm_token_sent";
const LICENSE_KEY_STORAGE   = "sm_license_token";

/**
 * Main entry point — call this once after license check passes.
 * Safe to call every launch — skips silently if token unchanged.
 * Only runs on native Android — skips in browser/dev mode.
 */
export async function registerFCMToken() {
  // Only works on native Android — skip in browser dev mode
  if (!Capacitor.isNativePlatform()) return;

  try {
    // Request permission (Android 13+ requires explicit permission)
    const { receive } = await FirebaseMessaging.requestPermissions();
    if (receive !== "granted") return;

    // Get the FCM token
    const { token } = await FirebaseMessaging.getToken();
    if (!token) return;

    // Skip if we already sent this exact token
    const lastSentToken = localStorage.getItem(FCM_TOKEN_SENT_KEY);
    if (lastSentToken === token) return;

    // Get the license key from stored JWT (used to identify the school)
    const licenseToken = localStorage.getItem(LICENSE_KEY_STORAGE);
    const licenseKey   = licenseToken ? extractLicenseKey(licenseToken) : null;

    // POST token to Cloudflare Worker
    const response = await fetch(REGISTER_TOKEN_URL, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ fcmToken: token, licenseKey }),
    });

    if (response.ok) {
      // Cache sent token — avoid re-sending on every launch
      localStorage.setItem(FCM_TOKEN_KEY, token);
      localStorage.setItem(FCM_TOKEN_SENT_KEY, token);
    }
  } catch {
    // Silently fail — notifications are non-critical
  }
}

/**
 * Extracts licenseKey from the stored JWT payload (base64 decode).
 * Returns null if token is missing or malformed.
 */
function extractLicenseKey(jwtToken) {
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
    return JSON.parse(json).licenseKey || null;
  } catch {
    return null;
  }
}

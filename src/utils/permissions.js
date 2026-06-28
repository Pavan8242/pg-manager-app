/**
 * permissions.js — Unified runtime permission request for School Manager
 *
 * Requests all permissions the app needs in a single pass, right after login.
 * Called once per install — subsequent launches skip silently if already granted.
 *
 * Permissions handled:
 *   1. POST_NOTIFICATIONS  — push notifications + download notifications (Android 13+)
 *   2. CAMERA              — taking student photos directly from the camera
 *   3. READ/WRITE_EXTERNAL_STORAGE — saving PDFs & backups to Documents (Android ≤ 12)
 *      Android 13+ uses scoped storage — no permission needed for app-specific dirs.
 */

import { Capacitor } from "@capacitor/core";

const PERMS_ASKED_KEY = "sm_permissions_asked_v2"; // bumped so camera prompt shows on existing installs

/**
 * Request all necessary runtime permissions once after login.
 * Safe to call on every launch — skips if already asked before.
 *
 * @param {Function} onNotificationsGranted  - callback to run FCM registration after grant
 */
export async function requestAppPermissions(onNotificationsGranted) {
  if (!Capacitor.isNativePlatform()) return;

  const alreadyAsked = localStorage.getItem(PERMS_ASKED_KEY);
  if (alreadyAsked) {
    // Already asked before — just try to register FCM silently
    // in case the token changed or was cleared
    onNotificationsGranted?.();
    return;
  }

  // Mark as asked so we only show the dialog flow once
  localStorage.setItem(PERMS_ASKED_KEY, "1");

  // ── 1. Notification permission ────────────────────────────────────────
  // Needed by both @capacitor/local-notifications (download alerts) and
  // @capacitor-firebase/messaging (push reminders). Android 13+ requires
  // POST_NOTIFICATIONS to be requested at runtime. On Android < 13 this
  // call resolves immediately with "granted".
  try {
    const { LocalNotifications } = await import("@capacitor/local-notifications");
    const { display } = await LocalNotifications.requestPermissions();
    if (display === "granted") {
      // Notification permission granted — register FCM token
      onNotificationsGranted?.();
    }
  } catch (err) {
    console.debug("Notification permission request failed:", err?.message);
    // Still try FCM — older Android doesn't need the permission prompt
    onNotificationsGranted?.();
  }

  // ── 2. Camera permission ──────────────────────────────────────────────
  // Needed for taking student photos directly with the device camera.
  // Android 6+ requires this at runtime. The WebView <input capture> tag
  // will silently fail without it.
  try {
    // Use Capacitor Camera plugin just to request the permission —
    // we don't use the plugin for capture itself (we use <input capture>)
    const { Camera } = await import("@capacitor/camera");
    const camPerms = await Camera.checkPermissions();
    if (camPerms.camera !== "granted") {
      await Camera.requestPermissions({ permissions: ["camera"] });
    }
  } catch (err) {
    // Plugin not available or permission already handled by OS — ignore
    console.debug("Camera permission request skipped:", err?.message);
  }

  // ── 3. Storage permission (Android 6 – 12 only) ───────────────────────
  // Android 13+ (API 33+) uses scoped storage — apps can write to their
  // own Documents sub-folder without any permission. On Android 6–12 we
  // need WRITE_EXTERNAL_STORAGE to write to the shared Documents folder.
  // We use the Capacitor Filesystem plugin's built-in requestPermissions()
  // which maps to WRITE_EXTERNAL_STORAGE on the native side.
  try {
    const { Filesystem } = await import("@capacitor/filesystem");
    const storagePerms = await Filesystem.checkPermissions();

    if (storagePerms.publicStorage !== "granted") {
      await Filesystem.requestPermissions();
    }
  } catch (err) {
    // Older Capacitor versions or Android 13+ — ignore, not needed
    console.debug("Storage permission request skipped:", err?.message);
  }
}

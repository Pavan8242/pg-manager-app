/**
 * haptics.js — Haptic feedback utility
 *
 * Uses navigator.vibrate (supported on Android WebView).
 * Respects the user's haptic toggle stored in localStorage.
 */

const HAPTIC_KEY = "sm_haptics_enabled";

export function isHapticsEnabled() {
  const v = localStorage.getItem(HAPTIC_KEY);
  return v === null ? true : v === "true"; // default ON
}

export function setHapticsEnabled(val) {
  localStorage.setItem(HAPTIC_KEY, val ? "true" : "false");
}

/**
 * Trigger a haptic pulse.
 * @param {"light"|"medium"|"heavy"} type
 */
export function haptic(type = "light") {
  if (!isHapticsEnabled()) return;
  if (!navigator.vibrate) return;
  const ms = type === "heavy" ? 40 : type === "medium" ? 20 : 10;
  navigator.vibrate(ms);
}

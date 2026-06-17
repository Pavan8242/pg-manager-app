/**
 * haptics.js — Haptic feedback utility
 *
 * Uses @capacitor/haptics on native Android (proper vibration motor control).
 * Falls back to navigator.vibrate for browser/dev mode.
 * Respects the user's haptic toggle stored in localStorage.
 */

import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";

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
export async function haptic(type = "light") {
  if (!isHapticsEnabled()) return;

  if (Capacitor.isNativePlatform()) {
    try {
      if (type === "heavy") {
        await Haptics.impact({ style: ImpactStyle.Heavy });
      } else if (type === "medium") {
        await Haptics.impact({ style: ImpactStyle.Medium });
      } else {
        await Haptics.impact({ style: ImpactStyle.Light });
      }
    } catch {
      // Plugin not available — silently ignore
    }
  } else {
    // Browser fallback
    if (!navigator.vibrate) return;
    const ms = type === "heavy" ? 40 : type === "medium" ? 20 : 10;
    navigator.vibrate(ms);
  }
}

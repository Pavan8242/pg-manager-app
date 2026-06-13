/**
 * autoBackup.js — Auto-backup orchestrator
 *
 * Called on every app launch when auto-backup is enabled.
 * Runs both local (Filesystem) and Google Drive backup in parallel.
 * Backs up at most once per day — won't run again if already done today.
 *
 * Settings stored in localStorage:
 *   sm_autobackup_enabled   "true" / "false"
 *   sm_autobackup_lastdate  "YYYY-MM-DD"
 *   sm_autobackup_drive     "true" / "false"
 */

import { Filesystem, Directory, Encoding } from "@capacitor/filesystem";
import { DB } from "../db.js";
import { isGDriveConnected, uploadToDrive } from "./googleDrive.js";

const KEYS = {
  enabled:  "sm_autobackup_enabled",
  lastDate: "sm_autobackup_lastdate",
  drive:    "sm_autobackup_drive",
};

// ─── Settings helpers ─────────────────────────────────────────────────────

export function isAutoBackupEnabled() {
  return localStorage.getItem(KEYS.enabled) === "true";
}

export function setAutoBackupEnabled(val) {
  localStorage.setItem(KEYS.enabled, val ? "true" : "false");
}

export function isDriveBackupEnabled() {
  return localStorage.getItem(KEYS.drive) === "true";
}

export function setDriveBackupEnabled(val) {
  localStorage.setItem(KEYS.drive, val ? "true" : "false");
}

export function getLastBackupDate() {
  return localStorage.getItem(KEYS.lastDate) || null;
}

function setLastBackupDate(date) {
  localStorage.setItem(KEYS.lastDate, date);
}

// ─── Local backup ─────────────────────────────────────────────────────────

async function saveLocal(filename, jsonString) {
  try {
    await Filesystem.writeFile({
      path:      "SchoolManagerBackups/" + filename,
      data:      jsonString,
      directory: Directory.Documents,
      encoding:  Encoding.UTF8,
      recursive: true,
    });
    return { success: true };
  } catch (err) {
    return { success: false, error: err?.message || "Local save failed" };
  }
}

// ─── Keep only last N local backup files ──────────────────────────────────

async function pruneOldBackups(keepCount = 7) {
  try {
    const result = await Filesystem.readdir({
      path:      "SchoolManagerBackups",
      directory: Directory.Documents,
    });
    const files = (result.files || [])
      .filter((f) => f.name?.endsWith(".json"))
      .sort((a, b) => a.name.localeCompare(b.name)); // oldest first

    const toDelete = files.slice(0, Math.max(0, files.length - keepCount));
    for (const f of toDelete) {
      await Filesystem.deleteFile({
        path:      "SchoolManagerBackups/" + f.name,
        directory: Directory.Documents,
      }).catch(() => {}); // ignore individual delete errors
    }
  } catch {
    // Directory may not exist yet — ignore
  }
}

// ─── Main auto-backup runner ──────────────────────────────────────────────

/**
 * Call this on every app launch.
 * Returns a result object for optional status display.
 *
 * { ran: false }                          — skipped (disabled or already ran today)
 * { ran: true, local, drive }             — ran; each has { success, error? }
 */
export async function runAutoBackup() {
  if (!isAutoBackupEnabled()) return { ran: false, reason: "disabled" };

  const today = DB.today();
  if (getLastBackupDate() === today) return { ran: false, reason: "already_done" };

  const json     = JSON.stringify(DB.exportBackup(), null, 2);
  const filename = `schoolmanager_${today}.json`;

  // Run local and drive in parallel
  const localPromise = saveLocal(filename, json);
  const drivePromise = (isDriveBackupEnabled() && isGDriveConnected())
    ? uploadToDrive(filename, json)
    : Promise.resolve({ success: false, reason: "drive_not_enabled" });

  const [local, drive] = await Promise.all([localPromise, drivePromise]);

  // Only mark as done if at least local succeeded
  if (local.success) {
    setLastBackupDate(today);
    pruneOldBackups(7); // keep last 7 daily backups, don't await
  }

  return { ran: true, local, drive };
}

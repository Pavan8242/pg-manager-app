import React, { useRef, useState, useCallback } from "react";
import emailjs from "@emailjs/browser";
import { Filesystem, Directory, Encoding } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { DB } from "../db.js";
import { readImage } from "../utils.js";
import { Section, Input, ImageUpload, Field, Select } from "../components/UI.jsx";
import {
  isAutoBackupEnabled, setAutoBackupEnabled,
  isDriveBackupEnabled, setDriveBackupEnabled,
  getLastBackupDate,
} from "../utils/autoBackup.js";
import {
  isGDriveConnected, signInWithGoogle, disconnectGDrive,
} from "../utils/googleDrive.js";
import { isHapticsEnabled, setHapticsEnabled, haptic } from "../utils/haptics.js";
import { activateLicense } from "../utils/license.js";
import { ACTIVATION_URL } from "../constants.js";

/* ─────────────────────────────────────────────
   Backup helpers
───────────────────────────────────────────── */

/** Write JSON to Downloads folder via Capacitor Filesystem.
 *  Returns { saved: true, path } on success, { saved: false } on failure. */
async function writeToDownloads(filename, jsonString) {
  try {
    const result = await Filesystem.writeFile({
      path: filename,
      data: jsonString,
      directory: Directory.Documents,   // Maps to app Documents on Android
      encoding: Encoding.UTF8,
      recursive: true,
    });
    return { saved: true, path: result.uri || filename };
  } catch {
    return { saved: false };
  }
}

/** Share the file using the native Android share sheet (Save to Drive, WhatsApp, Files…) */
async function shareFile(filename, jsonString) {
  // First write to a temp location so we have a URI to share
  try {
    const write = await Filesystem.writeFile({
      path: "backup/" + filename,
      data: jsonString,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    const uri = write.uri;
    await Share.share({
      title: "School Manager Backup",
      text: "School Manager data backup — " + filename,
      url: uri,
      dialogTitle: "Save or share backup",
    });
    return true;
  } catch {
    return false;
  }
}

/* ─────────────────────────────────────────────
   SESSION MANAGER
───────────────────────────────────────────── */
function SessionManager({ schoolId, sessions, activeSessionId, onSwitchSession, toast, refresh, askConfirm }) {
  const [showNew,  setShowNew]  = useState(false);
  const [newName,  setNewName]  = useState("");
  const [newStart, setNewStart] = useState("");
  const [newEnd,   setNewEnd]   = useState("");
  const [copyFrom, setCopyFrom] = useState("");
  const [copying,  setCopying]  = useState(null); // session id being confirmed for copy

  const defaultSession = sessions.find((s) => s.isDefault);

  function createSession() {
    if (!newName.trim())          return toast("Enter a session name (e.g. 2025-26)");
    if (!newStart || !newEnd)     return toast("Select start and end date");
    if (newStart >= newEnd)       return toast("End date must be after start date");
    const s = DB.addSession({ schoolId, name: newName.trim(), startDate: newStart, endDate: newEnd });
    if (copyFrom) {
      DB.copySessionData(copyFrom, s.id);
      const fromName = sessions.find((x) => x.id === copyFrom)?.name || "selected session";
      toast(`Session created — data copied from ${fromName}`);
    } else {
      toast("Session created");
    }
    setShowNew(false); setNewName(""); setNewStart(""); setNewEnd(""); setCopyFrom("");
    refresh();
  }

  function copyFromDefault(targetSession) {
    if (!defaultSession) return toast("No default session found");
    DB.copySessionData(defaultSession.id, targetSession.id);
    toast(`Classes, students, staff & fee structure copied from Default → ${targetSession.name}`);
    setCopying(null);
    refresh();
  }

  function deleteSession(s) {
    if (s.isDefault) return toast("Default session cannot be deleted");
    askConfirm(
      "Delete Session",
      `Delete "${s.name}"? All data in this session will be permanently lost.`,
      () => {
        if (s.id === activeSessionId) onSwitchSession(schoolId);
        DB.deleteSession(s.id);
        toast("Session deleted");
        refresh();
      },
    );
  }

  return (
    <div className="card">
      <div className="text-xs text-muted mb-8">ACADEMIC SESSIONS</div>
      {sessions.length === 0 ? (
        <div className="text-sm text-muted" style={{ padding: "6px 0 12px" }}>
          No sessions yet. Your current data is in the default workspace.
          Create a session to manage data year-by-year.
        </div>
      ) : (
        sessions.map((s) => {
          const isActive  = s.id === activeSessionId;
          const isDef     = s.isDefault;
          const isCopying = copying === s.id;
          return (
            <div key={s.id} style={{
              borderRadius: 10, marginBottom: 8,
              background: isActive ? "var(--primary-light)" : "var(--bg)",
              border: `1.5px solid ${isActive ? "var(--primary)" : "var(--border)"}`,
              overflow: "hidden",
            }}>
              {/* Main row */}
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px" }}>
                <div style={{ flex: 1 }}>
                  <div className="font-bold" style={{ fontSize: 14, color: isActive ? "var(--primary)" : "var(--text)" }}>
                    {s.name}
                    {isDef && (
                      <span style={{ marginLeft: 6, fontSize: 10, background: "#e8f5e9", color: "#2e7d32", borderRadius: 6, padding: "2px 7px", fontWeight: 700 }}>
                        DEFAULT
                      </span>
                    )}
                    {isActive && (
                      <span style={{ marginLeft: 6, fontSize: 11, background: "var(--primary)", color: "#fff", borderRadius: 6, padding: "2px 7px" }}>
                        Active
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted" style={{ marginTop: 2 }}>
                    {isDef
                      ? "Original school data — always available"
                      : s.startDate ? `${DB.fmtDate(s.startDate)} → ${DB.fmtDate(s.endDate)}` : ""}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  {!isActive && (
                    <button className="btn btn-outline btn-xs" onClick={() => onSwitchSession(s.id)}>
                      Switch
                    </button>
                  )}
                  {/* Copy from Default — only for non-default sessions */}
                  {!isDef && defaultSession && (
                    <button
                      className="btn btn-outline btn-xs"
                      title="Copy classes, students, staff & fee structure from Default session"
                      onClick={() => setCopying(isCopying ? null : s.id)}
                      style={{ color: "var(--primary)", borderColor: "var(--primary)" }}
                    >
                      ⎘ Copy
                    </button>
                  )}
                  {!isDef && (
                    <button className="btn btn-danger btn-xs" onClick={() => deleteSession(s)}>Del</button>
                  )}
                </div>
              </div>

              {/* Inline copy-from-default confirmation panel */}
              {isCopying && (
                <div style={{
                  borderTop: "1px solid var(--border)",
                  background: "var(--primary-light)",
                  padding: "10px 12px",
                }}>
                  <div className="text-sm font-bold" style={{ color: "var(--primary)", marginBottom: 4 }}>
                    Copy from Default session?
                  </div>
                  <div className="text-xs text-muted" style={{ marginBottom: 10, lineHeight: 1.5 }}>
                    This will <b>overwrite</b> classes, students, staff and fee structure in <b>{s.name}</b> with data from the Default session. Payments, attendance and marks are not affected.
                  </div>
                  <div className="flex gap-8">
                    <button
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => copyFromDefault(s)}
                    >
                      Yes, Copy
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => setCopying(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })
      )}
      {showNew ? (
        <div style={{ marginTop: 8, borderTop: "1px solid var(--border)", paddingTop: 12 }}>
          <div className="font-bold text-sm mb-8">New Session</div>
          <Input label="Session Name *" value={newName} onChange={setNewName} placeholder="e.g. 2025-26" />
          <Input label="Start Date *" type="date" value={newStart} onChange={setNewStart} />
          <Input label="End Date *"   type="date" value={newEnd}   onChange={setNewEnd}   />
          <Field label="Copy Data From (optional)">
            <Select value={copyFrom} onChange={setCopyFrom}
              options={[
                { value: "", label: "-- Start Fresh --" },
                ...sessions.map((s) => ({ value: s.id, label: s.name + (s.isDefault ? " (Default)" : "") })),
              ]} />
          </Field>
          <div className="text-xs text-muted mb-8" style={{ lineHeight: 1.5 }}>
            Copying brings over classes, students, staff and fee structure — not payments, attendance or marks.
          </div>
          <div className="flex gap-8">
            <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={createSession}>Create</button>
            <button className="btn btn-ghost   btn-sm" style={{ flex: 1 }} onClick={() => setShowNew(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <button className="btn btn-outline btn-sm" style={{ marginTop: 8 }} onClick={() => setShowNew(true)}>
          + New Session
        </button>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   BACKUP CARD
───────────────────────────────────────────── */
function BackupCard({ toast, logout, askConfirm }) {
  const [exporting,   setExporting]   = useState(false);
  const [importing,   setImporting]   = useState(false);
  const [autoEnabled, setAutoEnabled] = useState(isAutoBackupEnabled);
  const [driveOn,     setDriveOn]     = useState(isDriveBackupEnabled);
  const [driveConn,   setDriveConn]   = useState(isGDriveConnected);
  const [connecting,  setConnecting]  = useState(false);
  const fileRef = useRef(null);

  const filename    = `schoolmanager_backup_${DB.today()}.json`;
  const lastBackup  = getLastBackupDate();

  // Persist toggle changes
  function toggleAuto(val) {
    setAutoBackupEnabled(val);
    setAutoEnabled(val);
    toast(val ? "Auto-backup enabled" : "Auto-backup disabled");
  }

  function toggleDrive(val) {
    setDriveBackupEnabled(val);
    setDriveOn(val);
  }

  async function connectDrive() {
    setConnecting(true);
    try {
      await signInWithGoogle();
      setDriveConn(true);
      setDriveBackupEnabled(true);
      setDriveOn(true);
      toast("Google Drive connected ✓");
    } catch (err) {
      const msg = err?.message || "Unknown error";
      // Surface network errors more clearly
      if (
        msg.toLowerCase().includes("no internet") ||
        msg.toLowerCase().includes("network") ||
        msg.toLowerCase().includes("could not load") ||
        msg.toLowerCase().includes("failed to load")
      ) {
        toast("⚠️ No internet connection. Connect to Wi-Fi or mobile data and try again.");
      } else {
        toast("Drive connection failed: " + msg);
      }
    } finally {
      setConnecting(false);
    }
  }

  function disconnectDrive() {
    disconnectGDrive();
    setDriveConn(false);
    setDriveOn(false);
    setDriveBackupEnabled(false);
    toast("Google Drive disconnected");
  }

  // ── Manual export ──────────────────────────────────────────
  async function handleExport() {
    setExporting(true);
    try {
      const json = JSON.stringify(DB.exportBackup(), null, 2);

      const { saved, path } = await writeToDownloads(filename, json);
      if (saved) {
        toast(`✓ Saved to Documents: ${filename}`);
        try {
          const canShare = await Share.canShare();
          if (canShare?.value) {
            await Share.share({
              title: "School Manager Backup",
              url: path,
              dialogTitle: "Share or save backup",
            });
          }
        } catch { /* share is optional */ }
        return;
      }

      const shared = await shareFile(filename, json);
      if (shared) return;

      // Browser fallback
      const blob = new Blob([json], { type: "application/json" });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast("Backup downloaded");
    } catch (err) {
      toast("Export failed: " + (err?.message || "Unknown error"));
    } finally {
      setExporting(false);
    }
  }

  // ── Import ─────────────────────────────────────────────────
  function handleImportClick() { fileRef.current?.click(); }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    askConfirm(
      "Restore Backup",
      "This will OVERWRITE all current data with the backup. Are you sure?",
      () => {
        setImporting(true);
        const reader = new FileReader();
        reader.onload = (ev) => {
          try {
            const data = JSON.parse(ev.target.result);
            DB.importBackup(data);
            toast("✓ Backup restored — please login again");
            logout(true);
          } catch {
            toast("Invalid backup file — could not restore");
          } finally {
            setImporting(false);
          }
        };
        reader.onerror = () => { toast("Could not read file"); setImporting(false); };
        reader.readAsText(file);
      },
    );
  }

  return (
    <div className="card">
      <div className="font-bold mb-8">Data Backup &amp; Restore</div>

      {/* ── Auto-backup toggle ── */}
      <div className="backup-toggle-row">
        <div>
          <div className="text-sm font-bold">Auto Backup</div>
          <div className="text-xs text-muted">
            Saves a backup every day automatically
          </div>
          {lastBackup && (
            <div className="text-xs" style={{ color: "var(--success)", marginTop: 3 }}>
              Last backup: {DB.fmtDate(lastBackup)}
            </div>
          )}
        </div>
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={autoEnabled}
            onChange={(e) => toggleAuto(e.target.checked)}
          />
          <span className="toggle-slider" />
        </label>
      </div>

      {/* ── Google Drive section (shown when auto-backup is on) ── */}
      {autoEnabled && (
        <div className="backup-drive-section">
          <div className="backup-toggle-row" style={{ marginBottom: 0 }}>
            <div>
              <div className="text-sm font-bold">Google Drive Backup</div>
              <div className="text-xs text-muted">
                {driveConn
                  ? "Connected — backups saved to \"School Manager Backups\" folder"
                  : "Also save to your Google Drive"}
              </div>
            </div>
            {driveConn && (
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={driveOn}
                  onChange={(e) => toggleDrive(e.target.checked)}
                />
                <span className="toggle-slider" />
              </label>
            )}
          </div>

          {!driveConn ? (
            <button
              className="btn btn-outline btn-sm"
              style={{ marginTop: 10 }}
              onClick={connectDrive}
              disabled={connecting}
            >
              {connecting ? "Connecting…" : "🔗 Connect Google Drive"}
            </button>
          ) : (
            <button
              className="btn btn-ghost btn-sm"
              style={{ marginTop: 8, color: "var(--danger)" }}
              onClick={disconnectDrive}
            >
              Disconnect Drive
            </button>
          )}
        </div>
      )}

      <div style={{ height: 1, background: "var(--border)", margin: "14px 0" }} />

      {/* ── Manual export ── */}
      <div className="text-xs text-muted mb-8" style={{ lineHeight: 1.6 }}>
        Manual backup saves all data to a JSON file you can store anywhere.
      </div>
      <button
        className="btn btn-primary"
        onClick={handleExport}
        disabled={exporting}
        style={{ marginBottom: 10 }}
      >
        {exporting ? "Saving…" : "⬇  Export Backup Now"}
      </button>

      {/* ── Import ── */}
      <button
        className="btn btn-outline"
        onClick={handleImportClick}
        disabled={importing}
      >
        {importing ? "Restoring…" : "⬆  Import / Restore Backup"}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        style={{ display: "none" }}
        onChange={handleFileChange}
      />

      <div className="text-xs text-muted" style={{ marginTop: 10, lineHeight: 1.5 }}>
        Tip: Auto-backup saves to the device Documents folder daily.
        Enable Google Drive to also sync to the cloud automatically.
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   LEGAL — Privacy Policy & Terms
───────────────────────────────────────────── */

const PRIVACY_POLICY = `Privacy Policy
Last updated: June 2026

1. Introduction
School Manager ("the App") is developed and operated by Pavan ("we", "us", or "our"). This Privacy Policy explains how we handle information when you use the App.

2. Data Storage
The App stores all school data — including student records, staff information, fee details, attendance, and exam results — exclusively on your device using local storage. We do not collect, transmit, or store any of this data on our servers.

3. Data We Do Not Collect
We do not collect personal information such as names, email addresses, phone numbers, or financial records. We do not use analytics, advertising SDKs, or tracking tools of any kind.

4. Push Notifications
If you use the App on Android, your device may receive push notifications via Firebase Cloud Messaging (FCM). For this purpose, a device registration token is sent to our secure backend (Cloudflare Workers) solely to deliver notification messages. This token does not identify you personally and is not shared with third parties.

5. Licensing
To use the App beyond the free trial, a license key is required. During activation, your device submits a license key and a device identifier to our backend server to verify and activate the license. No personal data is submitted during this process.

6. Third-Party Services
The App may optionally connect to Google Drive for backup purposes. This connection is initiated solely by you and governed by Google's own Privacy Policy. We do not access or store your Google account credentials.

7. Data Security
All school data remains on your device and is never transmitted to any server during normal use. You are responsible for keeping your device secure and maintaining backups of your data.

8. Children's Privacy
The App is a management tool used by school administrators. It may contain records of minors (students). This data is entered by the school administrator and stored locally on their device only. We do not have access to this data.

9. Changes to This Policy
We may update this Privacy Policy from time to time. Changes will be reflected within the App. Continued use of the App after changes constitutes acceptance of the updated policy.

10. Contact Us
If you have questions about this Privacy Policy, email us at: schoolmanagersupport@gmail.com`;

const TERMS_CONDITIONS = `Terms and Conditions
Last updated: June 2026

1. Acceptance of Terms
By downloading, installing, or using School Manager ("the App"), you agree to be bound by these Terms and Conditions. If you do not agree, do not use the App.

2. License to Use
We grant you a limited, non-exclusive, non-transferable license to use the App for managing your school's administrative records. This license is personal to you and the school for which a valid license key has been activated.

3. Subscription and Payment
The App offers a free trial period of 15 days from the date of first installation. After the trial period, continued use requires a paid subscription. Subscription plans and pricing are communicated directly via WhatsApp or email. Payments are non-refundable unless required by applicable law.

4. License Keys
Each license key is valid for one device and one school only. License keys must not be shared, resold, or transferred without prior written consent. We reserve the right to revoke a license key if misuse is detected.

5. Permitted Use
You may use the App to manage student records, staff data, fees, attendance, exams, and school reports for your own institution. You may not use the App for any unlawful purpose or in a way that infringes the rights of others.

6. Prohibited Use
You must not: (a) reverse engineer, decompile, or modify the App; (b) distribute or resell the App or any part of it; (c) use the App to store or process data in violation of applicable laws; (d) attempt to circumvent the licensing or trial system.

7. Data Responsibility
All data entered into the App is stored locally on your device. You are solely responsible for the accuracy, legality, and security of the data you enter. We are not liable for any loss, corruption, or unauthorised access to data on your device.

8. Backup and Data Loss
We strongly recommend regular backups using the built-in backup feature. We are not responsible for any data loss resulting from device failure, accidental deletion, or failure to maintain backups.

9. Availability and Updates
We reserve the right to update, modify, or discontinue the App at any time. We will make reasonable efforts to notify users of significant changes. Subscription fees do not guarantee uninterrupted access.

10. Limitation of Liability
To the fullest extent permitted by law, we shall not be liable for any indirect, incidental, or consequential damages arising from your use of the App, including but not limited to loss of data, loss of revenue, or business interruption.

11. Governing Law
These Terms are governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the courts in Hyderabad, Telangana, India.

12. Contact Us
For questions regarding these Terms, email us at: schoolmanagersupport@gmail.com`;

function LegalCard() {
  const [open, setOpen] = useState(null); // "privacy" | "terms" | null

  const title   = open === "privacy" ? "Privacy Policy" : "Terms & Conditions";
  const content = open === "privacy" ? PRIVACY_POLICY   : TERMS_CONDITIONS;

  return (
    <>
      <div className="card">
        <div className="text-xs text-muted mb-8">LEGAL</div>
        <button className="legal-row-btn" onClick={() => setOpen("privacy")}>
          <span>Privacy Policy</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M9 18l6-6-6-6"/></svg>
        </button>
        <div style={{ height: 1, background: "var(--border)", margin: "4px 0" }} />
        <button className="legal-row-btn" onClick={() => setOpen("terms")}>
          <span>Terms &amp; Conditions</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M9 18l6-6-6-6"/></svg>
        </button>
      </div>

      {/* Full-screen modal */}
      {open && (
        <div className="legal-modal-overlay">
          <div className="legal-modal">
            <div className="legal-modal-header">
              <span className="legal-modal-title">{title}</span>
              <button className="legal-modal-close" onClick={() => setOpen(null)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
              </button>
            </div>
            <div className="legal-modal-body">
              {content.split("\n").map((line, i) => {
                const isHeading = /^\d+\./.test(line.trim()) || line === line.toUpperCase() && line.trim().length > 3;
                if (!line.trim()) return <div key={i} style={{ height: 8 }} />;
                // Make email tappable
                const emailMatch = line.match(/[\w.]+@[\w.]+/);
                if (emailMatch) {
                  const [before, after] = line.split(emailMatch[0]);
                  return (
                    <p key={i} className="legal-para">
                      {before}
                      <a href={`mailto:${emailMatch[0]}`} style={{ color: "var(--primary)", fontWeight: 600 }}>
                        {emailMatch[0]}
                      </a>
                      {after}
                    </p>
                  );
                }
                return (
                  <p key={i} className={isHeading ? "legal-heading" : "legal-para"}>
                    {line}
                  </p>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ─────────────────────────────────────────────
   LICENSE / ACTIVATION CARD (shown in Settings)
───────────────────────────────────────────── */
function LicenseCard({ licenseStatus, onActivated, toast }) {
  const [key,     setKey]     = useState("");
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  if (!licenseStatus) return null;

  const { status, daysLeft, payload } = licenseStatus;

  // Determine whether to show the key input:
  //  - No valid plan yet (trial or no token) → always show
  //  - Valid / expiring plan → show only when ≤ 10 days left
  const noActivePlan = status === "trial" || status === "trial_expiring" || status === "invalid";
  const nearExpiry   = (status === "expiring" || status === "valid") && (daysLeft ?? Infinity) <= 10;
  const showInput    = noActivePlan || nearExpiry;

  // Progress bar
  let planLabel, barPct, barColor, statusLine;

  if (status === "trial" || status === "trial_expiring") {
    const total = 15;
    const used  = total - (daysLeft ?? 0);
    barPct      = Math.min(100, Math.round((used / total) * 100));
    barColor    = status === "trial_expiring" ? "#e65100" : "#1565c0";
    planLabel   = "Free Trial";
    statusLine  = daysLeft === 1 ? "1 day left" : `${daysLeft} days left`;
  } else if (status === "valid" || status === "expiring") {
    const plan  = payload?.plan || "annual";
    const total = plan === "monthly" ? 30 : plan === "quarterly" ? 90 : 365;
    const act   = payload?.activatedAt ? new Date(payload.activatedAt) : null;
    const used  = act ? Math.floor((new Date() - act) / 86400000) : total - (daysLeft ?? total);
    barPct      = Math.min(100, Math.round((used / total) * 100));
    barColor    = status === "expiring" ? "#e65100" : "#2e7d32";
    planLabel   = plan.charAt(0).toUpperCase() + plan.slice(1) + " Plan";
    statusLine  = daysLeft === 1 ? "1 day left" : `${daysLeft} days left`;
  } else {
    // invalid / trial_expired — no progress bar, only show input
    planLabel  = "No Active Plan";
    barPct     = 0;
    barColor   = "#bdbdbd";
    statusLine = "Enter a key to activate";
  }

  const isUrgent = status === "trial_expiring" || status === "expiring" || nearExpiry;

  // Key input helpers
  function handleKeyInput(val) {
    const raw   = val.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 16);
    const parts = raw.match(/.{1,4}/g) || [];
    setKey(parts.join("-"));
    setError("");
  }

  async function handleActivate() {
    const cleaned = key.replace(/\s/g, "");
    if (cleaned.length < 19) {
      setError("Please enter a complete key (XXXX-XXXX-XXXX-XXXX)");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await activateLicense(cleaned, ACTIVATION_URL);
      if (result.success) {
        setKey("");
        toast("✓ License activated successfully!");
        haptic("light");
        onActivated();
      } else {
        setError(result.error || "Activation failed. Please try again.");
      }
    } catch {
      setError("Could not connect. Please check your internet connection.");
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !loading) handleActivate();
  }

  return (
    <div className={`card settings-license-card${isUrgent ? " urgent" : ""}`}>
      <div className="text-xs text-muted mb-8">SUBSCRIPTION</div>

      {/* Plan label + days */}
      <div className="settings-license-top">
        <span className="settings-license-label">{planLabel}</span>
        <span className={`settings-license-days${isUrgent ? " urgent" : ""}`}>{statusLine}</span>
      </div>

      {/* Progress bar */}
      <div className="settings-license-track">
        <div
          className="settings-license-fill"
          style={{ width: `${barPct}%`, background: barColor }}
        />
      </div>

      {/* Activation key input — shown when no valid plan or nearing expiry */}
      {showInput && (
        <div className="settings-license-input-wrap">
          <div className="text-xs text-muted" style={{ marginBottom: 6, lineHeight: 1.5 }}>
            {nearExpiry
              ? "⚠️ Your plan expires soon. Enter a new key to renew."
              : status === "trial" || status === "trial_expiring"
                ? "Enter a license key to activate a plan."
                : "Enter your license key to activate."}
          </div>
          <input
            className={`form-control activation-key-input${error ? " input-error" : ""}`}
            type="text"
            placeholder="XXXX-XXXX-XXXX-XXXX"
            value={key}
            onChange={(e) => handleKeyInput(e.target.value)}
            onKeyDown={handleKeyDown}
            autoCapitalize="characters"
            spellCheck={false}
            disabled={loading}
            maxLength={19}
            style={{ marginBottom: 8 }}
          />
          {error && <div className="activation-error" style={{ marginBottom: 8 }}>{error}</div>}
          <button
            className="btn btn-primary"
            style={{ width: "100%" }}
            onClick={handleActivate}
            disabled={loading || key.replace(/[^A-Za-z0-9]/g, "").length < 16}
          >
            {loading ? "Activating…" : "Activate Key"}
          </button>
          <p className="activation-help" style={{ marginTop: 10, marginBottom: 0, fontSize: 12 }}>
            Need a key? Contact us on{" "}
            <a href="https://wa.me/917981673320" target="_blank" rel="noreferrer">
              WhatsApp
            </a>
          </p>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   SETTINGS PAGE
───────────────────────────────────────────── */
export function SettingsPage({
  school, updateSchool, toast, logout,
  sessions = [], activeSessionId, onSwitchSession, schoolId, refresh,
  licenseStatus, onLicenseActivated, askConfirm,
}) {
  const [name,       setName]       = useState(school.name);
  const [logo,       setLogo]       = useState(school.logo || "");
  const [pass,       setPass]       = useState({ old: "", next: "", confirm: "" });
  const [deletePass, setDeletePass] = useState("");

  async function onLogo(e) {
    // School logo is small and used in print headers — keep as base64 for portability
    setLogo(await readImage(e.target.files[0]));
  }

  function saveProfile() {
    if (name.trim().length < 3) return toast("Enter a valid school name");
    try {
      updateSchool({ name: name.trim(), logo });
      toast("School profile updated");
      haptic("light");
    } catch (e) {
      toast(e.message || "Failed to save. Try a smaller image.");
    }
  }

  function changePassword() {
    if (!pass.old || !pass.next || !pass.confirm) return toast("Fill all fields");
    if (pass.old !== school.password)             return toast("Current password is wrong");
    if (pass.next !== pass.confirm)               return toast("New passwords do not match");
    if (pass.next.length < 4)                     return toast("Password must be at least 4 characters");
    updateSchool({ password: pass.next });
    setPass({ old: "", next: "", confirm: "" });
    toast("Password updated");
    haptic("light");
  }

  function deleteAll() {
    if (deletePass !== school.password) return toast("Password is incorrect");
    DB.deleteSchool(school.id);
    toast("All data deleted");
    logout(true);
  }

  return (
    <>
      <Section title="Settings" />

      {/* License / Activation card — always visible */}
      <LicenseCard
        licenseStatus={licenseStatus}
        onActivated={onLicenseActivated}
        toast={toast}
      />

      <SessionManager
        schoolId={schoolId}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSwitchSession={onSwitchSession}
        toast={toast}
        refresh={refresh}
        askConfirm={askConfirm}
      />

      {/* School profile */}
      <div className="card">
        <div className="text-xs text-muted mb-8">SCHOOL PROFILE</div>
        <ImageUpload image={logo} label="Logo" onChange={onLogo} />
        <Input label="School Name" value={name} onChange={setName} />
        <div className="text-sm text-muted mt-8">
          Username: <b>{school.username}</b>
        </div>
        <button className="btn btn-primary mt-12" onClick={saveProfile}>
          Save Profile
        </button>
      </div>

      {/* Password */}
      <div className="card">
        <div className="font-bold mb-8">Change Password</div>
        <Input label="Current Password" type="password" value={pass.old}     onChange={(v) => setPass({ ...pass, old:     v })} />
        <Input label="New Password"     type="password" value={pass.next}    onChange={(v) => setPass({ ...pass, next:    v })} />
        <Input label="Confirm Password" type="password" value={pass.confirm} onChange={(v) => setPass({ ...pass, confirm: v })} />
        <button className="btn btn-primary" onClick={changePassword}>
          Update Password
        </button>
      </div>

      {/* Backup */}
      <BackupCard toast={toast} logout={logout} askConfirm={askConfirm} />

      {/* Danger zone */}
      <div className="card">
        <div className="font-bold mb-8" style={{ color: "var(--danger)" }}>Danger Zone</div>
        <Input
          label="Enter Password to Confirm"
          type="password"
          value={deletePass}
          onChange={setDeletePass}
        />
        <button className="btn btn-danger" onClick={deleteAll}>
          Delete All School Data
        </button>
      </div>

      {/* Legal */}
      <LegalCard />

      {/* Haptic feedback */}
      <HapticCard />

      {/* Storage usage */}
      <StorageCard />

      {/* About */}
      <AboutCard />
    </>
  );
}

/* ─────────────────────────────────────────────
   HAPTIC FEEDBACK CARD
───────────────────────────────────────────── */
function HapticCard() {
  const [enabled, setEnabled] = useState(isHapticsEnabled);

  function toggle(val) {
    setHapticsEnabled(val);
    setEnabled(val);
    // Temporarily override to give feedback even when turning ON from OFF
    if (val && navigator.vibrate) navigator.vibrate(15);
  }

  return (
    <div className="card">
      <div className="text-xs text-muted mb-8">PREFERENCES</div>
      <div className="backup-toggle-row" style={{ marginBottom: 0 }}>
        <div>
          <div className="text-sm font-bold">Haptic Feedback</div>
          <div className="text-xs text-muted">Vibration on button interactions</div>
        </div>
        <label className="toggle-switch">
          <input type="checkbox" checked={enabled} onChange={(e) => toggle(e.target.checked)} />
          <span className="toggle-slider" />
        </label>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   STORAGE WARNING (only shown at 90%+)
───────────────────────────────────────────── */
function StorageCard() {
  let usedBytes = 0;
  try {
    for (const key of Object.keys(localStorage)) {
      usedBytes += (localStorage.getItem(key) || "").length * 2;
    }
  } catch { /* ignore */ }

  const pct = Math.min(100, Math.round((usedBytes / (5 * 1024 * 1024)) * 100));
  if (pct < 90) return null; // only show when nearly full

  return (
    <div className="card" style={{ background: "var(--danger-light)", border: "1px solid rgba(198,40,40,0.25)" }}>
      <div className="font-bold mb-8" style={{ color: "var(--danger)" }}>⚠️ Storage Almost Full</div>
      <div className="text-sm" style={{ color: "var(--danger)", lineHeight: 1.5 }}>
        Your app storage is {pct}% full. Export a backup and consider removing student photos to free up space.
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   ABOUT CARD
───────────────────────────────────────────── */
const EMAILJS_SERVICE_ID  = import.meta.env.VITE_EMAILJS_SERVICE_ID  ?? "";
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID ?? "";
const EMAILJS_PUBLIC_KEY  = import.meta.env.VITE_EMAILJS_PUBLIC_KEY  ?? "";

// EmailJS v4+ requires init() before send()
emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });

const EMPTY_FORM = { name: "", email: "", phone: "", message: "" };

function AboutCard() {
  const [showContact, setShowContact] = useState(false);
  const [formData, setFormData]       = useState(EMPTY_FORM);
  const [status, setStatus]           = useState("idle"); // idle | sending | success | error
  const [errorMsg, setErrorMsg]       = useState("");

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.message.trim()) {
      setErrorMsg("Name and message are required.");
      return;
    }

    // Guard: EmailJS credentials must be configured
    if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY) {
      setStatus("error");
      setErrorMsg("Email service is not configured. Please email us directly at schoolmanagersupport@gmail.com");
      return;
    }

    setStatus("sending");
    setErrorMsg("");
    try {
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        {
          name:    formData.name,
          email:   formData.email,
          phone:   formData.phone,
          message: formData.message,
          time:    new Date().toLocaleString(),
        }
      );
      setStatus("success");
      setFormData(EMPTY_FORM);
    } catch (err) {
      console.error("EmailJS error full:", JSON.stringify(err), err?.status, err?.text, err?.message);
      setStatus("error");
      const msg = (err?.text || err?.message || "").toLowerCase();
      const status = err?.status;
      if (status === 400 || msg.includes("service") || msg.includes("template") || msg.includes("key") || msg.includes("user")) {
        setErrorMsg(`Config error (${status || ""}): ${err?.text || err?.message || "Check your EmailJS service/template IDs"}`);
      } else if (msg.includes("network") || msg.includes("fetch") || msg.includes("failed to fetch")) {
        setErrorMsg("Network error. Please check your internet connection and try again.");
      } else {
        setErrorMsg(`Failed to send (${status || "unknown"}): ${err?.text || err?.message || "Unknown error"}`);
      }
    }
  }, [formData]);

  const resetContact = useCallback(() => {
    setShowContact(false);
    setStatus("idle");
    setFormData(EMPTY_FORM);
    setErrorMsg("");
  }, []);

  return (
    <div className="card about-card">
      <div className="about-app-name">School Manager</div>
      <div className="about-version">Version 1.0.0</div>
      <div className="about-tagline">Fully Offline · Secure · Fast</div>

      <div className="about-divider" />

      {/* Contact Us toggle */}
      {!showContact ? (
        <button
          className="btn btn-primary"
          style={{ width: "100%", marginBottom: 8 }}
          onClick={() => setShowContact(true)}
        >
          📩 Contact Us
        </button>
      ) : (
        <div className="contact-form-wrap">
          <div className="contact-form-header">
            <span style={{ fontWeight: 700, fontSize: 15 }}>Contact Us</span>
            <button
              className="contact-form-close"
              onClick={resetContact}
              aria-label="Close"
            >
              ✕
            </button>
          </div>

          {status === "success" ? (
            <div className="contact-success">
              <div style={{ fontSize: 36, marginBottom: 8 }}>✅</div>
              <div style={{ fontWeight: 700, fontSize: 15, color: "var(--success)" }}>
                Message sent!
              </div>
              <div style={{ fontSize: 13, color: "var(--text-2)", marginTop: 4 }}>
                We'll get back to you soon.
              </div>
              <button
                className="btn btn-outline"
                style={{ marginTop: 14, width: "100%" }}
                onClick={resetContact}
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div className="contact-field">
                <label className="contact-label">Name *</label>
                <input
                  className="form-control"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Your name"
                  autoComplete="name"
                  required
                />
              </div>
              <div className="contact-field">
                <label className="contact-label">Email</label>
                <input
                  className="form-control"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="your@email.com"
                  autoComplete="email"
                />
              </div>
              <div className="contact-field">
                <label className="contact-label">Phone</label>
                <input
                  className="form-control"
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                  autoComplete="tel"
                />
              </div>
              <div className="contact-field">
                <label className="contact-label">Message *</label>
                <textarea
                  className="form-control"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="How can we help you?"
                  rows={4}
                  style={{ resize: "vertical", minHeight: 90 }}
                  required
                />
              </div>
              {errorMsg && (
                <div className="activation-error" style={{ marginBottom: 8 }}>
                  {errorMsg}
                  {status === "error" && (
                    <div style={{ marginTop: 6, fontSize: 12 }}>
                      Or email us directly:{" "}
                      <a
                        href="mailto:schoolmanagersupport@gmail.com"
                        style={{ color: "var(--primary)", textDecoration: "underline" }}
                      >
                        schoolmanagersupport@gmail.com
                      </a>
                    </div>
                  )}
                </div>
              )}
              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: "100%" }}
                disabled={status === "sending"}
              >
                {status === "sending" ? "Sending…" : "Send Message"}
              </button>
            </form>
          )}
        </div>
      )}

      <div className="about-divider" />
      <div className="text-xs text-muted text-center" style={{ lineHeight: 1.6 }}>
        © 2026 School Manager. All rights reserved.
      </div>
    </div>
  );
}

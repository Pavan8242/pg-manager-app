import React, { useRef, useState } from "react";
import { Filesystem, Directory, Encoding } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { DB } from "../db.js";
import { readImage } from "../utils.js";
import { RUPEE } from "../constants.js";
import { Section, Input, ImageUpload, Field, Select } from "../components/UI.jsx";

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
function SessionManager({ schoolId, sessions, activeSessionId, onSwitchSession, toast, refresh }) {
  const [showNew,  setShowNew]  = useState(false);
  const [newName,  setNewName]  = useState("");
  const [newStart, setNewStart] = useState("");
  const [newEnd,   setNewEnd]   = useState("");
  const [copyFrom, setCopyFrom] = useState("");

  function createSession() {
    if (!newName.trim())          return toast("Enter a session name (e.g. 2025-26)");
    if (!newStart || !newEnd)     return toast("Select start and end date");
    if (newStart >= newEnd)       return toast("End date must be after start date");
    const s = DB.addSession({ schoolId, name: newName.trim(), startDate: newStart, endDate: newEnd });
    if (copyFrom) {
      DB.copySessionData(copyFrom, s.id);
      toast("Session created and data copied");
    } else {
      toast("Session created");
    }
    setShowNew(false); setNewName(""); setNewStart(""); setNewEnd(""); setCopyFrom("");
    refresh();
  }

  function deleteSession(s) {
    if (s.isDefault) return toast("Default session cannot be deleted");
    if (!window.confirm(`Delete session "${s.name}"? All data in this session will be lost.`)) return;
    if (s.id === activeSessionId) onSwitchSession(schoolId);
    DB.deleteSession(s.id);
    toast("Session deleted");
    refresh();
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
          return (
            <div key={s.id} style={{
              display: "flex", alignItems: "center", gap: 10,
              padding: "10px 12px", borderRadius: 10, marginBottom: 8,
              background: isActive ? "var(--primary-light)" : "var(--bg)",
              border: `1.5px solid ${isActive ? "var(--primary)" : "var(--border)"}`,
            }}>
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
                {!isDef && (
                  <button className="btn btn-danger btn-xs" onClick={() => deleteSession(s)}>Del</button>
                )}
              </div>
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
function BackupCard({ toast, logout }) {
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef(null);

  const filename = `schoolmanager_backup_${DB.today()}.json`;

  async function handleExport() {
    setExporting(true);
    try {
      const json = JSON.stringify(DB.exportBackup(), null, 2);

      // 1. Try writing to Documents folder (shows in device Files app)
      const { saved, path } = await writeToDownloads(filename, json);

      if (saved) {
        toast(`✓ Saved to Documents: ${filename}`);
        // Also offer share so user can move it anywhere
        try {
          const canShare = await Share.canShare();
          if (canShare?.value) {
            await Share.share({
              title: "School Manager Backup",
              url: path,
              dialogTitle: "Share or save backup",
            });
          }
        } catch {
          // share is optional — ignore if it fails
        }
        return;
      }

      // 2. Fallback: share sheet (user picks where to save — Drive, Files, WhatsApp…)
      const shared = await shareFile(filename, json);
      if (shared) return;

      // 3. Final fallback: browser download (works on desktop/web)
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

  function handleImportClick() {
    fileRef.current?.click();
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    // Reset input so same file can be picked again
    e.target.value = "";

    if (!window.confirm(
      "This will OVERWRITE all current data with the backup.\n\nAre you sure?",
    )) return;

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
    reader.onerror = () => {
      toast("Could not read file");
      setImporting(false);
    };
    reader.readAsText(file);
  }

  return (
    <div className="card">
      <div className="font-bold mb-8">Data Backup & Restore</div>
      <div className="text-xs text-muted mb-8" style={{ lineHeight: 1.6 }}>
        Backup saves all schools, students, fees, attendance and marks to a JSON file.
        Keep it safe — you can restore it anytime.
      </div>

      {/* Export */}
      <button
        className="btn btn-primary"
        onClick={handleExport}
        disabled={exporting}
        style={{ marginBottom: 10 }}
      >
        {exporting ? "Saving…" : "⬇  Export Backup"}
      </button>

      {/* Import */}
      <button
        className="btn btn-outline"
        onClick={handleImportClick}
        disabled={importing}
      >
        {importing ? "Restoring…" : "⬆  Import / Restore Backup"}
      </button>

      {/* Hidden file input */}
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        style={{ display: "none" }}
        onChange={handleFileChange}
      />

      <div className="text-xs text-muted" style={{ marginTop: 10, lineHeight: 1.5 }}>
        Tip: Export saves to the device Documents folder. You can also share it to
        Google Drive, WhatsApp, email, etc. via the share sheet.
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   SETTINGS PAGE
───────────────────────────────────────────── */
export function SettingsPage({
  school, updateSchool, toast, logout,
  sessions = [], activeSessionId, onSwitchSession, schoolId, refresh,
}) {
  const [name,       setName]       = useState(school.name);
  const [logo,       setLogo]       = useState(school.logo || "");
  const [pass,       setPass]       = useState({ old: "", next: "", confirm: "" });
  const [deletePass, setDeletePass] = useState("");

  async function onLogo(e) { setLogo(await readImage(e.target.files[0])); }

  function saveProfile() {
    if (name.trim().length < 3) return toast("Enter a valid school name");
    try {
      updateSchool({ name: name.trim(), logo });
      toast("School profile updated");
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

      <SessionManager
        schoolId={schoolId}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSwitchSession={onSwitchSession}
        toast={toast}
        refresh={refresh}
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
      <BackupCard toast={toast} logout={logout} />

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

      <div className="card text-center text-muted">
        <div className="text-sm">School Manager v1.0</div>
        <div className="text-xs mt-8">Fully Offline · React + Capacitor</div>
      </div>
    </>
  );
}

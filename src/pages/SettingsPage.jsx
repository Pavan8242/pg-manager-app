import React, { useState } from "react";
import { DB } from "../db.js";
import { readImage } from "../utils.js";
import { RUPEE } from "../constants.js";
import { Section, Input, ImageUpload, Field, Select } from "../components/UI.jsx";

/* ── SESSION MANAGER ── */
function SessionManager({ schoolId, sessions, activeSessionId, onSwitchSession, toast, refresh }) {
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState("");
  const [newStart, setNewStart] = useState("");
  const [newEnd, setNewEnd] = useState("");
  const [copyFrom, setCopyFrom] = useState("");

  function createSession() {
    if (!newName.trim()) return toast("Enter a session name (e.g. 2025-26)");
    if (!newStart || !newEnd) return toast("Select start and end date");
    if (newStart >= newEnd) return toast("End date must be after start date");
    const s = DB.addSession({ schoolId, name: newName.trim(), startDate: newStart, endDate: newEnd });
    if (copyFrom) {
      DB.copySessionData(copyFrom, s.id);
      toast("Session created and data copied");
    } else {
      toast("Session created");
    }
    setShowNew(false);
    setNewName("");
    setNewStart("");
    setNewEnd("");
    setCopyFrom("");
    refresh();
  }

  function deleteSession(s) {
    if (!window.confirm(`Delete session "${s.name}"? All data in this session will be lost.`)) return;
    // If deleting active session, switch to school-level namespace
    if (s.id === activeSessionId) {
      onSwitchSession(schoolId);
    }
    DB.deleteSession(s.id);
    toast("Session deleted");
    refresh();
  }

  return (
    <div className="card">
      <div className="text-xs text-muted mb-8">ACADEMIC SESSIONS</div>

      {sessions.length === 0 ? (
        <div className="text-sm text-muted" style={{ padding: "6px 0 12px" }}>
          No sessions created yet. Your current data is in the default workspace.
          Create a session to manage data year-by-year.
        </div>
      ) : (
        sessions.map((s) => {
          const isActive = s.id === activeSessionId;
          return (
            <div
              key={s.id}
              style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "10px 12px", borderRadius: 10, marginBottom: 8,
                background: isActive ? "var(--primary-light)" : "var(--bg)",
                border: `1.5px solid ${isActive ? "var(--primary)" : "var(--border)"}`,
              }}
            >
              <div style={{ flex: 1 }}>
                <div className="font-bold" style={{ fontSize: 14, color: isActive ? "var(--primary)" : "var(--text)" }}>
                  {s.name}
                  {isActive && <span style={{ marginLeft: 6, fontSize: 11, background: "var(--primary)", color: "#fff", borderRadius: 6, padding: "2px 7px" }}>Active</span>}
                </div>
                <div className="text-xs text-muted" style={{ marginTop: 2 }}>
                  {s.startDate ? `${DB.fmtDate(s.startDate)} → ${DB.fmtDate(s.endDate)}` : ""}
                </div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                {!isActive && (
                  <button
                    className="btn btn-outline btn-xs"
                    onClick={() => onSwitchSession(s.id)}
                  >
                    Switch
                  </button>
                )}
                <button
                  className="btn btn-danger btn-xs"
                  onClick={() => deleteSession(s)}
                >
                  Del
                </button>
              </div>
            </div>
          );
        })
      )}

      {showNew ? (
        <div style={{ marginTop: 8, borderTop: "1px solid var(--border)", paddingTop: 12 }}>
          <div className="font-bold text-sm mb-8">New Session</div>
          <Input label="Session Name *" value={newName} onChange={setNewName} placeholder="e.g. 2025-26 or April 2025" />
          <Input label="Start Date *" type="date" value={newStart} onChange={setNewStart} />
          <Input label="End Date *" type="date" value={newEnd} onChange={setNewEnd} />
          {sessions.length > 0 && (
            <Field label="Copy Data From (optional)">
              <Select
                value={copyFrom}
                onChange={setCopyFrom}
                options={[
                  { value: "", label: "-- Start Fresh --" },
                  ...sessions.map((s) => ({ value: s.id, label: s.name })),
                ]}
              />
            </Field>
          )}
          <div className="text-xs text-muted mb-8" style={{ lineHeight: 1.5 }}>
            Copying will bring over classes, students, staff and fee structure — not payments, attendance or marks.
          </div>
          <div className="flex gap-8">
            <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={createSession}>Create</button>
            <button className="btn btn-ghost btn-sm" style={{ flex: 1 }} onClick={() => setShowNew(false)}>Cancel</button>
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

/* ── SETTINGS PAGE ── */
export function SettingsPage({ school, updateSchool, toast, logout, sessions = [], activeSessionId, onSwitchSession, schoolId, refresh }) {
  const [name, setName] = useState(school.name);
  const [logo, setLogo] = useState(school.logo || "");
  const [pass, setPass] = useState({ old: "", next: "", confirm: "" });
  const [deletePass, setDeletePass] = useState("");

  async function onLogo(e) {
    setLogo(await readImage(e.target.files[0]));
  }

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
    if (!pass.old || !pass.next || !pass.confirm)
      return toast("Fill all fields");
    if (pass.old !== school.password) return toast("Current password is wrong");
    if (pass.next !== pass.confirm) return toast("New passwords do not match");
    if (pass.next.length < 4)
      return toast("Password must be at least 4 characters");
    updateSchool({ password: pass.next });
    setPass({ old: "", next: "", confirm: "" });
    toast("Password updated");
  }

  function exportBackup() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(DB.exportBackup(), null, 2)], {
        type: "application/json",
      }),
    );
    a.download = "schoolmanager_backup_" + DB.today() + ".json";
    a.click();
    toast("Backup exported");
  }

  function importBackup(e) {
    const file = e.target.files[0];
    if (!file || !window.confirm("This will overwrite ALL data. Are you sure?"))
      return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        DB.importBackup(JSON.parse(ev.target.result));
        toast("Restored — please login again");
        logout(true);
      } catch {
        toast("Invalid backup file");
      }
    };
    reader.readAsText(file);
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

      {/* Session Management */}
      <SessionManager
        schoolId={schoolId}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSwitchSession={onSwitchSession}
        toast={toast}
        refresh={refresh}
      />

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

      <div className="card">
        <div className="font-bold mb-8">Change Password</div>
        <Input
          label="Current Password"
          type="password"
          value={pass.old}
          onChange={(v) => setPass({ ...pass, old: v })}
        />
        <Input
          label="New Password"
          type="password"
          value={pass.next}
          onChange={(v) => setPass({ ...pass, next: v })}
        />
        <Input
          label="Confirm Password"
          type="password"
          value={pass.confirm}
          onChange={(v) => setPass({ ...pass, confirm: v })}
        />
        <button className="btn btn-primary" onClick={changePassword}>
          Update Password
        </button>
      </div>

      <div className="card">
        <div className="font-bold mb-8">Data Backup</div>
        <button className="btn btn-outline" onClick={exportBackup}>
          Export Backup (.json)
        </button>
        <label className="btn btn-ghost mt-12" style={{ cursor: "pointer" }}>
          Import / Restore Backup
          <input
            type="file"
            accept=".json"
            style={{ display: "none" }}
            onChange={importBackup}
          />
        </label>
      </div>

      <div className="card">
        <div className="font-bold mb-8" style={{ color: "var(--danger)" }}>
          Danger Zone
        </div>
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

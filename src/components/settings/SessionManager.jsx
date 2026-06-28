import React, { useState } from "react";
import { DB } from "../../db.js";
import { Input, Field, Select } from "../UI.jsx";

export function SessionManager({ schoolId, sessions, activeSessionId, onSwitchSession, toast, refresh, askConfirm }) {
  const [showNew,  setShowNew]  = useState(false);
  const [newName,  setNewName]  = useState("");
  const [newStart, setNewStart] = useState("");
  const [newEnd,   setNewEnd]   = useState("");
  const [copyFrom, setCopyFrom] = useState("");
  const [copying,  setCopying]  = useState(null);

  const defaultSession = sessions.find((s) => s.isDefault);

  function createSession() {
    if (!newName.trim())      return toast("Enter a session name (e.g. 2025-26)");
    if (!newStart || !newEnd) return toast("Select start and end date");
    if (newStart >= newEnd)   return toast("End date must be after start date");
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
                    {isDef ? "Original school data — always available"
                           : s.startDate ? `${DB.fmtDate(s.startDate)} → ${DB.fmtDate(s.endDate)}` : ""}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  {!isActive && (
                    <button className="btn btn-outline btn-xs" onClick={() => onSwitchSession(s.id)}>Switch</button>
                  )}
                  {!isDef && defaultSession && (
                    <button className="btn btn-outline btn-xs"
                      title="Copy classes, students, staff & fee structure from Default session"
                      onClick={() => setCopying(isCopying ? null : s.id)}
                      style={{ color: "var(--primary)", borderColor: "var(--primary)" }}>
                      ⎘ Copy
                    </button>
                  )}
                  {!isDef && (
                    <button className="btn btn-danger btn-xs" onClick={() => deleteSession(s)}>Del</button>
                  )}
                </div>
              </div>

              {isCopying && (
                <div style={{ borderTop: "1px solid var(--border)", background: "var(--primary-light)", padding: "10px 12px" }}>
                  <div className="text-sm font-bold" style={{ color: "var(--primary)", marginBottom: 4 }}>
                    Copy from Default session?
                  </div>
                  <div className="text-xs text-muted" style={{ marginBottom: 10, lineHeight: 1.5 }}>
                    This will <b>overwrite</b> classes, students, staff and fee structure in <b>{s.name}</b> with data
                    from the Default session. Payments, attendance and marks are not affected.
                  </div>
                  <div className="flex gap-8">
                    <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => copyFromDefault(s)}>
                      Yes, Copy
                    </button>
                    <button className="btn btn-ghost btn-sm" style={{ flex: 1 }} onClick={() => setCopying(null)}>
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
          <Input label="End Date *"   type="date" value={newEnd}   onChange={setNewEnd} />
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

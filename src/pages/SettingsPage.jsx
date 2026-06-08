import React, { useState } from "react";
import { DB } from "../db.js";
import { readImage } from "../utils.js";
import { RUPEE } from "../constants.js";
import { Section, Input, ImageUpload } from "../components/UI.jsx";

export function SettingsPage({ school, updateSchool, toast, logout }) {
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

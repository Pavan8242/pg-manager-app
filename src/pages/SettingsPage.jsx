import React, { useState } from "react";
import { DB, hashPassword } from "../db.js";
import { readImage } from "../utils.js";
import { Section, Input, ImageUpload } from "../components/UI.jsx";
import { haptic } from "../utils/haptics.js";
import { LicenseCard }    from "../components/settings/LicenseCard.jsx";
import { SessionManager } from "../components/settings/SessionManager.jsx";
import { BackupCard }     from "../components/settings/BackupCard.jsx";
import { LegalCard }      from "../components/settings/LegalCard.jsx";
import { HapticCard }     from "../components/settings/HapticCard.jsx";
import { StorageCard }    from "../components/settings/StorageCard.jsx";
import { AboutCard }      from "../components/settings/AboutCard.jsx";

export function SettingsPage({
  school, updateSchool, toast, logout,
  sessions = [], activeSessionId, onSwitchSession, schoolId, refresh,
  licenseStatus, onLicenseActivated, askConfirm, openSubscription,
}) {
  const [name,       setName]       = useState(school.name);
  const [adminName,  setAdminName]  = useState(school.adminName || "");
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
      updateSchool({ name: name.trim(), logo, adminName: adminName.trim() });
      toast("School profile updated");
      haptic("light");
    } catch (e) {
      toast(e.message || "Failed to save. Try a smaller image.");
    }
  }

  async function changePassword() {
    if (!pass.old || !pass.next || !pass.confirm) return toast("Fill all fields");
    if (pass.next !== pass.confirm)               return toast("New passwords do not match");
    if (pass.next.length < 4)                     return toast("Password must be at least 4 characters");
    const hashedOld = await hashPassword(pass.old);
    if (hashedOld !== school.password)            return toast("Current password is wrong");
    const hashedNew = await hashPassword(pass.next);
    updateSchool({ password: hashedNew });
    setPass({ old: "", next: "", confirm: "" });
    toast("Password updated");
    haptic("light");
  }

  async function deleteAll() {
    const hashedInput = await hashPassword(deletePass);
    if (hashedInput !== school.password) return toast("Password is incorrect");
    DB.deleteSchool(school.id);
    toast("All data deleted");
    logout(true);
  }

  return (
    <>
      <Section title="Settings" />

      <LicenseCard
        licenseStatus={licenseStatus}
        onActivated={onLicenseActivated}
        toast={toast}
        openSubscription={openSubscription}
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
        <Input label="Admin Name" value={adminName} onChange={setAdminName} placeholder={school.username} />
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

      <LegalCard />
      <HapticCard />
      <StorageCard />
      <AboutCard />
    </>
  );
}

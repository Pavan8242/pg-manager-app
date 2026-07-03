import React, { useRef, useState } from "react";
import { Filesystem, Directory, Encoding } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { DB } from "../../db.js";
import {
  isAutoBackupEnabled, setAutoBackupEnabled,
  isDriveBackupEnabled, setDriveBackupEnabled,
  getLastBackupDate,
} from "../../utils/autoBackup.js";
import {
  isGDriveConnected, signInWithGoogle, disconnectGDrive,
  listDriveBackups, downloadDriveFile,
} from "../../utils/googleDrive.js";

/** Write JSON to Documents folder via Capacitor Filesystem. */
async function writeToDownloads(filename, jsonString) {
  try {
    const result = await Filesystem.writeFile({
      path: filename,
      data: jsonString,
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    return { saved: true, path: result.uri || filename };
  } catch {
    return { saved: false };
  }
}

/** Share the file using the native Android share sheet. */
async function shareFile(filename, jsonString) {
  try {
    const write = await Filesystem.writeFile({
      path: "backup/" + filename,
      data: jsonString,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    await Share.share({
      title: "School Manager Backup",
      text: "School Manager data backup — " + filename,
      url: write.uri,
      dialogTitle: "Save or share backup",
    });
    return true;
  } catch {
    return false;
  }
}

export function BackupCard({ toast, logout, askConfirm }) {
  const [exporting,      setExporting]      = useState(false);
  const [importing,      setImporting]      = useState(false);
  const [autoEnabled,    setAutoEnabled]    = useState(isAutoBackupEnabled);
  const [driveOn,        setDriveOn]        = useState(isDriveBackupEnabled);
  const [driveConn,      setDriveConn]      = useState(isGDriveConnected);
  const [connecting,     setConnecting]     = useState(false);
  // Drive restore state
  const [driveFiles,     setDriveFiles]     = useState(null);   // null = not loaded, [] = none found
  const [loadingFiles,   setLoadingFiles]   = useState(false);
  const [restoringDrive, setRestoringDrive] = useState(false);
  const fileRef = useRef(null);

  const filename   = `schoolmanager_backup_${DB.today()}.json`;
  const lastBackup = getLastBackupDate();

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
      if (
        msg.toLowerCase().includes("no internet") ||
        msg.toLowerCase().includes("network")
      ) {
        toast("⚠️ No internet connection. Connect to Wi-Fi or mobile data and try again.");
      } else if (msg.toLowerCase().includes("cancelled")) {
        toast("Sign-in cancelled.");
      } else if (
        msg.toLowerCase().includes("could not load") ||
        msg.toLowerCase().includes("failed to load")
      ) {
        toast("Could not reach Google Sign-In. Please check your internet and try again.");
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
    setDriveFiles(null);
    toast("Google Drive disconnected");
  }

  async function loadDriveFiles() {
    setLoadingFiles(true);
    try {
      const result = await listDriveBackups();
      if (!result.success) {
        toast("Could not load Drive backups: " + result.error);
        return;
      }
      setDriveFiles(result.files);
      if (result.files.length === 0) {
        toast("No backups found in Google Drive");
      }
    } catch (err) {
      toast("Failed to load backups: " + (err?.message || "Unknown error"));
    } finally {
      setLoadingFiles(false);
    }
  }

  function handleRestoreFromDrive(file) {
    askConfirm(
      "Restore from Drive",
      `Restore "${file.name}"? This will OVERWRITE all current data.`,
      async () => {
        setRestoringDrive(true);
        try {
          const result = await downloadDriveFile(file.id);
          if (!result.success) {
            toast("Download failed: " + result.error);
            return;
          }
          const data = JSON.parse(result.content);
          DB.importBackup(data);
          toast("✓ Backup restored — please login again");
          logout(true);
        } catch {
          toast("Invalid backup file — could not restore");
        } finally {
          setRestoringDrive(false);
          setDriveFiles(null);
        }
      },
      "Restore"
    );
  }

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
            await Share.share({ title: "School Manager Backup", url: path, dialogTitle: "Share or save backup" });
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
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast("Backup downloaded");
    } catch (err) {
      toast("Export failed: " + (err?.message || "Unknown error"));
    } finally {
      setExporting(false);
    }
  }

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
      "Restore"
    );
  }

  return (
    <div className="card">
      <div className="font-bold mb-8">Data Backup &amp; Restore</div>

      <div className="backup-toggle-row">
        <div>
          <div className="text-sm font-bold">Auto Backup</div>
          <div className="text-xs text-muted">Saves a backup every day automatically</div>
          {lastBackup && (
            <div className="text-xs" style={{ color: "var(--success)", marginTop: 3 }}>
              Last backup: {DB.fmtDate(lastBackup)}
            </div>
          )}
        </div>
        <label className="toggle-switch">
          <input type="checkbox" checked={autoEnabled} onChange={(e) => toggleAuto(e.target.checked)} />
          <span className="toggle-slider" />
        </label>
      </div>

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
                <input type="checkbox" checked={driveOn} onChange={(e) => toggleDrive(e.target.checked)} />
                <span className="toggle-slider" />
              </label>
            )}
          </div>
          {!driveConn ? (
            <button className="btn btn-outline btn-sm" style={{ marginTop: 10 }}
              onClick={connectDrive} disabled={connecting}>
              {connecting ? "Connecting…" : "🔗 Connect Google Drive"}
            </button>
          ) : (
            <button className="btn btn-ghost btn-sm" style={{ marginTop: 8, color: "var(--danger)" }}
              onClick={disconnectDrive}>
              Disconnect Drive
            </button>
          )}
        </div>
      )}

      <div style={{ height: 1, background: "var(--border)", margin: "14px 0" }} />

      <div className="text-xs text-muted mb-8" style={{ lineHeight: 1.6 }}>
        Manual backup saves all data to a JSON file you can store anywhere.
      </div>
      <button className="btn btn-primary" onClick={handleExport} disabled={exporting} style={{ marginBottom: 10 }}>
        {exporting ? "Saving…" : "⬇  Export Backup Now"}
      </button>

      {/* ── Restore from Drive ─────────────────────────── */}
      {driveConn && (
        <div style={{ marginBottom: 10 }}>
          <button
            className="btn btn-outline"
            onClick={driveFiles ? () => setDriveFiles(null) : loadDriveFiles}
            disabled={loadingFiles || restoringDrive}
            style={{ width: "100%" }}
          >
            {loadingFiles
              ? "Loading backups…"
              : driveFiles
              ? "✕  Hide Drive Backups"
              : "☁  Restore from Google Drive"}
          </button>

          {driveFiles && driveFiles.length === 0 && (
            <div className="text-xs text-muted" style={{ marginTop: 8, textAlign: "center" }}>
              No backups found in Google Drive.
            </div>
          )}

          {driveFiles && driveFiles.length > 0 && (
            <div className="card-flat" style={{ marginTop: 8, padding: "8px 0" }}>
              <div className="text-xs text-muted" style={{ padding: "0 12px 6px" }}>
                Select a backup to restore:
              </div>
              {driveFiles.map((file) => {
                const dateStr = file.modifiedTime
                  ? new Date(file.modifiedTime).toLocaleDateString("en-IN", {
                      day: "2-digit", month: "short", year: "numeric",
                      hour: "2-digit", minute: "2-digit",
                    })
                  : file.name;
                return (
                  <button
                    key={file.id}
                    className="list-item"
                    style={{
                      display: "flex", flexDirection: "column", alignItems: "flex-start",
                      padding: "10px 12px", width: "100%", background: "none",
                      border: "none", borderBottom: "1px solid var(--border)",
                      cursor: "pointer", textAlign: "left",
                    }}
                    disabled={restoringDrive}
                    onClick={() => handleRestoreFromDrive(file)}
                  >
                    <span className="text-sm font-bold" style={{ color: "var(--primary)" }}>
                      {file.name}
                    </span>
                    <span className="text-xs text-muted" style={{ marginTop: 2 }}>
                      {dateStr}
                    </span>
                  </button>
                );
              })}
              {restoringDrive && (
                <div className="text-xs text-muted" style={{ padding: "8px 12px" }}>
                  Restoring…
                </div>
              )}
            </div>
          )}
        </div>
      )}
      {/* ────────────────────────────────────────────────── */}

      <button className="btn btn-outline" onClick={handleImportClick} disabled={importing}>
        {importing ? "Restoring…" : "⬆  Import / Restore Backup"}
      </button>
      <input ref={fileRef} type="file" accept=".json,application/json"
        style={{ display: "none" }} onChange={handleFileChange} />
      <div className="text-xs text-muted" style={{ marginTop: 10, lineHeight: 1.5 }}>
        Tip: Auto-backup saves to the device Documents folder daily.
        Enable Google Drive to also sync to the cloud automatically.
      </div>
    </div>
  );
}

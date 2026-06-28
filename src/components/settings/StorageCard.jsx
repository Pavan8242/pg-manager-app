import React from "react";

export function StorageCard() {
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

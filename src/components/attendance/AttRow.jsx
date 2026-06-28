import React from "react";
import { haptic } from "../../utils/haptics.js";
import { STATUS_CONFIG, STATUSES } from "./attendanceConfig.js";

export function AttRow({ avatar, name, sub, status, setStatus, onClick }) {
  return (
    <div
      className="list-item fade-in"
      style={{ cursor: onClick ? "pointer" : "default" }}
      onClick={onClick}
    >
      <div className="avatar">{avatar}</div>
      <div className="item-info">
        <div className="item-name">{name}</div>
        <div className="item-sub">{sub}</div>
      </div>
      {setStatus ? (
        <div className="flex gap-8" onClick={(e) => e.stopPropagation()}>
          {STATUSES.map((s) => {
            const cfg    = STATUS_CONFIG[s];
            const active = status === s;
            return (
              <button
                key={s}
                onClick={() => { haptic("light"); setStatus(s); }}
                style={{
                  padding: "5px 10px", borderRadius: 7,
                  fontSize: 12, fontWeight: 700, minWidth: 40,
                  border:     active ? "none" : "1.5px solid var(--border)",
                  background: active ? cfg.bg : "var(--bg)",
                  color:      active ? cfg.color : "var(--text-2)",
                  transition: "all 0.15s",
                }}
              >
                {cfg.label}
              </button>
            );
          })}
        </div>
      ) : (
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
          {status && (
            <span style={{
              padding: "4px 10px", borderRadius: 7,
              fontSize: 12, fontWeight: 700,
              background: STATUS_CONFIG[status]?.bg    || "var(--bg)",
              color:      STATUS_CONFIG[status]?.color || "var(--text-2)",
            }}>
              {STATUS_CONFIG[status]?.label || status}
            </span>
          )}
          <span style={{ fontSize: 18, color: "var(--text-3)" }}>›</span>
        </div>
      )}
    </div>
  );
}

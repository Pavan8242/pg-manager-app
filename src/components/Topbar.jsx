import React, { useState, useRef, useEffect } from "react";
import { PAGE_TITLES } from "../constants.js";
import { BackIcon, MenuIcon } from "./Icons.jsx";
import { haptic } from "../utils/haptics.js";
import appLogo from "../assets/logo.png";

export function Topbar({ school, logo, page, goBack, openMenu, sessions = [], activeSessionId, onSwitchSession }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  const activeSession = sessions.find((s) => s.id === activeSessionId);
  // Show session selector only when there are 2+ sessions
  const showSessionPicker = sessions.length >= 2;

  return (
    <div className="topbar">
      {/* Single img node always mounted — never unmount/remount a base64 img,
          it triggers GPU texture corruption in Chromium WebView on Android */}
      <div
        className="topbar-logo-wrap"
        style={page !== "dashboard" ? { display: "none" } : undefined}
        aria-hidden={page !== "dashboard"}
      >
        <img src={logo || appLogo} alt={logo ? "logo" : "School Manager"} decoding="async" />
      </div>
      {page !== "dashboard" && (
        <button className="topbar-icon-btn" onClick={() => { haptic("light"); goBack(); }} aria-label="Back">
          <BackIcon />
        </button>
      )}

      <div className="topbar-title-wrap">
        <div className="topbar-title">{school.name}</div>
        <div className="topbar-subtitle">
          {showSessionPicker && activeSession
            ? activeSession.name
            : PAGE_TITLES[page]}
        </div>
      </div>

      {/* Session picker dropdown — only when 2+ sessions */}
      {showSessionPicker && (
        <div style={{ position: "relative" }} ref={ref}>
          <button
            className="topbar-icon-btn"
            onClick={() => { haptic("light"); setOpen((v) => !v); }}
            aria-label="Switch session"
            title="Switch session"
            style={{ gap: 3, paddingInline: 8, width: "auto", minWidth: 38 }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
            </svg>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
          {open && (
            <div style={{
              position: "absolute", right: 0, top: "calc(100% + 6px)",
              background: "#fff", borderRadius: 12, boxShadow: "0 6px 24px rgba(0,0,0,0.16)",
              minWidth: 200, zIndex: 300, overflow: "hidden", border: "1px solid var(--border)"
            }}>
              <div style={{ padding: "10px 14px 6px", fontSize: 11, fontWeight: 700, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Academic Sessions
              </div>
              {sessions.map((s) => {
                const isActive = s.id === activeSessionId;
                return (
                  <button
                    key={s.id}
                    onClick={() => { haptic("medium"); onSwitchSession(s.id); setOpen(false); }}
                    style={{
                      display: "flex", alignItems: "center", gap: 10,
                      width: "100%", padding: "10px 14px", background: isActive ? "var(--primary-light)" : "#fff",
                      color: isActive ? "var(--primary)" : "var(--text)", fontSize: 14,
                      fontWeight: isActive ? 700 : 500, textAlign: "left", borderTop: "1px solid var(--border)",
                    }}
                  >
                    <span style={{
                      width: 8, height: 8, borderRadius: "50%", flexShrink: 0,
                      background: isActive ? "var(--primary)" : "var(--border)"
                    }} />
                    <span style={{ flex: 1 }}>
                      {s.name}
                      {s.isDefault && (
                        <span style={{ marginLeft: 5, fontSize: 10, background: "#e8f5e9", color: "#2e7d32", borderRadius: 4, padding: "1px 5px", fontWeight: 700 }}>
                          DEFAULT
                        </span>
                      )}
                    </span>
                    {isActive && <span style={{ fontSize: 11, color: "var(--primary)", fontWeight: 600 }}>Active</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      <button className="topbar-icon-btn" onClick={() => { haptic("light"); openMenu(); }} aria-label="Menu">
        <MenuIcon />
      </button>
    </div>
  );
}

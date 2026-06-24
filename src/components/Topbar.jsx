import React from "react";
import { PAGE_TITLES } from "../constants.js";
import { BackIcon, MenuIcon } from "./Icons.jsx";
import { haptic } from "../utils/haptics.js";
import appLogo from "../assets/logo.png";

export function Topbar({ school, logo, page, goBack, openMenu, sessions, activeSessionId, onSwitchSession }) {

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
        <div className="topbar-subtitle">{PAGE_TITLES[page]}</div>
      </div>


      <button className="topbar-icon-btn" onClick={() => { haptic("light"); openMenu(); }} aria-label="Menu">
        <MenuIcon />
      </button>
    </div>
  );
}

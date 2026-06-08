import React from "react";
import { PAGE_TITLES } from "../constants.js";
import { BackIcon, MenuIcon } from "./Icons.jsx";

export function Topbar({ school, page, goBack, openMenu }) {
  return (
    <div className="topbar">
      {page !== "dashboard" ? (
        <button className="topbar-icon-btn" onClick={goBack} aria-label="Back">
          <BackIcon />
        </button>
      ) : (
        <div className="topbar-logo-wrap">
          {school.logo ? (
            <img src={school.logo} alt="logo" />
          ) : (
            <span style={{ fontSize: 18 }}>🏫</span>
          )}
        </div>
      )}
      <div className="topbar-title-wrap">
        <div className="topbar-title">{school.name}</div>
        <div className="topbar-subtitle">{PAGE_TITLES[page]}</div>
      </div>
      <button className="topbar-icon-btn" onClick={openMenu} aria-label="Menu">
        <MenuIcon />
      </button>
    </div>
  );
}

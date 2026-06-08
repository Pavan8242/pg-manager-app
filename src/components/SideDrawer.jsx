import React from "react";
import {
  Icon,
  UsersIcon,
  UserIcon,
  SettingsIcon,
  CloseIcon,
  LogoutIcon,
  RupeeIcon,
  ExpenseIcon,
} from "./Icons.jsx";

const DRAWER_ITEMS = [
  { id: "dashboard", label: "Home", icon: "home" },
  { id: "classes", label: "Classes", icon: "classes" },
  { id: "students", label: "Students", icon: "students" },
  { id: "staff", label: "Staff", icon: "staff" },
  { id: "fees", label: "Fees", icon: "fees" },
  { id: "expenses", label: "Expenses", icon: "expenses" },
  { id: "attendance", label: "Attendance", icon: "attendance" },
  { id: "exams", label: "Exams & Marks", icon: "exams" },
  { id: "reports", label: "Reports", icon: "reports" },
  { id: "settings", label: "Settings", icon: "settings" },
];

const ICON_PATHS = {
  home: "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z",
  classes:
    "M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2zM22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z",
  exams:
    "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01",
  reports:
    "M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414A1 1 0 0121 9.414V19a2 2 0 01-2 2z",
};

export function DrawerIcon({ name }) {
  if (name === "students") return <UsersIcon size={20} />;
  if (name === "staff") return <UserIcon size={20} />;
  if (name === "settings") return <SettingsIcon size={20} />;
  if (name === "fees") return <RupeeIcon size={20} />;
  if (name === "expenses") return <ExpenseIcon size={20} />;
  if (name === "attendance") {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M9 11l3 3L22 4" />
        <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
      </svg>
    );
  }
  return <Icon d={ICON_PATHS[name] || ICON_PATHS.home} size={20} />;
}

export function SideDrawer({ page, setPage, close, logout, school }) {
  return (
    <>
      <div className="drawer-backdrop active" onClick={close} />
      <div className="side-drawer open">
        <div className="drawer-header">
          <div className="drawer-school-logo">
            {school.logo ? <img src={school.logo} alt="logo" /> : "🏫"}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="drawer-school-name">{school.name}</div>
            <div className="drawer-school-user">@{school.username}</div>
          </div>
          <button className="drawer-close-btn" onClick={close}>
            <CloseIcon color="#fff" />
          </button>
        </div>
        <div className="drawer-nav">
          {DRAWER_ITEMS.map((item) => (
            <button
              key={item.id}
              className={`drawer-nav-item ${page === item.id ? "active" : ""}`}
              onClick={() => setPage(item.id)}
            >
              <DrawerIcon name={item.icon} />
              {item.label}
            </button>
          ))}
          <div className="drawer-divider" />
          <button
            className="drawer-nav-item drawer-logout"
            onClick={() => logout(false)}
          >
            <LogoutIcon />
            Logout
          </button>
        </div>
      </div>
    </>
  );
}

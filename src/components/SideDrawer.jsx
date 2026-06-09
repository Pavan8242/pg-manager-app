import React from "react";
import {
  UsersIcon,
  UserIcon,
  SettingsIcon,
  CloseIcon,
  LogoutIcon,
  RupeeIcon,
  ExpenseIcon,
  HomeIcon,
  ClassesIcon,
  AttendanceIcon,
  ExamsIcon,
  ReportsIcon,
  HolidayIcon,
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
  { id: "holidays", label: "Holidays", icon: "holidays" },
  { id: "settings", label: "Settings", icon: "settings" },
];

export function DrawerIcon({ name }) {
  switch (name) {
    case "home":       return <HomeIcon size={20} />;
    case "classes":    return <ClassesIcon size={20} />;
    case "students":   return <UsersIcon size={20} />;
    case "staff":      return <UserIcon size={20} />;
    case "fees":       return <RupeeIcon size={20} />;
    case "expenses":   return <ExpenseIcon size={20} />;
    case "attendance": return <AttendanceIcon size={20} />;
    case "exams":      return <ExamsIcon size={20} />;
    case "reports":    return <ReportsIcon size={20} />;
    case "holidays":   return <HolidayIcon size={20} />;
    case "settings":   return <SettingsIcon size={20} />;
    default:           return <HomeIcon size={20} />;
  }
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

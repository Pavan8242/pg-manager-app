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
  { id: "dashboard", label: "Home",             icon: "home" },
  { id: "classes",   label: "Classes & Students", icon: "classes" },
  { id: "staff",     label: "Staff",             icon: "staff" },
  { id: "fees",      label: "Fees",              icon: "fees" },
  { id: "expenses",  label: "Expenses",          icon: "expenses" },
  { id: "attendance",label: "Attendance",        icon: "attendance" },
  { id: "exams",     label: "Exams & Marks",     icon: "exams" },
  { id: "reports",   label: "Reports",           icon: "reports" },
  { id: "holidays",  label: "Holidays",          icon: "holidays" },
  { id: "settings",  label: "Settings",          icon: "settings" },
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

function PlanCard({ licenseStatus }) {
  if (!licenseStatus) return null;

  const { status, daysLeft, payload } = licenseStatus;

  let planLabel, barPct, barColor, statusLine;

  if (status === "trial" || status === "trial_expiring") {
    const total = 15;
    const used  = total - (daysLeft ?? 0);
    barPct      = Math.min(100, Math.round((used / total) * 100));
    barColor    = status === "trial_expiring" ? "#e65100" : "#1565c0";
    planLabel   = "Free Trial";
    statusLine  = daysLeft === 1 ? "1 day left" : `${daysLeft} days left`;
  } else if (status === "valid" || status === "expiring") {
    const plan  = payload?.plan || "annual";
    const total = plan === "monthly" ? 30 : plan === "quarterly" ? 90 : 365;
    const act   = payload?.activatedAt ? new Date(payload.activatedAt) : null;
    const used  = act ? Math.floor((new Date() - act) / 86400000) : total - (daysLeft ?? total);
    barPct      = Math.min(100, Math.round((used / total) * 100));
    barColor    = status === "expiring" ? "#e65100" : "#2e7d32";
    planLabel   = plan.charAt(0).toUpperCase() + plan.slice(1) + " Plan";
    statusLine  = daysLeft === 1 ? "1 day left" : `${daysLeft} days left`;
  } else {
    return null;
  }

  const isUrgent = status === "trial_expiring" || status === "expiring";
  const waMsg    = status === "trial" || status === "trial_expiring"
    ? "Hi, I'd like to purchase a license for School Manager app."
    : `Hi, I'd like to renew my School Manager license (${planLabel}).`;
  const waHref   = `https://wa.me/917981673320?text=${encodeURIComponent(waMsg)}`;

  return (
    <a href={waHref} target="_blank" rel="noreferrer" style={{ display: "block", textDecoration: "none" }}>
      <div className={`drawer-plan-card${isUrgent ? " urgent" : ""}`}>
        <div className="drawer-plan-top">
          <span className="drawer-plan-label">{planLabel}</span>
          <span className="drawer-plan-days">{statusLine}</span>
        </div>
        <div className="drawer-plan-track">
          <div
            className="drawer-plan-fill"
            style={{ width: `${barPct}%`, background: barColor }}
          />
        </div>
        {isUrgent && (
          <div className="drawer-plan-urgent">⚠️ Tap to contact us on WhatsApp</div>
        )}
      </div>
    </a>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export function SideDrawer({ page, setPage, close, logout, school, licenseStatus }) {
  return (
    <>
      <div className="drawer-backdrop active" onClick={close} />
      <div className="side-drawer open">
        <div className="drawer-header">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="drawer-greeting">{getGreeting()} 👋</div>
            <div className="drawer-school-name">{school.username}</div>
          </div>
          <button className="drawer-close-btn" onClick={close}>
            <CloseIcon color="#fff" />
          </button>
        </div>

        {/* Plan progress card — right below the header */}
        <div style={{ padding: "12px 12px 0" }}>
          <PlanCard licenseStatus={licenseStatus} />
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

import React from "react";
import {
  FiUser,
  FiUsers,
  FiSettings,
  FiCheckSquare,
  FiPrinter,
  FiSearch,
  FiChevronLeft,
  FiMenu,
  FiX,
  FiLogOut,
  FiCamera,
} from "react-icons/fi";
import { MdCurrencyRupee } from "react-icons/md";

// ─── Colorful module SVG icons ───────────────────────────────────────────────

export function HomeModuleIcon({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <rect width="48" height="48" rx="12" fill="#E3F2FD" />
      <path d="M24 10L8 24h5v14h10V28h2v10h10V24h5L24 10z" fill="#1565C0" />
      <rect x="20" y="28" width="8" height="10" rx="1" fill="#1E88E5" />
    </svg>
  );
}

export function ClassesModuleIcon({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <rect width="48" height="48" rx="12" fill="#F3E5F5" />
      <rect x="10" y="12" width="20" height="26" rx="2" fill="#7B1FA2" />
      <rect x="12" y="14" width="16" height="22" rx="1" fill="#CE93D8" />
      <rect x="10" y="12" width="4" height="26" rx="2" fill="#6A1B9A" />
      <rect x="16" y="19" width="10" height="2" rx="1" fill="#7B1FA2" />
      <rect x="16" y="23" width="10" height="2" rx="1" fill="#7B1FA2" />
      <rect x="16" y="27" width="7"  height="2" rx="1" fill="#7B1FA2" />
      <rect x="28" y="15" width="10" height="23" rx="2" fill="#AB47BC" />
    </svg>
  );
}

export function StaffModuleIcon({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <rect width="48" height="48" rx="12" fill="#E8F5E9" />
      <circle cx="24" cy="17" r="7" fill="#2E7D32" />
      <path d="M10 38c0-7.732 6.268-14 14-14s14 6.268 14 14" fill="#43A047" />
      <path d="M24 24l-2 6 2 3 2-3-2-6z" fill="#1B5E20" />
    </svg>
  );
}

export function FeesModuleIcon({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <rect width="48" height="48" rx="12" fill="#E8F5E9" />
      {/* coin circle */}
      <circle cx="24" cy="24" r="14" fill="#43A047" />
      <circle cx="24" cy="24" r="11" fill="#66BB6A" />
      {/* ₹ symbol */}
      <text
        x="24" y="29"
        textAnchor="middle"
        fontSize="14"
        fontWeight="900"
        fill="#fff"
        fontFamily="Arial, sans-serif"
      >₹</text>
    </svg>
  );
}

export function ExpensesModuleIcon({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <rect width="48" height="48" rx="12" fill="#FFF3E0" />
      <rect x="12" y="10" width="24" height="30" rx="2" fill="#E65100" />
      <rect x="14" y="12" width="20" height="26" rx="1" fill="#FFCCBC" />
      <path d="M14 38 l2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2v2H14v-2z" fill="#E65100" />
      <rect x="17" y="17" width="14" height="2" rx="1" fill="#E65100" />
      <rect x="17" y="21" width="14" height="2" rx="1" fill="#E65100" />
      <rect x="17" y="25" width="9"  height="2" rx="1" fill="#E65100" />
      <circle cx="33" cy="13" r="6" fill="#FF6D00" />
      <rect x="30" y="12" width="6" height="2" rx="1" fill="#fff" />
    </svg>
  );
}

export function AttendanceModuleIcon({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <rect width="48" height="48" rx="12" fill="#E3F2FD" />
      <rect x="11" y="13" width="26" height="28" rx="3" fill="#1565C0" />
      <rect x="13" y="16" width="22" height="23" rx="2" fill="#BBDEFB" />
      <rect x="19" y="10" width="10" height="7" rx="3" fill="#0D47A1" />
      <path d="M17 24l3 3 6-6" stroke="#2E7D32" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 32l3 3 6-6" stroke="#2E7D32" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ExamsModuleIcon({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <rect width="48" height="48" rx="12" fill="#EDE7F6" />
      <rect x="10" y="8" width="22" height="32" rx="2" fill="#6A1B9A" />
      <rect x="12" y="10" width="18" height="28" rx="1" fill="#E1BEE7" />
      <rect x="15" y="15" width="12" height="2" rx="1" fill="#6A1B9A" />
      <rect x="15" y="20" width="12" height="2" rx="1" fill="#6A1B9A" />
      <rect x="15" y="25" width="8"  height="2" rx="1" fill="#6A1B9A" />
      <rect x="28" y="24" width="6" height="18" rx="2" transform="rotate(-45 28 24)" fill="#F57F17" />
      <path d="M34 36l-4 4 1-5z" fill="#E65100" />
      <rect x="28" y="23" width="6" height="3" rx="1" transform="rotate(-45 28 23)" fill="#FFC107" />
    </svg>
  );
}

export function ReportsModuleIcon({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <rect width="48" height="48" rx="12" fill="#E3F2FD" />
      {/* 3 clean bars, bottom-aligned, equal width */}
      <rect x="9"  y="30" width="8" height="12" rx="3" fill="#90CAF9" />
      <rect x="20" y="20" width="8" height="22" rx="3" fill="#1976D2" />
      <rect x="31" y="13" width="8" height="29" rx="3" fill="#1565C0" />
      {/* baseline */}
      <rect x="7" y="42" width="34" height="2" rx="1" fill="#0D47A1" />
    </svg>
  );
}

export function HolidaysModuleIcon({ size = 32 }) {
  const rays = [0,45,90,135,180,225,270,315].map((deg, i) => {
    const rad = (Math.PI * deg) / 180;
    const x1 = 24 + 11 * Math.cos(rad), y1 = 22 + 11 * Math.sin(rad);
    const x2 = 24 + 14 * Math.cos(rad), y2 = 22 + 14 * Math.sin(rad);
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#FFD54F" strokeWidth="2.5" strokeLinecap="round" />;
  });
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <rect width="48" height="48" rx="12" fill="#FFF8E1" />
      <circle cx="24" cy="22" r="8" fill="#FFB300" />
      {rays}
      <rect x="10" y="33" width="28" height="10" rx="3" fill="#FF8F00" />
      <rect x="10" y="33" width="28" height="4"  rx="3" fill="#E65100" />
      <rect x="15" y="37" width="4"  height="4"  rx="1" fill="#FFF9C4" />
      <rect x="22" y="37" width="4"  height="4"  rx="1" fill="#FFF9C4" />
      <rect x="29" y="37" width="4"  height="4"  rx="1" fill="#FFF9C4" />
    </svg>
  );
}

export function SettingsModuleIcon({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <rect width="48" height="48" rx="12" fill="#ECEFF1" />
      {/* gear teeth — 8 rounded rectangles rotated around center */}
      {[0,45,90,135,180,225,270,315].map((deg, i) => {
        const rad = (Math.PI * deg) / 180;
        const cx = 24 + 12 * Math.cos(rad);
        const cy = 24 + 12 * Math.sin(rad);
        return (
          <rect
            key={i}
            x={cx - 3}
            y={cy - 3}
            width="6"
            height="6"
            rx="2"
            fill="#546E7A"
            transform={`rotate(${deg} ${cx} ${cy})`}
          />
        );
      })}
      {/* center circle */}
      <circle cx="24" cy="24" r="9" fill="#90A4AE" />
      <circle cx="24" cy="24" r="5" fill="#ECEFF1" />
      <circle cx="24" cy="24" r="2.5" fill="#37474F" />
    </svg>
  );
}

export function StudentsModuleIcon({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <rect width="48" height="48" rx="12" fill="#F3E5F5" />
      <circle cx="18" cy="18" r="6" fill="#7B1FA2" />
      <circle cx="30" cy="18" r="6" fill="#AB47BC" />
      <path d="M6 38c0-6.627 5.373-12 12-12"  stroke="#7B1FA2" strokeWidth="3" strokeLinecap="round" />
      <path d="M30 26c6.627 0 12 5.373 12 12"  stroke="#AB47BC" strokeWidth="3" strokeLinecap="round" />
      <path d="M18 26c3.314 0 6 2.686 6 6s-2.686 6-6 6" stroke="#6A1B9A" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

// ─── Generic wrapper (backward-compat with Empty component) ──────────────────
export function Icon({ d, size = 20, stroke = "currentColor", sw = 1.8 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

// ─── UI / utility icons ───────────────────────────────────────────────────────
export function UserIcon({ size = 20 })    { return <FiUser size={size} />; }
export function UsersIcon({ size = 20 })   { return <FiUsers size={size} />; }
export function SettingsIcon({ size = 20 }){ return <FiSettings size={size} />; }
export function CheckIcon({ size = 20 })   { return <FiCheckSquare size={size} />; }
export function PrintIcon({ size = 18 })   { return <FiPrinter size={size} />; }
export function SearchSvg()                { return <FiSearch className="search-icon" size={16} />; }
export function BackIcon()                 { return <FiChevronLeft size={20} color="#fff" strokeWidth={2.2} />; }
export function MenuIcon()                 { return <FiMenu size={20} color="#fff" />; }
export function CloseIcon({ color = "#5A6074" }) { return <FiX size={18} color={color} strokeWidth={2.5} />; }
export function LogoutIcon()               { return <FiLogOut size={20} />; }
export function CameraIcon()               { return <FiCamera size={26} color="#9AA0B4" strokeWidth={1.5} />; }
export function RupeeIcon({ size = 20 })   { return <MdCurrencyRupee size={size} />; }

// ─── Legacy aliases (imported directly by some pages) ────────────────────────
export function HomeIcon({ size = 20 })       { return <HomeModuleIcon size={size} />; }
export function ClassesIcon({ size = 20 })    { return <ClassesModuleIcon size={size} />; }
export function AttendanceIcon({ size = 20 }) { return <AttendanceModuleIcon size={size} />; }
export function ExamsIcon({ size = 20 })      { return <ExamsModuleIcon size={size} />; }
export function ReportsIcon({ size = 20 })    { return <ReportsModuleIcon size={size} />; }
export function FeesIcon({ size = 20 })       { return <FeesModuleIcon size={size} />; }
export function HolidayIcon({ size = 20 })    { return <HolidaysModuleIcon size={size} />; }
export function ExpenseIcon({ size = 20 })    { return <ExpensesModuleIcon size={size} />; }

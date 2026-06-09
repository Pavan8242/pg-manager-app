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
  FiHome,
  FiBook,
  FiClipboard,
  FiBarChart2,
  FiDollarSign,
  FiGift,
  FiSun,
} from "react-icons/fi";
import { MdCurrencyRupee } from "react-icons/md";

// Generic wrapper kept for backward-compat with the `Empty` component
// which passes raw SVG `d` paths. Those have been migrated to named icons
// below, but the wrapper is retained to avoid breaking anything that still
// passes an icon prop as a path string.
export function Icon({ d, size = 20, stroke = "currentColor", sw = 1.8 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
}

export function UserIcon({ size = 20 }) {
  return <FiUser size={size} />;
}

export function UsersIcon({ size = 20 }) {
  return <FiUsers size={size} />;
}

export function SettingsIcon({ size = 20 }) {
  return <FiSettings size={size} />;
}

export function CheckIcon({ size = 20 }) {
  return <FiCheckSquare size={size} />;
}

export function PrintIcon({ size = 18 }) {
  return <FiPrinter size={size} />;
}

export function SearchSvg() {
  return <FiSearch className="search-icon" size={16} />;
}

export function BackIcon() {
  return <FiChevronLeft size={20} color="#fff" strokeWidth={2.2} />;
}

export function MenuIcon() {
  return <FiMenu size={20} color="#fff" />;
}

export function CloseIcon({ color = "#5A6074" }) {
  return <FiX size={18} color={color} strokeWidth={2.5} />;
}

export function LogoutIcon() {
  return <FiLogOut size={20} />;
}

export function CameraIcon() {
  return <FiCamera size={26} color="#9AA0B4" strokeWidth={1.5} />;
}

export function RupeeIcon({ size = 20 }) {
  return <MdCurrencyRupee size={size} />;
}

export function ExpenseIcon({ size = 20 }) {
  return <FiGift size={size} />;
}

// Named drawer icons — used in SideDrawer and Dashboard
export function HomeIcon({ size = 20 }) {
  return <FiHome size={size} />;
}

export function ClassesIcon({ size = 20 }) {
  return <FiBook size={size} />;
}

export function AttendanceIcon({ size = 20 }) {
  return <FiCheckSquare size={size} />;
}

export function ExamsIcon({ size = 20 }) {
  return <FiClipboard size={size} />;
}

export function ReportsIcon({ size = 20 }) {
  return <FiBarChart2 size={size} />;
}

export function FeesIcon({ size = 20 }) {
  return <MdCurrencyRupee size={size} />;
}

export function HolidayIcon({ size = 20 }) {
  return <FiSun size={size} />;
}

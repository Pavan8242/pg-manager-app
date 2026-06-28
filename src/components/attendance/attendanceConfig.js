export const STATUS_CONFIG = {
  P: { label: "IN",  bg: "var(--success)", color: "#fff", dot: "#2e7d32" },
  A: { label: "AB",  bg: "var(--danger)",  color: "#fff", dot: "#c62828" },
  L: { label: "OUT", bg: "var(--warning)", color: "#fff", dot: "#e65100" },
};

export const STATUSES = ["P", "A", "L"];

export const MONTH_NAMES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

export const DAY_NAMES = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function fmtDateDisplay(d) {
  if (!d) return "";
  const [y, m, day] = d.split("-");
  const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const DAYS   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const dow    = new Date(d).getDay();
  return `${DAYS[dow]}, ${parseInt(day, 10)} ${MONTHS[parseInt(m, 10) - 1]} ${y}`;
}

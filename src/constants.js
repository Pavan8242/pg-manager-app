export const RUPEE = "\u20B9";

// ─── Licensing ────────────────────────────────────────────────────────────
// Replace this URL with your Cloudflare Worker URL after deploy.
// Format: https://pg-manager-license.<your-subdomain>.workers.dev/activate
// During local dev with `wrangler dev`, use: http://localhost:8787/activate
export const ACTIVATION_URL =
  "https://pg-manager-license.<your-subdomain>.workers.dev/activate";

export const REGISTER_TOKEN_URL =
  "https://pg-manager-license.<your-subdomain>.workers.dev/register-token";

// ─── Google Drive Backup ───────────────────────────────────────────────────
// Set VITE_GOOGLE_CLIENT_ID in your .env file (already in .gitignore)
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";

export const PAGE_TITLES = {
  dashboard:  "Dashboard",
  rooms:      "Rooms",
  tenants:    "Tenants",
  rent:       "Rent",
  expenses:   "Expenses",
  attendance: "Attendance",
  reports:    "Reports",
  notices:    "Notices",
  settings:   "Settings",
  staff:      "Staff",
};

export const ROOM_TYPES = ["Single", "Double", "Triple", "Dormitory", "Studio", "Deluxe"];
export const ROOM_STATUS = ["Occupied", "Vacant", "Under Maintenance"];

export const AMENITIES = [
  "AC", "Fan", "Attached Bathroom", "WiFi", "TV",
  "Geyser", "Wardrobe", "Balcony", "Kitchen Access",
];

export const NOTICE_TYPES = ["General", "Maintenance", "Payment", "Rules", "Event", "Emergency"];

export const MAINTENANCE_CATEGORIES = [
  "Electrical", "Plumbing", "Carpentry", "Painting",
  "Cleaning", "AC Service", "Appliance Repair", "Other",
];

export const EXPENSE_CATEGORIES = [
  "Salary",
  "Electricity",
  "Water",
  "Gas",
  "Internet",
  "Maintenance",
  "Cleaning",
  "Furniture",
  "Groceries",
  "Miscellaneous",
];

export const INCOME_CATEGORIES = [
  "Rent",
  "Security Deposit",
  "Late Fee",
  "Laundry",
  "Parking",
  "Miscellaneous Income",
];

export const PAYMENT_MODES = ["Cash", "UPI", "Bank Transfer", "Cheque", "Card"];

/* ── SUGGESTION LISTS ── */
export const ROOM_NUMBER_SUGGESTIONS = [
  "101", "102", "103", "104", "105",
  "201", "202", "203", "204", "205",
  "301", "302", "303", "304", "305",
  "G1", "G2", "G3", "F1", "F2",
];

export const FLOOR_SUGGESTIONS = [
  "Ground Floor", "1st Floor", "2nd Floor", "3rd Floor",
  "4th Floor", "Basement",
];

export const DESIGNATION_SUGGESTIONS = [
  "Caretaker", "Manager", "Security Guard", "Cook",
  "Cleaning Staff", "Maintenance Staff", "Warden", "Helper",
];

export const OCCUPATION_SUGGESTIONS = [
  "Student", "Software Engineer", "Government Employee",
  "Teacher", "Doctor", "Nurse", "Accountant", "Lawyer",
  "Business Owner", "Self Employed", "Other",
];

export const VENDOR_SUGGESTIONS = [
  "Electrician", "Plumber", "Carpenter", "Painter",
  "AC Technician", "Cleaning Agency", "Furniture Shop",
  "Electronics Store", "Hardware Store", "Contractor",
];

export const INCOME_TITLE_SUGGESTIONS = [
  "Monthly Rent",
  "Security Deposit Received",
  "Advance Rent",
  "Late Fee",
  "Laundry Charges",
  "Parking Fee",
  "Miscellaneous Income",
];

export const EXPENSE_TITLE_SUGGESTIONS = [
  "Staff Salary", "Caretaker Salary", "Security Guard Salary",
  "Electricity Bill", "Water Bill", "Gas Bill", "Internet Bill",
  "Building Maintenance", "Plumbing Work", "Electrical Work",
  "Painting", "Cleaning Charges", "Furniture Repair",
  "AC Service", "Pest Control", "Miscellaneous Expense",
];

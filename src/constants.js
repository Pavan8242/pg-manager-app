export const RUPEE = "\u20B9";

// ─── Licensing ────────────────────────────────────────────────────────────
// Replace this URL with your Cloudflare Worker URL after deploy.
// Format: https://school-manager-license.<your-subdomain>.workers.dev/activate
// During local dev with `wrangler dev`, use: http://localhost:8787/activate
export const ACTIVATION_URL =
  "https://school-manager-license.pavan-school-manager.workers.dev/activate";

export const REGISTER_TOKEN_URL =
  "https://school-manager-license.pavan-school-manager.workers.dev/register-token";

// ─── Google Drive Backup ───────────────────────────────────────────────────
// Replace with your OAuth 2.0 Client ID from Google Cloud Console.
// See: console.cloud.google.com → APIs & Services → Credentials
export const GOOGLE_CLIENT_ID = "449328463413-v1qq7bfivi4u9r1ntq9rjggcs6iqp55e.apps.googleusercontent.com";

// ─── Support Contact ───────────────────────────────────────────────────────
// Your WhatsApp number in international format (no + or spaces)
export const SUPPORT_WHATSAPP = "917981673320";
export const SUPPORT_EMAIL    = "schoolmanagersupport@gmail.com";

export const PAGES = [
  "dashboard",
  "classes",
  "staff",
  "fees",
  "expenses",
  "attendance",
  "exams",
  "reports",
  "holidays",
  "settings",
];

export const PAGE_TITLES = {
  dashboard: "Dashboard",
  classes: "Classes",
  staff: "Staff",
  fees: "Fees",
  expenses: "Expenses",
  attendance: "Attendance",
  exams: "Exams & Marks",
  reports: "Reports",
  holidays: "Holidays",
  settings: "Settings",
};

export const HOLIDAY_TYPES = ["National", "Regional", "State", "School", "Other"];

export const FEE_TYPES = [
  "Monthly Fee",
  "Term Fee",
  "Annual Fee",
  "Transport Fee",
  "Exam Fee",
  "Library Fee",
  "Uniform Fee",
  "Miscellaneous",
];

export const EXPENSE_CATEGORIES = [
  "Salary",
  "Rent",
  "Utilities",
  "Transport",
  "Stationery",
  "Maintenance",
  "Exam",
  "Library",
  "Uniform",
  "Donation",
  "Miscellaneous",
];

export const INCOME_CATEGORIES = [
  "Tuition Fee",
  "Admission Fee",
  "Re-Admission Fee",
  "Transport Fee",
  "Exam Fee",
  "Library Fee",
  "Uniform Fee",
  "Development Fee",
  "Annual Charges",
  "Activity Fee",
  "Sports Fee",
  "Computer Lab Fee",
  "Government Grant",
  "Donation Received",
  "Rental Income",
  "Miscellaneous Income",
];

export const PAYMENT_MODES = ["Cash", "UPI", "Bank Transfer", "Cheque", "Card"];

/* ── SUGGESTION LISTS ── */
export const CLASS_NAME_SUGGESTIONS = [
  "Nursery", "LKG", "UKG",
  "Class 1", "Class 2", "Class 3", "Class 4", "Class 5",
  "Class 6", "Class 7", "Class 8", "Class 9", "Class 10",
  "Class 11", "Class 12",
  "Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5",
  "Grade 6", "Grade 7", "Grade 8", "Grade 9", "Grade 10",
];

export const SECTION_SUGGESTIONS = ["A", "B", "C", "D", "E"];

export const SUBJECT_SUGGESTIONS = [
  "Mathematics", "Science", "English", "Hindi", "Social Science",
  "Physics", "Chemistry", "Biology", "History", "Geography",
  "Civics", "Economics", "Computer Science", "Sanskrit", "Urdu",
  "Telugu", "Tamil", "Kannada", "Malayalam", "Marathi",
  "Physical Education", "Art", "Music", "Environmental Studies",
  "General Knowledge", "Moral Science", "Value Education",
];

export const EXAM_NAME_SUGGESTIONS = [
  "Unit Test 1", "Unit Test 2", "Unit Test 3", "Unit Test 4",
  "Monthly Test", "Quarterly Exam", "Half Yearly Exam",
  "Pre-Final Exam", "Annual Exam", "Term 1 Exam", "Term 2 Exam",
  "Revision Test", "Practice Test",
];

export const FEE_LABEL_SUGGESTIONS = [
  "Tuition Fee", "Monthly Fee", "Annual Fee", "Term Fee",
  "Development Fee", "Admission Fee", "Re-admission Fee",
  "Transport Fee", "Bus Fee", "Van Fee",
  "Exam Fee", "Board Exam Fee",
  "Library Fee", "Book Fee", "Stationery Fee",
  "Uniform Fee", "Sports Fee",
  "Computer Lab Fee", "Science Lab Fee",
  "Activity Fee", "Miscellaneous",
];

export const DESIGNATION_SUGGESTIONS = [
  "Teacher", "PGT", "TGT", "PRT", "Head Teacher",
  "Principal", "Vice Principal", "Head Master", "Head Mistress",
  "Librarian", "Lab Assistant", "Accountant", "Clerk",
  "Peon", "Security Guard", "Driver", "Cook",
  "Administrative Officer", "Counsellor",
];

export const QUALIFICATION_SUGGESTIONS = [
  "B.Ed", "M.Ed", "B.A", "M.A", "B.Sc", "M.Sc",
  "B.Com", "M.Com", "B.Tech", "M.Tech",
  "Diploma", "D.El.Ed", "B.El.Ed",
  "Ph.D", "CTET", "STET",
];

export const MEDIUM_SUGGESTIONS = [
  "English", "Hindi", "Telugu", "Tamil", "Kannada",
  "Malayalam", "Marathi", "Bengali", "Gujarati", "Punjabi",
  "Urdu", "Sanskrit",
];

export const VENDOR_SUGGESTIONS = [
  "Book Store", "Stationery Shop", "Uniform Supplier",
  "Transport Agency", "Furniture Shop", "Electronic Store",
  "Maintenance Contractor", "Cleaning Agency",
  "Canteen Vendor", "Sports Supplier",
];

export const INCOME_TITLE_SUGGESTIONS = [
  "Tuition Fee Collection",
  "Admission Fee",
  "Re-Admission Fee",
  "Transport Fee Collection",
  "Exam Fee Collection",
  "Annual Day Charges",
  "Sports Fee Collection",
  "Computer Lab Fee",
  "Library Fee Collection",
  "Uniform Fee Collection",
  "Development Fee",
  "Government Grant",
  "Donation Received",
  "Rental Income",
  "Miscellaneous Receipt",
];

export const EXPENSE_TITLE_SUGGESTIONS = [
  "Teacher Salary", "Staff Salary", "Driver Salary",
  "Office Rent", "Building Rent",
  "Electricity Bill", "Water Bill", "Internet Bill",
  "Bus Maintenance", "Vehicle Fuel",
  "Notebook Purchase", "Stationery Purchase",
  "Furniture Repair", "Building Maintenance",
  "Exam Paper Printing", "Annual Day Expenses",
  "Sports Day Expenses", "Library Books",
  "Uniform Purchase", "Student Donation",
];

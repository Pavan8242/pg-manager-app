/* ============================================================
   db.js — Single source of truth for all localStorage access
   ALL read/write MUST go through these functions only
   ============================================================ */

// ── Password hashing ───────────────────────────────────────────────────────
// Passwords are stored as SHA-256 hex digests — never in plaintext.
// Web Crypto is always available in the Capacitor WebView and modern browsers.
export async function hashPassword(plain) {
  // crypto.subtle requires a secure context (https/localhost).
  // In the Capacitor WebView with a live-reload http:// server URL,
  // it may be unavailable — fall back to a simple deterministic hash.
  try {
    if (crypto && crypto.subtle) {
      const encoded = new TextEncoder().encode(plain);
      const digest  = await crypto.subtle.digest("SHA-256", encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch (e) {
    // fall through to fallback
  }
  // Fallback: djb2-based hash — not cryptographically strong but
  // consistent across calls so login still works offline.
  // Prefix "fb:" so we can detect fallback hashes and re-hash them when
  // crypto.subtle becomes available (e.g. after restoring a backup).
  let h = 5381;
  for (let i = 0; i < plain.length; i++) {
    h = ((h << 5) + h) ^ plain.charCodeAt(i);
    h = h >>> 0; // keep unsigned 32-bit
  }
  return "fb:" + h.toString(16);
}

/**
 * Returns true if the stored hash was produced by the fallback (djb2) path.
 * Fallback hashes start with "fb:" — they are NOT valid SHA-256 hex digests.
 */
function isFallbackHash(hash) {
  return typeof hash === "string" && hash.startsWith("fb:");
}

/**
 * Compare a plaintext password against a stored hash.
 * Handles both SHA-256 hex hashes and legacy fallback hashes transparently.
 * Returns { match: boolean, rehash: string|null }
 *   - match:  true if the password is correct
 *   - rehash: new SHA-256 hash to upgrade the stored value, or null if no upgrade needed
 */
export async function verifyPassword(plain, storedHash) {
  // Attempt SHA-256 comparison first (the normal path)
  let sha256Hash = null;
  try {
    if (crypto && crypto.subtle) {
      const encoded = new TextEncoder().encode(plain);
      const digest  = await crypto.subtle.digest("SHA-256", encoded);
      sha256Hash = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch (e) {
    // crypto.subtle unavailable
  }

  if (sha256Hash && storedHash === sha256Hash) {
    return { match: true, rehash: null };
  }

  // If stored hash is a fallback hash, compare using fallback path too
  if (isFallbackHash(storedHash)) {
    const fallbackHash = await hashPassword(plain); // will produce "fb:..." again if crypto unavailable
    if (fallbackHash === storedHash) {
      // Password is correct — upgrade to SHA-256 if we can
      return { match: true, rehash: sha256Hash };
    }
  }

  // Legacy: stored hash is 64 hex chars but from old fallback padded format
  if (/^[0-9a-f]{64}$/.test(storedHash) && storedHash.startsWith("666616")) {
    // Can't reverse — treat as no match, user must use Forgot Password
  }

  return { match: false, rehash: null };
}

export const DB = (() => {
  // ── Active school context ──────────────────────────────────
  let _schoolId = null;

  function setSchool(id) {
    _schoolId = id;
  }
  function getSchoolId() {
    return _schoolId;
  }

  // ── Key builder ───────────────────────────────────────────
  function key(name) {
    if (!_schoolId) throw new Error("No active school set");
    return _schoolId + "_" + name;
  }

  // ── Generic get / set ─────────────────────────────────────
  function get(name) {
    if (!_schoolId) return [];
    return JSON.parse(localStorage.getItem(key(name))) || [];
  }
  function set(name, val) {
    localStorage.setItem(key(name), JSON.stringify(val));
  }

  // ── School-scoped settings (key-value store) ──────────────
  function getSetting(settingKey, defaultValue = null) {
    if (!_schoolId) return defaultValue;
    const settings = JSON.parse(localStorage.getItem(key("settings"))) || {};
    return settingKey in settings ? settings[settingKey] : defaultValue;
  }
  function setSetting(settingKey, value) {
    if (!_schoolId) return;
    const settings = JSON.parse(localStorage.getItem(key("settings"))) || {};
    settings[settingKey] = value;
    localStorage.setItem(key("settings"), JSON.stringify(settings));
  }

  // ── UID generator ─────────────────────────────────────────
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
  }

  // ── Date helpers ──────────────────────────────────────────
  function today() {
    return new Date().toISOString().split("T")[0];
  }
  function fmtDate(d) {
    if (!d) return "—";
    const p = d.split("-");
    return p[2] + "/" + p[1] + "/" + p[0];
  }
  function thisMonth() {
    return today().slice(0, 7);
  }

  // ============================================================
  // SCHOOLS (global — no school prefix)
  // ============================================================
  function getSchools() {
    return JSON.parse(localStorage.getItem("schools")) || [];
  }
  function saveSchools(list) {
    try {
      localStorage.setItem("schools", JSON.stringify(list));
    } catch (e) {
      // Storage quota exceeded — likely a logo that's still too large
      throw new Error("Storage full. Try a smaller image.");
    }
  }

  function addSchool(data) {
    const schools = getSchools();
    const school = { id: uid(), ...data };
    schools.push(school);
    saveSchools(schools);
    return school;
  }

  function updateSchool(id, data) {
    const schools = getSchools();
    const idx = schools.findIndex((s) => s.id === id);
    if (idx > -1) {
      schools[idx] = { ...schools[idx], ...data };
      saveSchools(schools);
    }
  }

  function deleteSchool(id) {
    [
      "classes",
      "students",
      "staff",
      "feeStructure",
      "fees",
      "concessions",
      "expenses",
      "attendance",
      "staffAttendance",
      "exams",
      "marks",
      "holidays",
      "dashboardOrder",
    ].forEach((k) => {
      localStorage.removeItem(id + "_" + k);
    });
    saveSchools(getSchools().filter((s) => s.id !== id));
  }

  // ============================================================
  // CLASSES
  // ============================================================
  function getClasses() {
    return get("classes");
  }
  function getClassById(id) {
    return get("classes").find((c) => c.id === id) || null;
  }

  function addClass(data) {
    const list = getClasses();
    const item = { id: uid(), ...data };
    list.push(item);
    set("classes", list);
    return item;
  }

  function updateClass(id, data) {
    const list = getClasses();
    const idx = list.findIndex((c) => c.id === id);
    if (idx > -1) {
      list[idx] = { ...list[idx], ...data };
      set("classes", list);
    }
  }

  function deleteClass(id) {
    set(
      "classes",
      getClasses().filter((c) => c.id !== id),
    );
    // cascade: remove students, fee structure, attendance for this class
    set(
      "students",
      getStudents().filter((s) => s.classId !== id),
    );
    set(
      "feeStructure",
      getFeeStructure().filter((f) => f.classId !== id),
    );
    set(
      "attendance",
      getAttendance().filter((a) => a.classId !== id),
    );
    // cascade: remove exams and marks for this class
    const examIds = getExams()
      .filter((e) => e.classId === id)
      .map((e) => e.id);
    set(
      "exams",
      getExams().filter((e) => e.classId !== id),
    );
    set(
      "marks",
      getMarks().filter((m) => !examIds.includes(m.examId)),
    );
    // Note: staffAttendance is NOT cascaded here — it is keyed by date only
    // (not by class), so it belongs to the school/session, not to any class.
  }

  // ============================================================
  // STUDENTS
  // ============================================================
  function getStudents() {
    return get("students");
  }
  function getStudentById(id) {
    return get("students").find((s) => s.id === id) || null;
  }
  function getStudentsByClass(cid) {
    return get("students").filter((s) => s.classId === cid);
  }

  function addStudent(data) {
    const list = getStudents();
    const item = { id: uid(), ...data };
    list.push(item);
    set("students", list);
    return item;
  }

  function updateStudent(id, data) {
    const list = getStudents();
    const idx = list.findIndex((s) => s.id === id);
    if (idx > -1) {
      list[idx] = { ...list[idx], ...data };
      set("students", list);
    }
  }

  function deleteStudent(id) {
    set(
      "students",
      getStudents().filter((s) => s.id !== id),
    );
    set(
      "fees",
      getFees().filter((f) => f.studentId !== id),
    );
    set(
      "concessions",
      getConcessions().filter((c) => c.studentId !== id),
    );
    set(
      "marks",
      getMarks().filter((m) => m.studentId !== id),
    );
  }

  // ============================================================
  // STAFF
  // ============================================================
  function getStaff() {
    return get("staff");
  }
  function getStaffById(id) {
    return get("staff").find((s) => s.id === id) || null;
  }

  function addStaff(data) {
    const list = getStaff();
    const item = { id: uid(), ...data };
    list.push(item);
    set("staff", list);
    return item;
  }

  function updateStaff(id, data) {
    const list = getStaff();
    const idx = list.findIndex((s) => s.id === id);
    if (idx > -1) {
      list[idx] = { ...list[idx], ...data };
      set("staff", list);
    }
  }

  function deleteStaff(id) {
    set(
      "staff",
      getStaff().filter((s) => s.id !== id),
    );
  }

  // ============================================================
  // FEE STRUCTURE
  // ============================================================
  function getFeeStructure() {
    return get("feeStructure");
  }
  function getFeeStructureByClass(cid) {
    return get("feeStructure").filter((f) => f.classId === cid);
  }

  function addFeeStructure(data) {
    const list = getFeeStructure();
    const item = { id: uid(), ...data };
    list.push(item);
    set("feeStructure", list);
    return item;
  }

  function updateFeeStructure(id, data) {
    const list = getFeeStructure();
    const idx = list.findIndex((f) => f.id === id);
    if (idx > -1) {
      list[idx] = { ...list[idx], ...data };
      set("feeStructure", list);
    }
  }

  function deleteFeeStructure(id) {
    set(
      "feeStructure",
      getFeeStructure().filter((f) => f.id !== id),
    );
  }

  // ============================================================
  // FEE COLLECTION
  // ============================================================
  function getFees() {
    return get("fees");
  }
  function getFeesByStudent(sid) {
    return get("fees").filter((f) => f.studentId === sid);
  }
  function getFeesByReceiptGroup(receiptGroupId) {
    return get("fees").filter((f) => f.receiptGroupId === receiptGroupId);
  }
  function getFeesByStructureItem(structureId) {
    return get("fees").filter((f) => f.structureId === structureId);
  }
  /**
   * Returns a summary for a student:
   *  { grossOwed, totalDiscount, totalOwed, totalPaid, pending, advance }
   * Pass structure and concessions arrays (already fetched) to avoid re-reading storage.
   */
  function getStudentFeeSummary(studentId, structure, concessions) {
    const fees = getFeesByStudent(studentId);
    const totalDiscount = concessions.reduce((s, c) => s + Number(c.amount || 0), 0);
    const grossOwed = structure.reduce((s, item) => s + Number(item.amount || 0), 0);
    const totalOwed = Math.max(0, grossOwed - totalDiscount);
    const totalPaid = fees.reduce((s, f) => s + Number(f.paidAmount || 0), 0);
    const pending = Math.max(0, totalOwed - totalPaid);
    const advance = Math.max(0, totalPaid - totalOwed);
    return { grossOwed, totalDiscount, totalOwed, totalPaid, pending, advance, fees };
  }
  /**
   * Returns per-structure-item payment summary for a student:
   *  [{ structureId, label, amount, grossAmt, concessionAmt, netDue, totalPaid, balance }]
   */
  function getStudentFeeItemSummary(studentId, structure, concessions) {
    const fees = getFeesByStudent(studentId);
    const grossTotal = structure.reduce((s, item) => s + Number(item.amount || 0), 0);
    const generalDiscount = concessions
      .filter(c => !c.structureId)
      .reduce((s, c) => s + Number(c.amount || 0), 0);

    return structure.map(item => {
      const grossAmt = Number(item.amount || 0);
      const specificDiscount = concessions
        .filter(c => c.structureId === item.id)
        .reduce((s, c) => s + Number(c.amount || 0), 0);
      const proportional = grossTotal > 0 ? (grossAmt / grossTotal) * generalDiscount : 0;
      const concessionAmt = specificDiscount + proportional;
      const netDue = Math.max(0, grossAmt - concessionAmt);
      const totalPaid = fees
        .filter(f => f.structureId === item.id)
        .reduce((s, f) => s + Number(f.paidAmount || 0), 0);
      const balance = netDue - totalPaid;
      return {
        structureId: item.id,
        label: item.label,
        feeType: item.feeType,
        grossAmt,
        concessionAmt,
        netDue,
        totalPaid,
        balance,       // positive = still owed, negative = overpaid/advance
      };
    });
  }

  function addFee(data) {
    const list = getFees();
    // receiptGroupId ties all items collected in one sitting together,
    // even when the user leaves receiptNo blank.
    // Caller can pass receiptGroupId to group multiple items; if omitted, generate one.
    const item = { id: uid(), receiptGroupId: uid(), ...data };
    list.push(item);
    set("fees", list);
    return item;
  }

  function deleteFee(id) {
    set(
      "fees",
      getFees().filter((f) => f.id !== id),
    );
  }

  // ============================================================
  // CONCESSIONS / DISCOUNTS
  // ============================================================
  function getConcessions() {
    return get("concessions");
  }
  function getConcessionsByStudent(sid) {
    return get("concessions").filter((c) => c.studentId === sid);
  }

  function addConcession(data) {
    const list = getConcessions();
    const item = { id: uid(), ...data };
    list.push(item);
    set("concessions", list);
    return item;
  }

  function updateConcession(id, data) {
    const list = getConcessions();
    const idx = list.findIndex((c) => c.id === id);
    if (idx > -1) {
      list[idx] = { ...list[idx], ...data };
      set("concessions", list);
    }
  }

  function deleteConcession(id) {
    set(
      "concessions",
      getConcessions().filter((c) => c.id !== id),
    );
  }

  // ============================================================
  // EXPENSES / INCOME
  // ============================================================
  function getExpenses() {
    return get("expenses");
  }
  function getExpenseById(id) {
    return get("expenses").find((e) => e.id === id) || null;
  }

  function addExpense(data) {
    const list = getExpenses();
    const item = { id: uid(), ...data };
    list.push(item);
    set("expenses", list);
    return item;
  }

  function updateExpense(id, data) {
    const list = getExpenses();
    const idx = list.findIndex((e) => e.id === id);
    if (idx > -1) {
      list[idx] = { ...list[idx], ...data };
      set("expenses", list);
    }
  }

  function deleteExpense(id) {
    set(
      "expenses",
      getExpenses().filter((e) => e.id !== id),
    );
  }

  // ============================================================
  // ATTENDANCE
  // ============================================================
  function getAttendance() {
    return get("attendance");
  }
  function getAttByClassDate(cid, date) {
    return (
      get("attendance").find((a) => a.classId === cid && a.date === date) ||
      null
    );
  }
  function getAttByClassMonth(cid, month) {
    return get("attendance").filter(
      (a) => a.classId === cid && a.date.startsWith(month),
    );
  }

  function saveAttendance(classId, date, records) {
    const list = getAttendance();
    const idx = list.findIndex((a) => a.classId === classId && a.date === date);
    const item = { classId, date, records };
    if (idx > -1) list[idx] = item;
    else list.push(item);
    set("attendance", list);
  }

  // ── Staff Attendance ──────────────────────────────────────
  function getStaffAttendance() {
    return get("staffAttendance");
  }
  function getStaffAttByDate(date) {
    return get("staffAttendance").find((a) => a.date === date) || null;
  }

  function saveStaffAttendance(date, records) {
    const list = getStaffAttendance();
    const idx = list.findIndex((a) => a.date === date);
    const item = { date, records };
    if (idx > -1) list[idx] = item;
    else list.push(item);
    set("staffAttendance", list);
  }

  // ============================================================
  // EXAMS
  // ============================================================
  function getExams() {
    return get("exams");
  }
  function getExamById(id) {
    return get("exams").find((e) => e.id === id) || null;
  }
  function getExamsByClass(cid) {
    return get("exams").filter((e) => e.classId === cid);
  }

  function addExam(data) {
    const list = getExams();
    const item = { id: uid(), ...data };
    list.push(item);
    set("exams", list);
    return item;
  }

  function updateExam(id, data) {
    const list = getExams();
    const idx = list.findIndex((e) => e.id === id);
    if (idx > -1) {
      list[idx] = { ...list[idx], ...data };
      set("exams", list);
    }
  }

  function deleteExam(id) {
    set(
      "exams",
      getExams().filter((e) => e.id !== id),
    );
    set(
      "marks",
      getMarks().filter((m) => m.examId !== id),
    );
  }

  function copyExam(examId, targetClassId) {
    const src = getExamById(examId);
    if (!src) return null;
    const { id: _id, ...rest } = src;
    return addExam({ ...rest, classId: targetClassId });
  }

  // ============================================================
  // MARKS
  // ============================================================
  function getMarks() {
    return get("marks");
  }
  function getMarksByExam(eid) {
    return get("marks").filter((m) => m.examId === eid);
  }
  function getMarksByStudentExam(sid, eid) {
    return get("marks").filter((m) => m.studentId === sid && m.examId === eid);
  }

  function saveMark(data) {
    const list = getMarks();
    const idx = list.findIndex(
      (m) =>
        m.studentId === data.studentId &&
        m.examId === data.examId &&
        m.subject === data.subject,
    );
    if (idx > -1) list[idx] = { ...list[idx], ...data };
    else list.push({ id: uid(), ...data });
    set("marks", list);
  }

  function deleteMark(id) {
    set(
      "marks",
      getMarks().filter((m) => m.id !== id),
    );
  }

  // ============================================================
  // HOLIDAYS
  // ============================================================
  function getHolidays() {
    return get("holidays");
  }

  function addHoliday(data) {
    const list = getHolidays();
    const item = { id: uid(), ...data };
    list.push(item);
    set("holidays", list);
    return item;
  }

  function updateHoliday(id, data) {
    const list = getHolidays();
    const idx = list.findIndex((h) => h.id === id);
    if (idx > -1) {
      list[idx] = { ...list[idx], ...data };
      set("holidays", list);
    }
  }

  function deleteHoliday(id) {
    set("holidays", getHolidays().filter((h) => h.id !== id));
  }

  // ============================================================
  // ACADEMIC SESSIONS
  // ============================================================
  function getSessions() {
    return JSON.parse(localStorage.getItem("sessions")) || [];
  }
  function saveSessions(list) {
    localStorage.setItem("sessions", JSON.stringify(list));
  }

  /**
   * Ensure every school has a "Default" session whose ID === schoolId.
   * This means the existing data stored under {schoolId}_* is automatically
   * the default session's data — zero migration needed.
   *
   * Call this once at login time for each school.
   */
  function ensureDefaultSession(schoolId) {
    const list = getSessions();
    const already = list.find((s) => s.id === schoolId);
    if (already) return; // already exists
    list.unshift({
      id:        schoolId,          // key = schoolId → reads existing data
      schoolId:  schoolId,
      name:      "Default",
      isDefault: true,
      startDate: "",
      endDate:   "",
    });
    saveSessions(list);
  }

  function addSession(data) {
    const list = getSessions();
    const item = { id: uid(), ...data, isActive: false };
    list.push(item);
    saveSessions(list);
    return item;
  }
  function updateSession(id, data) {
    const list = getSessions();
    const idx = list.findIndex((s) => s.id === id);
    if (idx > -1) { list[idx] = { ...list[idx], ...data }; saveSessions(list); }
  }
  function deleteSession(id) {
    // Never delete the default session's record (its id === schoolId)
    // Just remove it from the sessions list; do NOT wipe its data keys
    const session = getSessions().find((s) => s.id === id);
    saveSessions(getSessions().filter((s) => s.id !== id));
    // Only wipe data keys for non-default sessions
    if (!session?.isDefault) {
      [
        "classes","students","staff","feeStructure","fees","concessions","expenses",
        "attendance","staffAttendance","exams","marks","holidays","dashboardOrder",
      ].forEach((k) => localStorage.removeItem(id + "_" + k));
    }
  }
  function setActiveSession(schoolId, sessionId) {
    const map = JSON.parse(localStorage.getItem("activeSession")) || {};
    map[schoolId] = sessionId;
    localStorage.setItem("activeSession", JSON.stringify(map));
  }
  function getActiveSessionId(schoolId) {
    const map = JSON.parse(localStorage.getItem("activeSession")) || {};
    return map[schoolId] || null;
  }
  function getSessionsBySchool(schoolId) {
    return getSessions().filter((s) => s.schoolId === schoolId);
  }
  function copySessionData(fromSessionId, toSessionId) {
    ["classes","students","staff","feeStructure"].forEach((k) => {
      const data = JSON.parse(localStorage.getItem(fromSessionId + "_" + k)) || [];
      localStorage.setItem(toSessionId + "_" + k, JSON.stringify(data));
    });
  }

  // ============================================================
  // DASHBOARD ORDER
  // ============================================================
  function getDashboardOrder() {
    try {
      if (!_schoolId) return null;
      return JSON.parse(localStorage.getItem(key("dashboardOrder"))) || null;
    } catch {
      return null;
    }
  }

  function saveDashboardOrder(order) {
    localStorage.setItem(key("dashboardOrder"), JSON.stringify(order));
  }

  // ============================================================
  // PASSWORD MIGRATION
  // ============================================================
  /**
   * One-time migration: hash any plaintext passwords still in storage.
   * Plaintext passwords are short (< 64 chars) and not hex-only.
   * A SHA-256 hex digest is always exactly 64 hex chars.
   * Safe to call on every launch — skips already-hashed entries.
   */
  async function migratePasswords() {
    const schools = getSchools();
    let changed = false;
    for (const s of schools) {
      // Already a proper SHA-256 hash: exactly 64 lowercase hex chars — skip
      if (/^[0-9a-f]{64}$/.test(s.password)) continue;
      // Fallback hash (fb:...) or plaintext — re-hash with SHA-256 if available.
      // For fallback hashes we cannot recover the plaintext, so we leave them
      // as-is; verifyPassword() handles them transparently.
      if (isFallbackHash(s.password)) continue;
      // Plaintext password — hash it now
      s.password = await hashPassword(s.password);
      changed = true;
    }
    if (changed) saveSchools(schools);
  }

  // ============================================================
  // BACKUP / RESTORE  // ============================================================
  function exportBackup() {
    const schools = getSchools();
    const data = {
      version: 1,
      exportedAt: new Date().toISOString(),
      // Include install date so reinstall + import doesn't reset the trial
      installDate: localStorage.getItem("sm_install_date") || null,
      // Include license token so a paid license survives reinstall + restore
      licenseToken: localStorage.getItem("sm_license_token") || null,
      schools,
      schoolData: {},
    };
    schools.forEach((s) => {
      data.schoolData[s.id] = {};
      [
        "classes",
        "students",
        "staff",
        "feeStructure",
        "fees",
        "concessions",
        "expenses",
        "attendance",
        "staffAttendance",
        "exams",
        "marks",
        "holidays",
      ].forEach((k) => {
        data.schoolData[s.id][k] =
          JSON.parse(localStorage.getItem(s.id + "_" + k)) || [];
      });
    });
    return data;
  }

  function importBackup(data) {
    if (!data || !data.schools) throw new Error("Invalid backup file");
    saveSchools(data.schools);
    Object.keys(data.schoolData || {}).forEach((sid) => {
      Object.keys(data.schoolData[sid]).forEach((k) => {
        localStorage.setItem(
          sid + "_" + k,
          JSON.stringify(data.schoolData[sid][k]),
        );
      });
    });
    // Restore install date — always keep the EARLIEST date to prevent
    // users from resetting their trial by exporting and reimporting.
    if (data.installDate) {
      const existing = localStorage.getItem("sm_install_date");
      if (!existing) {
        // Fresh install — use the date from backup
        localStorage.setItem("sm_install_date", data.installDate);
      } else {
        // Keep whichever date is earlier
        const earlier = data.installDate < existing ? data.installDate : existing;
        localStorage.setItem("sm_install_date", earlier);
      }
    }
    // Also restore license token if present in backup
    if (data.licenseToken) {
      localStorage.setItem("sm_license_token", data.licenseToken);
    }
  }

  // ============================================================
  // GRADE HELPER
  // ============================================================
  function getGrade(pct) {
    if (pct == null || isNaN(pct) || pct < 0) return { g: "—", cls: "badge-gray" };
    if (pct >= 90) return { g: "A+", cls: "badge-green" };
    if (pct >= 80) return { g: "A", cls: "badge-green" };
    if (pct >= 70) return { g: "B", cls: "badge-blue" };
    if (pct >= 60) return { g: "C", cls: "badge-blue" };
    if (pct >= 50) return { g: "D", cls: "badge-orange" };
    return { g: "F", cls: "badge-red" };
  }

  // ── Public API ────────────────────────────────────────────
  return {
    setSchool,
    getSchoolId,
    uid,
    getSetting,
    setSetting,
    today,
    fmtDate,
    thisMonth,
    getGrade,
    getSchools,
    saveSchools,
    addSchool,
    updateSchool,
    deleteSchool,
    getClasses,
    getClassById,
    addClass,
    updateClass,
    deleteClass,
    getStudents,
    getStudentById,
    getStudentsByClass,
    addStudent,
    updateStudent,
    deleteStudent,
    getStaff,
    getStaffById,
    addStaff,
    updateStaff,
    deleteStaff,
    getFeeStructure,
    getFeeStructureByClass,
    addFeeStructure,
    updateFeeStructure,
    deleteFeeStructure,
    getFees,
    getFeesByStudent,
    getFeesByReceiptGroup,
    getFeesByStructureItem,
    getStudentFeeSummary,
    getStudentFeeItemSummary,
    addFee,
    deleteFee,
    getConcessions,
    getConcessionsByStudent,
    addConcession,
    updateConcession,
    deleteConcession,
    getExpenses,
    getExpenseById,
    addExpense,
    updateExpense,
    deleteExpense,
    getAttendance,
    getAttByClassDate,
    getAttByClassMonth,
    saveAttendance,
    getStaffAttendance,
    getStaffAttByDate,
    saveStaffAttendance,
    getExams,
    getExamById,
    getExamsByClass,
    addExam,
    updateExam,
    deleteExam,
    copyExam,
    getMarks,
    getMarksByExam,
    getMarksByStudentExam,
    saveMark,
    deleteMark,
    exportBackup,
    importBackup,
    getHolidays,
    addHoliday,
    updateHoliday,
    deleteHoliday,
    getDashboardOrder,
    saveDashboardOrder,
    getSessions,
    addSession,
    updateSession,
    deleteSession,
    setActiveSession,
    getActiveSessionId,
    getSessionsBySchool,
    copySessionData,
    ensureDefaultSession,
    migratePasswords,
  };
})();

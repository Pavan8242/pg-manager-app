/* ============================================================
   app.js — Navigation, Dashboard, Toast, Init
   Loaded LAST — depends on all other JS files
   ============================================================ */

const App = (() => {

  let _school = null;
  const PAGES = ['dashboard','classes','students','fees','attendance','exams','reports','settings'];

  // ── Start app after login ─────────────────────────────────
  function start(school) {
    _school = school;
    navTo('dashboard');
  }

  // ── Navigation ────────────────────────────────────────────
  function navTo(page) {
    PAGES.forEach(p => {
      document.getElementById('page-' + p).style.display = 'none';
      const nav = document.getElementById('nav-' + p);
      if (nav) nav.classList.remove('active');
    });
    document.getElementById('page-' + page).style.display = 'block';
    const nav = document.getElementById('nav-' + page);
    if (nav) nav.classList.add('active');

    const titles = {
      dashboard: _school ? _school.name : 'Dashboard',
      classes: 'Classes', students: 'Students', fees: 'Fees',
      attendance: 'Attendance', exams: 'Exams & Marks',
      reports: 'Reports', settings: 'Settings'
    };
    document.getElementById('topbarTitle').textContent = titles[page] || page;

    // Load page data
    if (page === 'dashboard')  loadDashboard();
    if (page === 'classes')    Classes.render();
    if (page === 'students')   Students.render();
    if (page === 'fees')       Fees.render();
    if (page === 'attendance') Attendance.init();
    if (page === 'exams')      Exams.render();
    if (page === 'reports')    Reports.init();
    if (page === 'settings')   Settings.render();
  }

  // ── Dashboard ─────────────────────────────────────────────
  function loadDashboard() {
    const students   = DB.getStudents();
    const fees       = DB.getFees();
    const now        = new Date();

    // Stats
    document.getElementById('statStudents').textContent = students.length;

    const collected = fees.reduce((s, f) => s + Number(f.paidAmount || 0), 0);
    const total     = fees.reduce((s, f) => s + Number(f.totalAmount || 0), 0);
    const pending   = Math.max(0, total - collected);

    document.getElementById('statCollected').textContent = '₹' + collected.toLocaleString('en-IN');
    document.getElementById('statPending').textContent   = '₹' + pending.toLocaleString('en-IN');

    // Today's attendance
    const att      = DB.getAttendance();
    const todayAtt = att.filter(a => a.date === DB.today());
    let present = 0, totalAtt = 0;
    todayAtt.forEach(a => {
      a.records.forEach(r => { totalAtt++; if (r.status === 'P') present++; });
    });
    document.getElementById('statAttendance').textContent =
      totalAtt ? Math.round(present / totalAtt * 100) + '%' : '—';

    // Welcome
    document.getElementById('dashSchoolName').textContent = _school.name;
    document.getElementById('dashDate').textContent =
      now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  // ── Toast ─────────────────────────────────────────────────
  function toast(msg, duration = 2500) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), duration);
  }

  // ── Modal helpers ─────────────────────────────────────────
  function openSheet(id)  { document.getElementById(id).classList.add('active'); }
  function closeSheet(id) { document.getElementById(id).classList.remove('active'); }

  // ── Init on page load ─────────────────────────────────────
  function init() {
    Auth.init();
    document.getElementById('attDate').value = DB.today();
  }

  return { start, navTo, loadDashboard, toast, openSheet, closeSheet, init, getSchool: () => _school };

})();

window.addEventListener('load', App.init);

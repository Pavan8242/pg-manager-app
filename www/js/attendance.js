/* ============================================================
   attendance.js — Student & Staff Attendance Management
   ============================================================ */

const Attendance = (() => {

  let _activeTab = 'students';

  function init() {
    document.getElementById('attClassSelect').innerHTML = Classes.getOptions();
    document.getElementById('attDate').value = DB.today();
    document.getElementById('attList').innerHTML = '';
    document.getElementById('saveAttBtn').style.display = 'none';
    document.getElementById('staffAttDate').value = DB.today();
    document.getElementById('staffAttList').innerHTML = '';
    document.getElementById('saveStaffAttBtn').style.display = 'none';
    switchTab(_activeTab);
  }

  function switchTab(tab) {
    _activeTab = tab;
    document.getElementById('attPanel_students').style.display = tab === 'students' ? 'block' : 'none';
    document.getElementById('attPanel_staff').style.display    = tab === 'staff'    ? 'block' : 'none';
    document.getElementById('attTab_students').classList.toggle('active', tab === 'students');
    document.getElementById('attTab_staff').classList.toggle('active', tab === 'staff');
    if (tab === 'staff') loadStaff();
  }

  // ── Student Attendance ────────────────────────────────────

  function load() {
    const classId = document.getElementById('attClassSelect').value;
    const date    = document.getElementById('attDate').value;
    const el      = document.getElementById('attList');
    document.getElementById('saveAttBtn').style.display = 'none';

    if (!classId || !date) { el.innerHTML = ''; return; }

    const students = DB.getStudentsByClass(classId);
    if (!students.length) {
      el.innerHTML = `<div class="empty"><div class="empty-title">No students in this class</div></div>`;
      return;
    }

    const existing = DB.getAttByClassDate(classId, date);
    el.innerHTML = students.map(s => {
      const status = existing ? (existing.records.find(r => r.studentId === s.id)?.status || 'A') : 'P';
      return `<div class="list-item fade-in" id="attRow_${s.id}">
        <div class="avatar">${s.photo ? `<img src="${s.photo}">` : s.name.charAt(0)}</div>
        <div class="item-info">
          <div class="item-name">${s.name}</div>
          <div class="item-sub">Roll: ${s.rollNo || '—'}</div>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-xs att-btn ${status === 'P' ? 'P' : 'none'}" id="P_${s.id}" onclick="Attendance.mark('${s.id}','P')">P</button>
          <button class="btn btn-xs att-btn ${status === 'A' ? 'A' : 'none'}" id="A_${s.id}" onclick="Attendance.mark('${s.id}','A')">A</button>
          <button class="btn btn-xs att-btn ${status === 'L' ? 'L' : 'none'}" id="L_${s.id}" onclick="Attendance.mark('${s.id}','L')">L</button>
        </div>
      </div>`;
    }).join('');

    document.getElementById('saveAttBtn').style.display = 'block';
  }

  function mark(studentId, status) {
    ['P','A','L'].forEach(s => {
      const btn = document.getElementById(s + '_' + studentId);
      btn.className = 'btn btn-xs att-btn ' + (s === status ? status : 'none');
    });
  }

  function markAll() {
    const classId = document.getElementById('attClassSelect').value;
    if (!classId) { App.toast('Select a class first'); return; }
    DB.getStudentsByClass(classId).forEach(s => mark(s.id, 'P'));
  }

  function save() {
    const classId = document.getElementById('attClassSelect').value;
    const date    = document.getElementById('attDate').value;
    if (!classId || !date) { App.toast('Select class and date'); return; }

    const students = DB.getStudentsByClass(classId);
    const records  = students.map(s => {
      let status = 'A';
      if (document.getElementById('P_' + s.id)?.classList.contains('P')) status = 'P';
      if (document.getElementById('L_' + s.id)?.classList.contains('L')) status = 'L';
      return { studentId: s.id, status };
    });

    DB.saveAttendance(classId, date, records);
    App.toast('Attendance saved ✅');
  }

  // ── Staff Attendance ──────────────────────────────────────

  function loadStaff() {
    const date = document.getElementById('staffAttDate').value;
    const el   = document.getElementById('staffAttList');
    document.getElementById('saveStaffAttBtn').style.display = 'none';

    if (!date) { el.innerHTML = ''; return; }

    const staff = DB.getStaff();
    if (!staff.length) {
      el.innerHTML = `<div class="empty"><div class="empty-title">No staff added</div></div>`;
      return;
    }

    const existing = DB.getStaffAttByDate(date);
    el.innerHTML = staff.map(s => {
      const status = existing ? (existing.records.find(r => r.staffId === s.id)?.status || 'A') : 'P';
      return `<div class="list-item fade-in">
        <div class="avatar">${s.name.charAt(0).toUpperCase()}</div>
        <div class="item-info">
          <div class="item-name">${s.name}</div>
          <div class="item-sub">${s.designation || s.staffType || 'Staff'}</div>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-xs att-btn ${status === 'P' ? 'P' : 'none'}" id="sP_${s.id}" onclick="Attendance.markStaff('${s.id}','P')">P</button>
          <button class="btn btn-xs att-btn ${status === 'A' ? 'A' : 'none'}" id="sA_${s.id}" onclick="Attendance.markStaff('${s.id}','A')">A</button>
          <button class="btn btn-xs att-btn ${status === 'L' ? 'L' : 'none'}" id="sL_${s.id}" onclick="Attendance.markStaff('${s.id}','L')">L</button>
        </div>
      </div>`;
    }).join('');

    document.getElementById('saveStaffAttBtn').style.display = 'block';
  }

  function markStaff(staffId, status) {
    ['P','A','L'].forEach(s => {
      const btn = document.getElementById('s' + s + '_' + staffId);
      btn.className = 'btn btn-xs att-btn ' + (s === status ? status : 'none');
    });
  }

  function markAllStaff() {
    DB.getStaff().forEach(s => markStaff(s.id, 'P'));
  }

  function saveStaff() {
    const date = document.getElementById('staffAttDate').value;
    if (!date) { App.toast('Select a date'); return; }

    const staff   = DB.getStaff();
    const records = staff.map(s => {
      let status = 'A';
      if (document.getElementById('sP_' + s.id)?.classList.contains('P')) status = 'P';
      if (document.getElementById('sL_' + s.id)?.classList.contains('L')) status = 'L';
      return { staffId: s.id, status };
    });

    DB.saveStaffAttendance(date, records);
    App.toast('Staff attendance saved ✅');
  }

  return { init, switchTab, load, mark, markAll, save, loadStaff, markStaff, markAllStaff, saveStaff };

})();

/* ============================================================
   students.js — Student Management
   ============================================================ */

const Students = (() => {

  let _classFilter = '';

  function render() {
    _buildChips();
    _renderList();
  }

  function _buildChips() {
    const classes = DB.getClasses();
    const row     = document.getElementById('studentClassChips');
    row.innerHTML = `<span class="chip ${!_classFilter ? 'active' : ''}" onclick="Students.setFilter('',this)">All</span>` +
      classes.map(c => `<span class="chip ${_classFilter === c.id ? 'active' : ''}" onclick="Students.setFilter('${c.id}',this)">${c.displayName}</span>`).join('');
  }

  function setFilter(classId, el) {
    _classFilter = classId;
    document.querySelectorAll('#studentClassChips .chip').forEach(c => c.classList.remove('active'));
    el.classList.add('active');
    _renderList();
  }

  function _renderList() {
    const search   = (document.getElementById('studentSearch')?.value || '').toLowerCase();
    let students   = DB.getStudents();
    const classes  = DB.getClasses();

    if (_classFilter) students = students.filter(s => s.classId === _classFilter);
    if (search)       students = students.filter(s =>
      s.name.toLowerCase().includes(search) || (s.rollNo || '').includes(search)
    );

    const el = document.getElementById('studentList');
    if (!students.length) {
      el.innerHTML = `<div class="empty"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg><div class="empty-title">No students found</div><div class="empty-sub">Tap + Add Student to begin</div></div>`;
      return;
    }

    el.innerHTML = students.map(s => {
      const cls = classes.find(c => c.id === s.classId);
      return `<div class="list-item fade-in">
        <div class="avatar">${s.photo ? `<img src="${s.photo}">` : s.name.charAt(0).toUpperCase()}</div>
        <div class="item-info">
          <div class="item-name">${s.name}</div>
          <div class="item-sub">${cls ? cls.displayName : '—'} ${s.rollNo ? '• Roll ' + s.rollNo : ''}</div>
          <div class="item-sub">📱 ${s.mobile}</div>
        </div>
        <div class="item-actions">
          <button class="btn btn-outline btn-xs" onclick="Students.view('${s.id}')">View</button>
          <button class="btn btn-ghost btn-xs" onclick="Students.edit('${s.id}')">Edit</button>
          <button class="btn btn-danger btn-xs" onclick="Students.remove('${s.id}')">✕</button>
        </div>
      </div>`;
    }).join('');
  }

  function openAdd() {
    _clearForm();
    document.getElementById('studentSheetTitle').textContent = 'Add Student';
    // Populate class dropdown
    document.getElementById('sClassId').innerHTML = Classes.getOptions();
    App.openSheet('studentSheet');
  }

  function edit(id) {
    const s = DB.getStudentById(id);
    if (!s) return;
    document.getElementById('studentSheetTitle').textContent = 'Edit Student';
    document.getElementById('sEditId').value       = s.id;
    document.getElementById('sName').value         = s.name;
    document.getElementById('sRollNo').value       = s.rollNo || '';
    document.getElementById('sClassId').innerHTML  = Classes.getOptions();
    document.getElementById('sClassId').value      = s.classId;
    document.getElementById('sDob').value          = s.dob || '';
    document.getElementById('sAdmDate').value      = s.admissionDate || '';
    document.getElementById('sParent').value       = s.parentName;
    document.getElementById('sMobile').value       = s.mobile;
    if (s.photo) {
      document.getElementById('sPhotoPreview').src          = s.photo;
      document.getElementById('sPhotoPreview').style.display = 'block';
      document.getElementById('sPhotoPlaceholder').style.display = 'none';
    }
    App.openSheet('studentSheet');
  }

  function save() {
    const name    = document.getElementById('sName').value.trim();
    const classId = document.getElementById('sClassId').value;
    const parent  = document.getElementById('sParent').value.trim();
    const mobile  = document.getElementById('sMobile').value.trim();
    const editId  = document.getElementById('sEditId').value;

    if (!name || !classId || !parent || !mobile) { App.toast('Fill required fields (*)'); return; }

    const photo = document.getElementById('sPhotoPreview').src;
    const data  = {
      name, classId,
      rollNo:        document.getElementById('sRollNo').value.trim(),
      dob:           document.getElementById('sDob').value,
      admissionDate: document.getElementById('sAdmDate').value,
      parentName:    parent, mobile,
      photo:         photo && photo.startsWith('data:') ? photo : ''
    };

    if (editId) { DB.updateStudent(editId, data); App.toast('Student updated ✅'); }
    else        { DB.addStudent(data);            App.toast('Student added ✅'); }

    App.closeSheet('studentSheet');
    render();
  }

  function remove(id) {
    const s = DB.getStudentById(id);
    if (!confirm(`Delete ${s.name}? All their fees and marks will also be removed.`)) return;
    DB.deleteStudent(id);
    App.toast('Student deleted');
    render();
  }

  function view(id) {
    const s      = DB.getStudentById(id);
    const cls    = DB.getClassById(s.classId);
    const fees   = DB.getFeesByStudent(id);
    const paid   = fees.reduce((t, f) => t + Number(f.paidAmount || 0), 0);
    const total  = fees.reduce((t, f) => t + Number(f.totalAmount || 0), 0);
    const pending = Math.max(0, total - paid);

    // Attendance summary
    const att     = DB.getAttendance().filter(a => a.classId === s.classId);
    let present   = 0;
    att.forEach(a => { const r = a.records.find(r => r.studentId === id); if (r?.status === 'P') present++; });
    const attPct  = att.length ? Math.round(present / att.length * 100) : null;

    document.getElementById('profileContent').innerHTML = `
      <div class="text-center" style="margin-bottom:20px;">
        <div class="avatar" style="width:72px;height:72px;font-size:28px;margin:0 auto 12px;">
          ${s.photo ? `<img src="${s.photo}">` : s.name.charAt(0).toUpperCase()}
        </div>
        <div style="font-size:20px;font-weight:700;">${s.name}</div>
        <span class="badge badge-blue">${cls ? cls.displayName : '—'}</span>
        ${s.rollNo ? `<span class="badge badge-gray" style="margin-left:6px;">Roll ${s.rollNo}</span>` : ''}
      </div>
      <div class="divider"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:13px;margin-bottom:16px;">
        <div><div class="text-muted text-xs" style="margin-bottom:2px;">DATE OF BIRTH</div><div class="font-bold">${DB.fmtDate(s.dob)}</div></div>
        <div><div class="text-muted text-xs" style="margin-bottom:2px;">ADMISSION</div><div class="font-bold">${DB.fmtDate(s.admissionDate)}</div></div>
        <div><div class="text-muted text-xs" style="margin-bottom:2px;">PARENT</div><div class="font-bold">${s.parentName}</div></div>
        <div><div class="text-muted text-xs" style="margin-bottom:2px;">MOBILE</div><div class="font-bold">${s.mobile}</div></div>
      </div>
      <div class="stat-grid">
        <div class="stat-card green"><div class="stat-label">Fees Paid</div><div class="stat-value">₹${paid.toLocaleString('en-IN')}</div></div>
        <div class="stat-card ${pending > 0 ? 'orange' : 'green'}"><div class="stat-label">Pending</div><div class="stat-value">₹${pending.toLocaleString('en-IN')}</div></div>
        ${attPct !== null ? `<div class="stat-card"><div class="stat-label">Attendance</div><div class="stat-value">${attPct}%</div></div>` : ''}
      </div>`;
    App.openSheet('profileSheet');
  }

  function previewPhoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      document.getElementById('sPhotoPreview').src          = ev.target.result;
      document.getElementById('sPhotoPreview').style.display = 'block';
      document.getElementById('sPhotoPlaceholder').style.display = 'none';
    };
    reader.readAsDataURL(file);
  }

  function _clearForm() {
    ['sEditId','sName','sRollNo','sDob','sParent','sMobile'].forEach(id => document.getElementById(id).value = '');
    document.getElementById('sAdmDate').value               = DB.today();
    document.getElementById('sPhotoPreview').style.display  = 'none';
    document.getElementById('sPhotoPlaceholder').style.display = 'block';
    document.getElementById('sPhotoPreview').src            = '';
  }

  return { render, setFilter, openAdd, edit, save, remove, view, previewPhoto };

})();

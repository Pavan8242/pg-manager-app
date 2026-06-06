/* ============================================================
   reports.js — All Reports, CSV Export, Print Report Card
   ============================================================ */

const Reports = (() => {

  function init() {
    _populateFilters();
    switchTab('students');
  }

  function _populateFilters() {
    const opts = Classes.getOptions('All Classes');
    ['rptStudentClass','rptAttClass','rptResultClass'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = opts;
    });
    const now = new Date();
    document.getElementById('rptFeeFrom').value  = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    document.getElementById('rptFeeTo').value    = DB.today();
    document.getElementById('rptAttMonth').value = DB.thisMonth();
    document.getElementById('rptExpenseMonth').value = DB.thisMonth();
  }

  function switchTab(name) {
    ['students','staff','fees','expenses','pending','attendance','results'].forEach(t => {
      document.getElementById('rptPanel_' + t).style.display = t === name ? 'block' : 'none';
      document.getElementById('rptTab_' + t).classList.toggle('active', t === name);
    });
    if (name === 'students')   renderStudents();
    if (name === 'staff')      renderStaff();
    if (name === 'fees')       renderFees();
    if (name === 'expenses')   renderExpenses();
    if (name === 'pending')    renderPending();
    if (name === 'results')    renderResults();
  }

  // ── Students Report ───────────────────────────────────────
  function renderStudents() {
    const cls     = document.getElementById('rptStudentClass').value;
    const classes = DB.getClasses();
    let students  = DB.getStudents();
    if (cls) students = students.filter(s => s.classId === cls);
    const el = document.getElementById('rptStudentTable');
    if (!students.length) { el.innerHTML = _empty('No students found'); return; }
    el.innerHTML = `
      <div class="table-wrap">
        <table class="report-table">
          <thead><tr><th>#</th><th>Name</th><th>Class</th><th>Roll</th><th>Parent</th><th>Mobile</th></tr></thead>
          <tbody>${students.map((s, i) => {
            const c = classes.find(c => c.id === s.classId);
            return `<tr><td>${i+1}</td><td>${s.name}</td><td>${c ? c.displayName : '—'}</td><td>${s.rollNo||'—'}</td><td>${s.parentName}</td><td>${s.mobile}</td></tr>`;
          }).join('')}</tbody>
        </table>
      </div>
      <div class="text-right text-sm text-muted mt-8">Total: ${students.length} students</div>`;
  }

  function renderStaff() {
    const staff = DB.getStaff();
    const el = document.getElementById('rptStaffTable');
    if (!staff.length) { el.innerHTML = _empty('No staff found'); return; }
    const payroll = staff.reduce((sum, item) => sum + Number(item.salary || 0), 0);
    el.innerHTML = `
      <div class="stat-card orange" style="margin-bottom:12px;">
        <div class="stat-label">Monthly Payroll</div>
        <div class="stat-value">&#8377;${payroll.toLocaleString('en-IN')}</div>
      </div>
      <div class="table-wrap">
        <table class="report-table">
          <thead><tr><th>Name</th><th>Type</th><th>Designation</th><th>Salary</th><th>Mobile</th><th>Joining</th></tr></thead>
          <tbody>${staff.map(item => `<tr>
            <td>${item.name}</td>
            <td>${item.staffType}</td>
            <td>${item.designation}</td>
            <td>&#8377;${Number(item.salary || 0).toLocaleString('en-IN')}</td>
            <td>${item.mobile || '—'}</td>
            <td>${DB.fmtDate(item.joinDate)}</td>
          </tr>`).join('')}</tbody>
        </table>
      </div>`;
  }

  // ── Fees Report ───────────────────────────────────────────
  function renderFees() {
    const from    = document.getElementById('rptFeeFrom').value;
    const to      = document.getElementById('rptFeeTo').value;
    const students = DB.getStudents();
    const fees    = DB.getFees().filter(f => (!from || f.date >= from) && (!to || f.date <= to));
    const el      = document.getElementById('rptFeeTable');
    if (!fees.length) { el.innerHTML = _empty('No fee records in this range'); return; }
    const total   = fees.reduce((s, f) => s + Number(f.paidAmount || 0), 0);
    el.innerHTML  = `
      <div class="stat-card green" style="margin-bottom:12px;">
        <div class="stat-label">Total Collected</div>
        <div class="stat-value">&#8377;${total.toLocaleString('en-IN')}</div>
      </div>
      <div class="table-wrap">
        <table class="report-table">
          <thead><tr><th>Student</th><th>Fee</th><th>Paid</th><th>Total</th><th>Date</th><th>Receipt</th></tr></thead>
          <tbody>${fees.map(f => {
            const s = students.find(st => st.id === f.studentId);
            return `<tr>
              <td>${s ? s.name : 'Deleted'}</td>
              <td>${f.label || f.feeType}</td>
              <td style="color:var(--success)">&#8377;${Number(f.paidAmount).toLocaleString('en-IN')}</td>
              <td>&#8377;${Number(f.totalAmount).toLocaleString('en-IN')}</td>
              <td>${DB.fmtDate(f.date)}</td>
              <td>${f.receiptNo || '—'}</td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </div>`;
  }

  function renderExpenses() {
    const month = document.getElementById('rptExpenseMonth').value || DB.thisMonth();
    const rows = DB.getExpenses().filter(item => item.date.startsWith(month));
    const el = document.getElementById('rptExpenseTable');
    if (!rows.length) { el.innerHTML = _empty('No expense records for this month'); return; }
    const income = rows.filter(item => item.type === 'income').reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const expense = rows.filter(item => item.type === 'expense').reduce((sum, item) => sum + Number(item.amount || 0), 0);
    el.innerHTML = `
      <div class="stat-grid">
        <div class="stat-card green"><div class="stat-label">Income</div><div class="stat-value">&#8377;${income.toLocaleString('en-IN')}</div></div>
        <div class="stat-card red"><div class="stat-label">Expense</div><div class="stat-value">&#8377;${expense.toLocaleString('en-IN')}</div></div>
      </div>
      <div class="table-wrap">
        <table class="report-table">
          <thead><tr><th>Date</th><th>Type</th><th>Title</th><th>Category</th><th>Amount</th><th>Mode</th></tr></thead>
          <tbody>${rows.map(item => `<tr>
            <td>${DB.fmtDate(item.date)}</td>
            <td>${item.type}</td>
            <td>${item.title}</td>
            <td>${item.category}</td>
            <td style="color:${item.type === 'income' ? 'var(--success)' : 'var(--danger)'}">&#8377;${Number(item.amount).toLocaleString('en-IN')}</td>
            <td>${item.paymentMode || '—'}</td>
          </tr>`).join('')}</tbody>
        </table>
      </div>`;
  }

  // ── Pending Fees Report ───────────────────────────────────
  function renderPending() {
    const students = DB.getStudents();
    const classes  = DB.getClasses();
    const fees     = DB.getFees();
    const rows     = students.map(s => {
      const sf      = fees.filter(f => f.studentId === s.id);
      const paid    = sf.reduce((t, f) => t + Number(f.paidAmount || 0), 0);
      const total   = sf.reduce((t, f) => t + Number(f.totalAmount || 0), 0);
      const pending = total - paid;
      return { s, paid, total, pending };
    }).filter(r => r.pending > 0).sort((a, b) => b.pending - a.pending);

    const el = document.getElementById('rptPendingTable');
    if (!rows.length) {
      el.innerHTML = '<div class="empty"><div class="empty-title" style="color:var(--success)">All fees paid!</div></div>';
      return;
    }
    const grand = rows.reduce((t, r) => t + r.pending, 0);
    el.innerHTML = `
      <div class="stat-card red" style="margin-bottom:12px;">
        <div class="stat-label">Total Pending</div>
        <div class="stat-value">&#8377;${grand.toLocaleString('en-IN')}</div>
      </div>
      <div class="table-wrap">
        <table class="report-table">
          <thead><tr><th>Student</th><th>Class</th><th>Paid</th><th>Total</th><th>Pending</th></tr></thead>
          <tbody>${rows.map(r => {
            const c = classes.find(c => c.id === r.s.classId);
            return `<tr>
              <td>${r.s.name}</td>
              <td>${c ? c.displayName : '—'}</td>
              <td style="color:var(--success)">&#8377;${r.paid.toLocaleString('en-IN')}</td>
              <td>&#8377;${r.total.toLocaleString('en-IN')}</td>
              <td style="color:var(--danger);font-weight:700">&#8377;${r.pending.toLocaleString('en-IN')}</td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </div>
      <div class="text-right text-sm text-muted mt-8">${rows.length} students with pending fees</div>`;
  }

  // ── Attendance Report ─────────────────────────────────────
  function renderAttendance() {
    const classId = document.getElementById('rptAttClass').value;
    const month   = document.getElementById('rptAttMonth').value;
    const el      = document.getElementById('rptAttTable');
    if (!classId || !month) { el.innerHTML = _empty('Select class and month'); return; }

    const students = DB.getStudentsByClass(classId);
    const allAtt   = DB.getAttByClassMonth(classId, month);
    if (!students.length) { el.innerHTML = _empty('No students in this class'); return; }
    if (!allAtt.length)   { el.innerHTML = _empty('No attendance marked for this month'); return; }

    el.innerHTML = `
      <div class="card" style="margin-bottom:10px;">
        <span class="text-muted text-sm">Working Days: </span><b>${allAtt.length}</b>
      </div>
      <div class="table-wrap">
        <table class="report-table">
          <thead><tr><th>Student</th><th style="color:#81c784">P</th><th style="color:#e57373">A</th><th style="color:#ffb74d">L</th><th>%</th></tr></thead>
          <tbody>${students.map(s => {
            let p = 0, a = 0, l = 0;
            allAtt.forEach(att => {
              const r = att.records.find(r => r.studentId === s.id);
              if (r) { if (r.status === 'P') p++; else if (r.status === 'A') a++; else if (r.status === 'L') l++; }
            });
            const pct = allAtt.length ? Math.round(p / allAtt.length * 100) : 0;
            return `<tr>
              <td>${s.name}</td>
              <td style="color:var(--success)">${p}</td>
              <td style="color:var(--danger)">${a}</td>
              <td style="color:var(--warning)">${l}</td>
              <td><b style="color:${pct >= 75 ? 'var(--success)' : 'var(--danger)'}">${pct}%</b></td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </div>`;
  }

  // ── Results Report ────────────────────────────────────────
  function renderResults() {
    const classId = document.getElementById('rptResultClass').value;
    const examSel = document.getElementById('rptResultExam');

    const exams = classId ? DB.getExamsByClass(classId) : DB.getExams();
    examSel.innerHTML = '<option value="">-- All Exams --</option>' +
      exams.map(e => `<option value="${e.id}">${e.name} (${e.type})</option>`).join('');

    const examId   = examSel.value;
    let students   = classId ? DB.getStudentsByClass(classId) : DB.getStudents();
    const classes  = DB.getClasses();
    const el       = document.getElementById('rptResultTable');

    if (!students.length) { el.innerHTML = _empty('No students found'); return; }

    const rows = students.map(s => {
      const marks = DB.getMarks().filter(m => m.studentId === s.id && (!examId || m.examId === examId));
      if (!marks.length) return null;
      const exam     = examId ? DB.getExamById(examId) : null;
      const maxMark  = exam ? exam.maxMark : 100;
      const passMark = exam ? exam.passMark : 35;
      const obtained = marks.reduce((t, m) => t + m.obtained, 0);
      const total    = marks.length * maxMark;
      const pct      = total > 0 ? Math.round(obtained / total * 100) : 0;
      const grade    = DB.getGrade(pct);
      const pass     = pct >= Math.round(passMark / maxMark * 100);
      return { s, obtained, total, pct, grade, pass };
    }).filter(Boolean).sort((a, b) => b.pct - a.pct);

    if (!rows.length) { el.innerHTML = _empty('No marks found'); return; }

    el.innerHTML = `
      <div class="table-wrap">
        <table class="report-table">
          <thead><tr><th>Rank</th><th>Name</th><th>Marks</th><th>%</th><th>Grade</th><th>Result</th><th></th></tr></thead>
          <tbody>${rows.map((r, i) => `<tr>
            <td><b>${i + 1}</b></td>
            <td>${r.s.name}</td>
            <td>${r.obtained}/${r.total}</td>
            <td><b>${r.pct}%</b></td>
            <td><span class="badge ${r.grade.cls}">${r.grade.g}</span></td>
            <td><span class="badge ${r.pass ? 'badge-green' : 'badge-red'}">${r.pass ? 'Pass' : 'Fail'}</span></td>
            <td><button class="btn btn-primary btn-xs" onclick="Reports.printCard('${r.s.id}','${examId}')">Print</button></td>
          </tr>`).join('')}</tbody>
        </table>
      </div>`;
  }

  // ── Print Report Card ─────────────────────────────────────
  function printCard(studentId, examId) {
    const s      = DB.getStudentById(studentId);
    const cls    = DB.getClassById(s.classId);
    const exam   = examId ? DB.getExamById(examId) : null;
    const marks  = DB.getMarks().filter(m => m.studentId === studentId && (!examId || m.examId === examId));
    const maxMark  = exam ? exam.maxMark : 100;
    const passMark = exam ? exam.passMark : 35;
    const obtained = marks.reduce((t, m) => t + m.obtained, 0);
    const total    = marks.length * maxMark;
    const pct      = total > 0 ? Math.round(obtained / total * 100) : 0;
    const grade    = DB.getGrade(pct);
    const pass     = pct >= Math.round(passMark / maxMark * 100);
    const school   = App.getSchool();

    document.getElementById('printArea').innerHTML = `
      <div class="report-card-print">
        <h2>${school.name}</h2>
        <h3 style="margin-bottom:16px;">${exam ? exam.name + ' — ' + exam.type : 'Result'} Report Card</h3>
        <table style="width:100%;font-size:14px;margin-bottom:16px;border-collapse:collapse;">
          <tr><td style="padding:4px"><b>Name:</b> ${s.name}</td><td style="padding:4px"><b>Class:</b> ${cls ? cls.displayName : '—'}</td></tr>
          <tr><td style="padding:4px"><b>Roll No:</b> ${s.rollNo || '—'}</td><td style="padding:4px"><b>Parent:</b> ${s.parentName}</td></tr>
        </table>
        <table class="report-table" style="margin-bottom:16px;">
          <thead><tr><th>Subject</th><th>Obtained</th><th>Max</th><th>%</th><th>Grade</th></tr></thead>
          <tbody>${marks.map(m => {
            const mp = maxMark > 0 ? Math.round(m.obtained / maxMark * 100) : 0;
            return `<tr><td>${m.subject}</td><td>${m.obtained}</td><td>${maxMark}</td><td>${mp}%</td><td>${DB.getGrade(mp).g}</td></tr>`;
          }).join('')}</tbody>
        </table>
        <table style="width:100%;text-align:center;font-size:15px;border-collapse:collapse;">
          <tr>
            <td style="padding:8px"><b>Total</b><br>${obtained}/${total}</td>
            <td style="padding:8px"><b>Percentage</b><br>${pct}%</td>
            <td style="padding:8px"><b>Grade</b><br>${grade.g}</td>
            <td style="padding:8px"><b>Result</b><br><span style="color:${pass ? 'green' : 'red'};font-weight:700">${pass ? 'PASS' : 'FAIL'}</span></td>
          </tr>
        </table>
      </div>`;
    document.getElementById('printArea').style.display = 'block';
    window.print();
    document.getElementById('printArea').style.display = 'none';
  }

  // ── CSV Export ────────────────────────────────────────────
  function exportCSV(type) {
    const students = DB.getStudents();
    const classes  = DB.getClasses();
    const fees     = DB.getFees();
    const marks    = DB.getMarks();
    let rows = [], filename = '';

    if (type === 'students') {
      filename = 'students.csv';
      rows.push(['Name','PEN','Class','Roll No','Gender','DOB','Aadhaar','Parent','Father','Mother','Guardian','Mobile','Category','Minority','Disability','BPL','Scholarship','Medium','Admission','Address']);
      students.forEach(s => {
        const c = classes.find(c => c.id === s.classId);
        rows.push([s.name, s.pen||'', c ? c.displayName : '', s.rollNo||'', s.gender||'', s.dob||'', s.aadhaar||'', s.parentName, s.fatherName||'', s.motherName||'', s.guardianName||'', s.mobile, s.socialCategory||'', s.minority||'', s.disability||'', s.bpl||'', s.scholarship||'', s.medium||'', s.admissionDate||'', s.address||'']);
      });
    } else if (type === 'staff') {
      filename = 'staff.csv';
      rows.push(['Name','Type','Designation','Salary','Mobile','Email','Qualification','Joining Date','Aadhaar','Bank Account','Address']);
      DB.getStaff().forEach(item => {
        rows.push([item.name, item.staffType, item.designation, item.salary||0, item.mobile||'', item.email||'', item.qualification||'', item.joinDate||'', item.aadhaar||'', item.bankAccount||'', item.address||'']);
      });
    } else if (type === 'fees') {
      filename = 'fees.csv';
      rows.push(['Student','Class','Fee Label','Paid','Total','Pending','Date','Receipt']);
      fees.forEach(f => {
        const s = students.find(st => st.id === f.studentId);
        const c = s ? classes.find(c => c.id === s.classId) : null;
        rows.push([s ? s.name : 'Deleted', c ? c.displayName : '', f.label||f.feeType, f.paidAmount, f.totalAmount, Math.max(0, f.totalAmount - f.paidAmount), f.date, f.receiptNo||'']);
      });
    } else if (type === 'pending') {
      filename = 'pending_fees.csv';
      rows.push(['Student','Class','Total Fee','Paid','Pending']);
      students.forEach(s => {
        const sf      = fees.filter(f => f.studentId === s.id);
        const paid    = sf.reduce((t, f) => t + Number(f.paidAmount || 0), 0);
        const total   = sf.reduce((t, f) => t + Number(f.totalAmount || 0), 0);
        const pending = total - paid;
        if (pending > 0) {
          const c = classes.find(c => c.id === s.classId);
          rows.push([s.name, c ? c.displayName : '', total, paid, pending]);
        }
      });
    } else if (type === 'results') {
      filename = 'results.csv';
      rows.push(['Student','Class','Exam','Subject','Obtained','Max Mark','%','Grade','Pass/Fail']);
      marks.forEach(m => {
        const s   = students.find(st => st.id === m.studentId);
        const c   = s ? classes.find(c => c.id === s.classId) : null;
        const e   = DB.getExamById(m.examId);
        const max = e ? e.maxMark : 100;
        const pct = max > 0 ? Math.round(m.obtained / max * 100) : 0;
        rows.push([s ? s.name : '', c ? c.displayName : '', e ? e.name : '', m.subject, m.obtained, max, pct + '%', DB.getGrade(pct).g, m.obtained >= (e ? e.passMark : 35) ? 'Pass' : 'Fail']);
      });
    } else if (type === 'expenses') {
      filename = 'expenses.csv';
      rows.push(['Date','Type','Title','Category','Amount','Payment Mode','Vendor','Receipt','Note']);
      DB.getExpenses().forEach(item => {
        rows.push([item.date, item.type, item.title, item.category, item.amount, item.paymentMode||'', item.vendor||'', item.receiptNo||'', item.note||'']);
      });
    }

    if (rows.length <= 1) { App.toast('No data to export'); return; }
    const csv  = rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a    = document.createElement('a');
    a.href     = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    App.toast('Exported successfully');
  }

  function _empty(msg) {
    return `<div class="empty"><div class="empty-sub">${msg}</div></div>`;
  }

  return { init, switchTab, renderStudents, renderStaff, renderFees, renderExpenses, renderPending, renderAttendance, renderResults, printCard, exportCSV };

})();

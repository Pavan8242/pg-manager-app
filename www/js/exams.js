/* ============================================================
   exams.js — Exam Creation + Marks Entry + Results
   ============================================================ */

const Exams = (() => {

  let _subjectList = [];

  function render() {
    const exams    = DB.getExams();
    const classes  = DB.getClasses();
    const el       = document.getElementById('examList');

    if (!exams.length) {
      el.innerHTML = `<div class="empty"><svg viewBox="0 0 24 24"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg><div class="empty-title">No exams yet</div><div class="empty-sub">Tap + Create Exam to start</div></div>`;
      return;
    }

    el.innerHTML = exams.map(e => {
      const cls       = classes.find(c => c.id === e.classId);
      const marksCount = DB.getMarksByExam(e.id).length;
      return `<div class="list-item fade-in">
        <div class="avatar orange">📝</div>
        <div class="item-info">
          <div class="item-name">${e.name}</div>
          <div class="item-sub">${cls ? cls.displayName : '—'} • ${e.type}</div>
          <div class="item-sub">${e.subjects.length} subject(s) • Max: ${e.maxMark} • Pass: ${e.passMark}</div>
        </div>
        <div class="item-actions" style="flex-direction:column;gap:4px;">
          <button class="btn btn-primary btn-xs" onclick="Exams.openMarks('${e.id}')">Marks</button>
          <button class="btn btn-outline btn-xs" onclick="Exams.openCopy('${e.id}')">Copy</button>
          <button class="btn btn-danger btn-xs" onclick="Exams.remove('${e.id}')">✕</button>
        </div>
      </div>`;
    }).join('');
  }

  // ── Create Exam ───────────────────────────────────────────
  function openCreate() {
    _subjectList = [];
    document.getElementById('examClassSelect').innerHTML = Classes.getOptions();
    document.getElementById('examName').value   = '';
    document.getElementById('examMaxMark').value = '100';
    document.getElementById('examPassMark').value = '35';
    document.getElementById('examSubjectInput').value = '';
    document.getElementById('examSubjectTags').innerHTML = '';
    App.openSheet('examCreateSheet');
  }

  function addSubject() {
    const input = document.getElementById('examSubjectInput');
    const name  = input.value.trim();
    if (!name) return;
    if (name.length < 2) { App.toast('Enter a valid subject name'); return; }
    if (_subjectList.some(subject => subject.toLowerCase() === name.toLowerCase())) { App.toast('Subject already added'); return; }
    _subjectList.push(name);
    input.value = '';
    _renderSubjectTags();
  }

  function removeSubject(name) {
    _subjectList = _subjectList.filter(s => s !== name);
    _renderSubjectTags();
  }

  function _renderSubjectTags() {
    document.getElementById('examSubjectTags').innerHTML =
      _subjectList.map(s => `<div class="fee-tag">${s}<span class="fee-tag-remove" onclick="Exams.removeSubject('${s}')">×</span></div>`).join('');
  }

  function saveExam() {
    const classId  = document.getElementById('examClassSelect').value;
    const name     = document.getElementById('examName').value.trim();
    const type     = document.getElementById('examType').value;
    const maxMark  = Number(document.getElementById('examMaxMark').value);
    const passMark = Number(document.getElementById('examPassMark').value);

    if (!classId || !name) { App.toast('Fill class and exam name'); return; }
    if (!_subjectList.length) { App.toast('Add at least one subject'); return; }
    if (!Number.isFinite(maxMark) || maxMark <= 0) { App.toast('Enter a valid max mark'); return; }
    if (!Number.isFinite(passMark) || passMark < 0) { App.toast('Enter a valid pass mark'); return; }
    if (passMark >= maxMark) { App.toast('Pass mark must be less than max mark'); return; }

    DB.addExam({ classId, name, type, maxMark, passMark, subjects: [..._subjectList] });
    App.closeSheet('examCreateSheet');
    render();
    App.toast('Exam created ✅');
  }

  // ── Copy Exam ─────────────────────────────────────────────
  function openCopy(examId) {
    document.getElementById('copyExamId').value = examId;
    document.getElementById('copyTargetClass').innerHTML = Classes.getOptions('-- Select Target Class --');
    App.openSheet('examCopySheet');
  }

  function copyExam() {
    const examId      = document.getElementById('copyExamId').value;
    const targetClass = document.getElementById('copyTargetClass').value;
    if (!targetClass) { App.toast('Select a target class'); return; }
    DB.copyExam(examId, targetClass);
    App.closeSheet('examCopySheet');
    render();
    App.toast('Exam copied ✅');
  }

  // ── Enter Marks ───────────────────────────────────────────
  function openMarks(examId) {
    const exam     = DB.getExamById(examId);
    const students = DB.getStudentsByClass(exam.classId);
    const el       = document.getElementById('marksEntryArea');

    document.getElementById('marksExamTitle').textContent = exam.name + ' — ' + (DB.getClassById(exam.classId)?.displayName || '');

    if (!students.length) {
      el.innerHTML = '<div class="empty"><div class="empty-title">No students in this class</div></div>';
      App.openSheet('marksSheet');
      return;
    }

    el.innerHTML = students.map(s => {
      const existing = DB.getMarksByStudentExam(s.id, examId);
      return `<div class="card card-flat" style="margin-bottom:10px;">
        <div class="font-bold mb-8">${s.name}${s.rollNo ? ' (Roll ' + s.rollNo + ')' : ''}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          ${exam.subjects.map(sub => {
            const m   = existing.find(e => e.subject === sub);
            const val = m ? m.obtained : '';
            return `<div>
              <div class="text-xs text-muted mb-8" style="margin-bottom:4px;">${sub} (/${exam.maxMark})</div>
              <input type="number" class="form-control" id="mark_${s.id}_${sub.replace(/\s/g,'_')}" value="${val}" min="0" max="${exam.maxMark}" placeholder="0">
            </div>`;
          }).join('')}
        </div>
      </div>`;
    }).join('');

    document.getElementById('marksSheet').dataset.examId = examId;
    App.openSheet('marksSheet');
  }

  function saveMarks() {
    const examId   = document.getElementById('marksSheet').dataset.examId;
    const exam     = DB.getExamById(examId);
    const students = DB.getStudentsByClass(exam.classId);
    let invalid = false;

    students.forEach(s => {
      exam.subjects.forEach(sub => {
        const input = document.getElementById('mark_' + s.id + '_' + sub.replace(/\s/g,'_'));
        if (!input || input.value === '') return;
        const obtained = Number(input.value);
        if (!Number.isFinite(obtained) || obtained < 0 || obtained > exam.maxMark) {
          invalid = true;
          return;
        }
        DB.saveMark({ studentId: s.id, examId, subject: sub, obtained });
      });
    });

    if (invalid) { App.toast('Marks must be between 0 and max marks'); return; }
    App.closeSheet('marksSheet');
    App.toast('Marks saved ✅');
  }

  function remove(id) {
    if (!confirm('Delete this exam and all its marks?')) return;
    DB.deleteExam(id);
    render();
    App.toast('Exam deleted');
  }

  return { render, openCreate, addSubject, removeSubject, saveExam, openCopy, copyExam, openMarks, saveMarks, remove };

})();

/* ============================================================
   fees.js — Fee Structure per Class + Fee Collection
   ============================================================ */

const Fees = (() => {

  const FEE_TYPES = ['Monthly Fee','Term Fee','Annual Fee','Transport Fee','Exam Fee','Library Fee','Uniform Fee','Miscellaneous'];

  function render() {
    _renderStats();
    _renderList();
  }

  function _renderStats() {
    const fees    = DB.getFees();
    const paid    = fees.reduce((s, f) => s + Number(f.paidAmount || 0), 0);
    const total   = fees.reduce((s, f) => s + Number(f.totalAmount || 0), 0);
    document.getElementById('feeStatPaid').textContent    = '₹' + paid.toLocaleString('en-IN');
    document.getElementById('feeStatPending').textContent = '₹' + Math.max(0, total - paid).toLocaleString('en-IN');
  }

  function _renderList() {
    const search   = (document.getElementById('feeSearch')?.value || '').toLowerCase();
    const fees     = DB.getFees();
    const students = DB.getStudents();
    const el       = document.getElementById('feeList');

    let filtered = fees;
    if (search) filtered = filtered.filter(f => {
      const s = students.find(st => st.id === f.studentId);
      return s && s.name.toLowerCase().includes(search);
    });

    if (!filtered.length) {
      el.innerHTML = `<div class="empty"><svg viewBox="0 0 24 24"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg><div class="empty-title">No fee records</div><div class="empty-sub">Tap + Collect Fee to add</div></div>`;
      return;
    }

    el.innerHTML = filtered.map(f => {
      const s       = students.find(st => st.id === f.studentId);
      const pending = Math.max(0, f.totalAmount - f.paidAmount);
      const pct     = f.totalAmount > 0 ? Math.min(100, Math.round(f.paidAmount / f.totalAmount * 100)) : 0;
      return `<div class="card fade-in">
        <div class="flex-between mb-8">
          <div>
            <div class="font-bold">${s ? s.name : 'Deleted Student'}</div>
            <div class="text-sm text-muted">${f.label || f.feeType} • ${DB.fmtDate(f.date)}</div>
          </div>
          <span class="badge ${pending === 0 ? 'badge-green' : 'badge-orange'}">${pending === 0 ? '✓ Paid' : '₹' + pending + ' due'}</span>
        </div>
        <div class="text-sm text-muted mb-8">Paid: <b style="color:var(--success)">₹${Number(f.paidAmount).toLocaleString('en-IN')}</b> / Total: <b>₹${Number(f.totalAmount).toLocaleString('en-IN')}</b>${f.receiptNo ? ' • Receipt: ' + f.receiptNo : ''}</div>
        <div class="progress-track mb-8"><div class="progress-fill ${pending === 0 ? 'green' : ''}" style="width:${pct}%"></div></div>
        <div class="text-right"><button class="btn btn-danger btn-xs" onclick="Fees.remove('${f.id}')">Delete</button></div>
      </div>`;
    }).join('');
  }

  // ── Fee Structure ─────────────────────────────────────────
  function openStructure() {
    document.getElementById('structureClassSelect').innerHTML = Classes.getOptions();
    _renderStructureList();
    App.openSheet('feeStructureSheet');
  }

  function _renderStructureList() {
    const classId = document.getElementById('structureClassSelect').value;
    const el      = document.getElementById('feeStructureList');
    if (!classId) { el.innerHTML = '<div class="text-muted text-sm text-center" style="padding:16px;">Select a class to view its fee structure</div>'; return; }
    const list = DB.getFeeStructureByClass(classId);
    if (!list.length) { el.innerHTML = '<div class="text-muted text-sm text-center" style="padding:16px;">No fee structure yet for this class</div>'; return; }
    el.innerHTML = list.map(f =>
      `<div class="fee-tag">${f.label}: ₹${Number(f.amount).toLocaleString('en-IN')}<span class="fee-tag-remove" onclick="Fees.removeStructure('${f.id}')">×</span></div>`
    ).join('');
  }

  function addStructureItem() {
    const classId = document.getElementById('structureClassSelect').value;
    const label   = document.getElementById('structureFeeLabel').value.trim() || document.getElementById('structureFeeType').value;
    const amount  = document.getElementById('structureAmount').value;
    const feeType = document.getElementById('structureFeeType').value;

    if (!classId) { App.toast('Select a class first'); return; }
    if (!label || !amount) { App.toast('Fill label and amount'); return; }

    DB.addFeeStructure({ classId, label, feeType, amount: Number(amount) });
    document.getElementById('structureFeeLabel').value  = '';
    document.getElementById('structureAmount').value    = '';
    _renderStructureList();
    App.toast('Fee structure saved ✅');
  }

  function removeStructure(id) {
    DB.deleteFeeStructure(id);
    _renderStructureList();
    App.toast('Removed');
  }

  function onStructureClassChange() { _renderStructureList(); }

  // ── Fee Collection ────────────────────────────────────────
  function openCollect() {
    document.getElementById('feeCollectClassSelect').innerHTML = Classes.getOptions();
    document.getElementById('feeStudentSelect').innerHTML      = '<option value="">-- Select Class First --</option>';
    document.getElementById('feeCollectItems').innerHTML       = '';
    document.getElementById('feeCollectDate').value           = DB.today();
    document.getElementById('feeReceiptNo').value             = '';
    App.openSheet('feeCollectSheet');
  }

  function onCollectClassChange() {
    const classId  = document.getElementById('feeCollectClassSelect').value;
    const students = DB.getStudentsByClass(classId);
    document.getElementById('feeStudentSelect').innerHTML =
      '<option value="">-- Select Student --</option>' +
      students.map(s => `<option value="${s.id}">${s.name}${s.rollNo ? ' (Roll ' + s.rollNo + ')' : ''}</option>`).join('');
    document.getElementById('feeCollectItems').innerHTML = '';
  }

  function onCollectStudentChange() {
    const classId   = document.getElementById('feeCollectClassSelect').value;
    const studentId = document.getElementById('feeStudentSelect').value;
    if (!classId || !studentId) return;

    const structure = DB.getFeeStructureByClass(classId);
    const el        = document.getElementById('feeCollectItems');

    if (!structure.length) {
      el.innerHTML = `<div class="text-muted text-sm" style="padding:8px;">No fee structure for this class. <button class="btn-link" onclick="App.closeSheet('feeCollectSheet');Fees.openStructure()">Set up fee structure</button></div>`;
      return;
    }

    el.innerHTML = structure.map(f => `
      <div class="card card-flat" style="margin-bottom:8px;">
        <div class="flex-between mb-8">
          <div class="font-bold text-sm">${f.label}</div>
          <div class="text-muted text-sm">Total: ₹${Number(f.amount).toLocaleString('en-IN')}</div>
        </div>
        <div class="form-group mb-0">
          <label>Amount Paying (₹)</label>
          <input type="number" class="form-control" id="collectAmt_${f.id}" placeholder="0" max="${f.amount}">
        </div>
      </div>`).join('');
  }

  function saveCollection() {
    const classId   = document.getElementById('feeCollectClassSelect').value;
    const studentId = document.getElementById('feeStudentSelect').value;
    const date      = document.getElementById('feeCollectDate').value;
    const receipt   = document.getElementById('feeReceiptNo').value.trim();

    if (!studentId || !date) { App.toast('Select student and date'); return; }

    const structure = DB.getFeeStructureByClass(classId);
    let saved = 0;

    structure.forEach(f => {
      const amtEl = document.getElementById('collectAmt_' + f.id);
      if (!amtEl) return;
      const amt = Number(amtEl.value);
      if (amt > 0) {
        DB.addFee({ studentId, structureId: f.id, label: f.label, feeType: f.feeType, totalAmount: f.amount, paidAmount: amt, date, receiptNo: receipt });
        saved++;
      }
    });

    if (!saved) { App.toast('Enter at least one amount'); return; }

    App.closeSheet('feeCollectSheet');
    render();
    App.toast(`${saved} fee record(s) saved ✅`);
  }

  function remove(id) {
    if (!confirm('Delete this fee record?')) return;
    DB.deleteFee(id);
    render();
    App.toast('Deleted');
  }

  // expose fee types for structure form
  function getFeeTypeOptions() {
    return FEE_TYPES.map(t => `<option value="${t}">${t}</option>`).join('');
  }

  return { render, openStructure, addStructureItem, removeStructure, onStructureClassChange, openCollect, onCollectClassChange, onCollectStudentChange, saveCollection, remove, getFeeTypeOptions };

})();

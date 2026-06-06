/* ============================================================
   fees.js - Fee Structure per Class + Fee Collection
   ============================================================ */

const Fees = (() => {

  const FEE_TYPES = ['Monthly Fee', 'Term Fee', 'Annual Fee', 'Transport Fee', 'Exam Fee', 'Library Fee', 'Uniform Fee', 'Miscellaneous'];
  const RUPEE = '\u20B9';

  function render() {
    _renderStats();
    _renderList();
  }

  function _renderStats() {
    const fees = DB.getFees();
    const paid = fees.reduce((s, f) => s + Number(f.paidAmount || 0), 0);
    const total = fees.reduce((s, f) => s + Number(f.totalAmount || 0), 0);
    document.getElementById('feeStatPaid').textContent = RUPEE + paid.toLocaleString('en-IN');
    document.getElementById('feeStatPending').textContent = RUPEE + Math.max(0, total - paid).toLocaleString('en-IN');
  }

  function _renderList() {
    const search = (document.getElementById('feeSearch')?.value || '').toLowerCase();
    const fees = DB.getFees();
    const students = DB.getStudents();
    const el = document.getElementById('feeList');

    let filtered = fees;
    if (search) {
      filtered = filtered.filter(fee => {
        const student = students.find(item => item.id === fee.studentId);
        return student && student.name.toLowerCase().includes(search);
      });
    }

    if (!filtered.length) {
      el.innerHTML = `<div class="empty"><svg viewBox="0 0 24 24"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg><div class="empty-title">No fee records</div><div class="empty-sub">Tap + Collect Fee to add</div></div>`;
      return;
    }

    el.innerHTML = filtered.map(fee => {
      const student = students.find(item => item.id === fee.studentId);
      const pending = Math.max(0, fee.totalAmount - fee.paidAmount);
      const pct = fee.totalAmount > 0 ? Math.min(100, Math.round((fee.paidAmount / fee.totalAmount) * 100)) : 0;

      return `<div class="card fade-in">
        <div class="flex-between mb-8">
          <div>
            <div class="font-bold">${student ? student.name : 'Deleted Student'}</div>
            <div class="text-sm text-muted">${fee.label || fee.feeType} - ${DB.fmtDate(fee.date)}</div>
          </div>
          <span class="badge ${pending === 0 ? 'badge-green' : 'badge-orange'}">${pending === 0 ? 'Paid' : RUPEE + pending + ' due'}</span>
        </div>
        <div class="text-sm text-muted mb-8">Paid: <b style="color:var(--success)">${RUPEE}${Number(fee.paidAmount).toLocaleString('en-IN')}</b> / Total: <b>${RUPEE}${Number(fee.totalAmount).toLocaleString('en-IN')}</b>${fee.receiptNo ? ' Receipt: ' + fee.receiptNo : ''}</div>
        <div class="progress-track mb-8"><div class="progress-fill ${pending === 0 ? 'green' : ''}" style="width:${pct}%"></div></div>
        <div class="text-right"><button class="btn btn-danger btn-xs" onclick="Fees.remove('${fee.id}')">Delete</button></div>
      </div>`;
    }).join('');
  }

  function openStructure() {
    document.getElementById('structureClassSelect').innerHTML = Classes.getOptions();
    _renderStructureList();
    App.openSheet('feeStructureSheet');
  }

  function _renderStructureList() {
    const classId = document.getElementById('structureClassSelect').value;
    const el = document.getElementById('feeStructureList');
    if (!classId) {
      el.innerHTML = '<div class="text-muted text-sm text-center" style="padding:16px;">Select a class to view its fee structure</div>';
      return;
    }

    const list = DB.getFeeStructureByClass(classId);
    if (!list.length) {
      el.innerHTML = '<div class="text-muted text-sm text-center" style="padding:16px;">No fee structure yet for this class</div>';
      return;
    }

    el.innerHTML = list.map(item =>
      `<div class="fee-tag">${item.label}: ${RUPEE}${Number(item.amount).toLocaleString('en-IN')}<span class="fee-tag-remove" onclick="Fees.removeStructure('${item.id}')">x</span></div>`
    ).join('');
  }

  function addStructureItem() {
    const classId = document.getElementById('structureClassSelect').value;
    const label = document.getElementById('structureFeeLabel').value.trim() || document.getElementById('structureFeeType').value;
    const amount = Number(document.getElementById('structureAmount').value);
    const feeType = document.getElementById('structureFeeType').value;

    if (!classId) { App.toast('Select a class first'); return; }
    if (!label) { App.toast('Enter a fee label'); return; }
    if (!Number.isFinite(amount) || amount <= 0) { App.toast('Enter a valid amount'); return; }

    DB.addFeeStructure({ classId, label, feeType, amount });
    document.getElementById('structureFeeLabel').value = '';
    document.getElementById('structureAmount').value = '';
    _renderStructureList();
    App.toast('Fee structure saved');
  }

  function removeStructure(id) {
    DB.deleteFeeStructure(id);
    _renderStructureList();
    App.toast('Removed');
  }

  function onStructureClassChange() {
    _renderStructureList();
  }

  function openCollect() {
    document.getElementById('feeCollectClassSelect').innerHTML = Classes.getOptions();
    document.getElementById('feeStudentSelect').innerHTML = '<option value="">-- Select Class First --</option>';
    document.getElementById('feeCollectItems').innerHTML = '';
    document.getElementById('feeCollectDate').value = DB.today();
    document.getElementById('feeReceiptNo').value = '';
    App.openSheet('feeCollectSheet');
  }

  function onCollectClassChange() {
    const classId = document.getElementById('feeCollectClassSelect').value;
    const students = DB.getStudentsByClass(classId);
    document.getElementById('feeStudentSelect').innerHTML =
      '<option value="">-- Select Student --</option>' +
      students.map(student => `<option value="${student.id}">${student.name}${student.rollNo ? ' (Roll ' + student.rollNo + ')' : ''}</option>`).join('');
    document.getElementById('feeCollectItems').innerHTML = '';
  }

  function onCollectStudentChange() {
    const classId = document.getElementById('feeCollectClassSelect').value;
    const studentId = document.getElementById('feeStudentSelect').value;
    if (!classId || !studentId) return;

    const structure = DB.getFeeStructureByClass(classId);
    const el = document.getElementById('feeCollectItems');

    if (!structure.length) {
      el.innerHTML = `<div class="text-muted text-sm" style="padding:8px;">No fee structure for this class. <button class="btn-link" onclick="App.closeSheet('feeCollectSheet');Fees.openStructure()">Set up fee structure</button></div>`;
      return;
    }

    el.innerHTML = structure.map(item => `
      <div class="card card-flat" style="margin-bottom:8px;">
        <div class="flex-between mb-8">
          <div class="font-bold text-sm">${item.label}</div>
          <div class="text-muted text-sm">Total: ${RUPEE}${Number(item.amount).toLocaleString('en-IN')}</div>
        </div>
        <div class="form-group mb-0">
          <label>Amount Paying (${RUPEE})</label>
          <input type="number" class="form-control" id="collectAmt_${item.id}" placeholder="0" max="${item.amount}">
        </div>
      </div>`).join('');
  }

  function saveCollection() {
    const classId = document.getElementById('feeCollectClassSelect').value;
    const studentId = document.getElementById('feeStudentSelect').value;
    const date = document.getElementById('feeCollectDate').value;
    const receipt = document.getElementById('feeReceiptNo').value.trim();

    if (!classId || !studentId || !date) { App.toast('Select class, student and date'); return; }

    const structure = DB.getFeeStructureByClass(classId);
    let saved = 0;
    let invalidAmount = false;

    structure.forEach(item => {
      const amtEl = document.getElementById('collectAmt_' + item.id);
      if (!amtEl) return;
      const amt = Number(amtEl.value);
      if (amt > 0) {
        if (amt > Number(item.amount)) {
          invalidAmount = true;
          return;
        }
        DB.addFee({
          studentId,
          structureId: item.id,
          label: item.label,
          feeType: item.feeType,
          totalAmount: item.amount,
          paidAmount: amt,
          date,
          receiptNo: receipt,
        });
        saved += 1;
      }
    });

    if (invalidAmount) { App.toast('Paid amount cannot exceed total amount'); return; }
    if (!saved) { App.toast('Enter at least one amount'); return; }

    App.closeSheet('feeCollectSheet');
    render();
    App.toast(saved + ' fee record(s) saved');
  }

  function remove(id) {
    if (!confirm('Delete this fee record?')) return;
    DB.deleteFee(id);
    render();
    App.toast('Deleted');
  }

  function getFeeTypeOptions() {
    return FEE_TYPES.map(type => `<option value="${type}">${type}</option>`).join('');
  }

  return {
    render,
    openStructure,
    addStructureItem,
    removeStructure,
    onStructureClassChange,
    openCollect,
    onCollectClassChange,
    onCollectStudentChange,
    saveCollection,
    remove,
    getFeeTypeOptions,
  };

})();

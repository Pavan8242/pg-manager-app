/* ============================================================
   staff.js - Teaching and Non-Teaching Staff Management
   ============================================================ */

const Staff = (() => {

  const RUPEE = '\u20B9';

  function render() {
    _renderStats();
    _renderList();
  }

  function _renderStats() {
    const staff = DB.getStaff();
    const teachers = staff.filter(item => item.staffType === 'Teaching').length;
    const payroll = staff.reduce((sum, item) => sum + Number(item.salary || 0), 0);
    document.getElementById('staffStatTotal').textContent = staff.length;
    document.getElementById('staffStatTeachers').textContent = teachers;
    document.getElementById('staffStatPayroll').textContent = RUPEE + payroll.toLocaleString('en-IN');
  }

  function _renderList() {
    const search = (document.getElementById('staffSearch')?.value || '').toLowerCase();
    let staff = DB.getStaff();
    if (search) {
      staff = staff.filter(item =>
        item.name.toLowerCase().includes(search) ||
        (item.designation || '').toLowerCase().includes(search) ||
        (item.mobile || '').includes(search)
      );
    }

    const el = document.getElementById('staffList');
    if (!staff.length) {
      el.innerHTML = `<div class="empty"><svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 00-3-3.8"/><path d="M16 3.1a4 4 0 010 7.8"/></svg><div class="empty-title">No staff added</div><div class="empty-sub">Add teachers and school staff details</div></div>`;
      return;
    }

    el.innerHTML = staff.map(item => `
      <div class="list-item fade-in">
        <div class="avatar ${item.staffType === 'Teaching' ? '' : 'green'}">${item.name.charAt(0).toUpperCase()}</div>
        <div class="item-info">
          <div class="item-name">${item.name}</div>
          <div class="item-sub">${item.designation || 'Staff'} - ${item.staffType || 'Teaching'}</div>
          <div class="item-sub">${item.mobile || 'No mobile'} ${item.salary ? '- ' + RUPEE + Number(item.salary).toLocaleString('en-IN') + '/mo' : ''}</div>
        </div>
        <div class="item-actions">
          <button class="btn btn-outline btn-xs" onclick="Staff.view('${item.id}')">View</button>
          <button class="btn btn-ghost btn-xs" onclick="Staff.edit('${item.id}')">Edit</button>
          <button class="btn btn-danger btn-xs" onclick="Staff.remove('${item.id}')">Delete</button>
        </div>
      </div>`).join('');
  }

  function openAdd() {
    _clearForm();
    document.getElementById('staffSheetTitle').textContent = 'Add Staff';
    App.openSheet('staffSheet');
  }

  function edit(id) {
    const item = DB.getStaffById(id);
    if (!item) return;
    document.getElementById('staffSheetTitle').textContent = 'Edit Staff';
    document.getElementById('staffEditId').value = item.id;
    document.getElementById('staffName').value = item.name || '';
    document.getElementById('staffType').value = item.staffType || 'Teaching';
    document.getElementById('staffDesignation').value = item.designation || '';
    document.getElementById('staffSalary').value = item.salary || '';
    document.getElementById('staffMobile').value = item.mobile || '';
    document.getElementById('staffEmail').value = item.email || '';
    document.getElementById('staffQualification').value = item.qualification || '';
    document.getElementById('staffJoinDate').value = item.joinDate || '';
    document.getElementById('staffAadhaar').value = item.aadhaar || '';
    document.getElementById('staffBank').value = item.bankAccount || '';
    document.getElementById('staffAddress').value = item.address || '';
    App.openSheet('staffSheet');
  }

  function save() {
    const editId = document.getElementById('staffEditId').value;
    const name = document.getElementById('staffName').value.trim();
    const staffType = document.getElementById('staffType').value;
    const designation = document.getElementById('staffDesignation').value.trim();
    const salary = Number(document.getElementById('staffSalary').value || 0);
    const mobile = document.getElementById('staffMobile').value.trim();
    const email = document.getElementById('staffEmail').value.trim();
    const qualification = document.getElementById('staffQualification').value.trim();
    const joinDate = document.getElementById('staffJoinDate').value;
    const aadhaar = document.getElementById('staffAadhaar').value.trim();
    const bankAccount = document.getElementById('staffBank').value.trim();
    const address = document.getElementById('staffAddress').value.trim();

    if (name.length < 3) { App.toast('Enter staff name'); return; }
    if (!designation) { App.toast('Enter designation'); return; }
    if (!Number.isFinite(salary) || salary < 0) { App.toast('Enter valid salary'); return; }
    if (mobile && !/^\d{10}$/.test(mobile)) { App.toast('Enter valid 10-digit mobile'); return; }
    if (aadhaar && !/^\d{12}$/.test(aadhaar)) { App.toast('Aadhaar must be 12 digits'); return; }
    if (joinDate && joinDate > DB.today()) { App.toast('Joining date cannot be future'); return; }

    const data = { name, staffType, designation, salary, mobile, email, qualification, joinDate, aadhaar, bankAccount, address };
    if (editId) {
      DB.updateStaff(editId, data);
      App.toast('Staff updated');
    } else {
      DB.addStaff(data);
      App.toast('Staff added');
    }
    App.closeSheet('staffSheet');
    render();
  }

  function view(id) {
    const item = DB.getStaffById(id);
    if (!item) return;
    document.getElementById('staffProfileContent').innerHTML = `
      <div class="text-center" style="margin-bottom:18px;">
        <div class="avatar" style="width:72px;height:72px;font-size:28px;margin:0 auto 12px;">${item.name.charAt(0).toUpperCase()}</div>
        <div style="font-size:20px;font-weight:700;">${item.name}</div>
        <span class="badge badge-blue">${item.designation}</span>
      </div>
      <div class="detail-grid">
        ${_detail('Type', item.staffType)}
        ${_detail('Salary', item.salary ? RUPEE + Number(item.salary).toLocaleString('en-IN') + ' / month' : '')}
        ${_detail('Mobile', item.mobile)}
        ${_detail('Email', item.email)}
        ${_detail('Qualification', item.qualification)}
        ${_detail('Joining Date', DB.fmtDate(item.joinDate))}
        ${_detail('Aadhaar', item.aadhaar)}
        ${_detail('Bank Account', item.bankAccount)}
      </div>
      ${item.address ? `<div class="divider"></div><div class="text-muted text-xs mb-8">ADDRESS</div><div class="font-bold">${item.address}</div>` : ''}`;
    App.openSheet('staffProfileSheet');
  }

  function remove(id) {
    const item = DB.getStaffById(id);
    if (!item || !confirm(`Delete ${item.name}?`)) return;
    DB.deleteStaff(id);
    App.toast('Staff deleted');
    render();
  }

  function _detail(label, value) {
    return `<div><div class="text-muted text-xs">${label.toUpperCase()}</div><div class="font-bold">${value || '-'}</div></div>`;
  }

  function _clearForm() {
    ['staffEditId','staffName','staffDesignation','staffSalary','staffMobile','staffEmail','staffQualification','staffJoinDate','staffAadhaar','staffBank','staffAddress'].forEach(id => {
      document.getElementById(id).value = '';
    });
    document.getElementById('staffType').value = 'Teaching';
    document.getElementById('staffJoinDate').value = DB.today();
  }

  return { render, openAdd, edit, save, view, remove };

})();

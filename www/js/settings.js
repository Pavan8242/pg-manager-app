/* ============================================================
   settings.js — Settings, Backup, Password, School Info
   ============================================================ */

const Settings = (() => {

  function render() {
    const school = App.getSchool();
    document.getElementById('settingsSchoolName').textContent = school.name;
    document.getElementById('settingsUsername').textContent   = school.username;
  }

  // ── Change Password ───────────────────────────────────────
  function changePassword() {
    const oldPass = document.getElementById('settOldPass').value;
    const newPass = document.getElementById('settNewPass').value;
    const confirm = document.getElementById('settConfirmPass').value;
    const school  = App.getSchool();

    if (!oldPass || !newPass || !confirm) { App.toast('Fill all fields'); return; }
    if (oldPass !== school.password)      { App.toast('Current password is wrong'); return; }
    if (newPass !== confirm)              { App.toast('New passwords do not match'); return; }
    if (newPass.length < 4)              { App.toast('Password must be at least 4 characters'); return; }

    DB.updateSchool(school.id, { password: newPass });
    // Update active school reference in localStorage
    localStorage.setItem('lastSchoolId', school.id);
    document.getElementById('settOldPass').value    = '';
    document.getElementById('settNewPass').value    = '';
    document.getElementById('settConfirmPass').value = '';
    App.toast('Password updated successfully');
  }

  // ── Backup ────────────────────────────────────────────────
  function exportBackup() {
    const data     = DB.exportBackup();
    const json     = JSON.stringify(data, null, 2);
    const blob     = new Blob([json], { type: 'application/json' });
    const a        = document.createElement('a');
    const filename = 'schoolmanager_backup_' + DB.today() + '.json';
    a.href         = URL.createObjectURL(blob);
    a.download     = filename;
    a.click();
    App.toast('Backup exported');
  }

  function importBackup(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (!confirm('This will overwrite ALL existing data. Are you sure?')) return;

    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const data = JSON.parse(ev.target.result);
        DB.importBackup(data);
        App.toast('Backup restored! Please login again.');
        setTimeout(() => Auth.logout(), 1500);
      } catch (err) {
        App.toast('Invalid backup file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  // ── Delete School Data ────────────────────────────────────
  function deleteAllData() {
    const school = App.getSchool();
    const input  = prompt(`Type "${school.name}" to confirm deletion of all data:`);
    if (input !== school.name) { App.toast('Cancelled'); return; }
    DB.deleteSchool(school.id);
    App.toast('All data deleted');
    setTimeout(() => Auth.logout(), 1000);
  }

  return { render, changePassword, exportBackup, importBackup, deleteAllData };

})();

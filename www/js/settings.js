/* ============================================================
   settings.js — Settings, Backup, Password, School Info
   ============================================================ */

const Settings = (() => {

  function render() {
    const school = App.getSchool();
    document.getElementById('settingsSchoolName').textContent = school.name;
    document.getElementById('settingsSchoolNameInput').value = school.name;
    document.getElementById('settingsUsername').textContent   = school.username;
    if (school.logo) {
      document.getElementById('settingsSchoolLogoPreview').src = school.logo;
      document.getElementById('settingsSchoolLogoPreview').style.display = 'block';
      document.getElementById('settingsSchoolLogoPlaceholder').style.display = 'none';
    } else {
      document.getElementById('settingsSchoolLogoPreview').src = '';
      document.getElementById('settingsSchoolLogoPreview').style.display = 'none';
      document.getElementById('settingsSchoolLogoPlaceholder').style.display = 'flex';
    }
  }

  function updateSchoolProfile() {
    const school = App.getSchool();
    const name = document.getElementById('settingsSchoolNameInput').value.trim();
    const previewSrc = document.getElementById('settingsSchoolLogoPreview').src;
    const logo = previewSrc && previewSrc.startsWith('data:') ? previewSrc : (school.logo || '');

    if (name.length < 3) { App.toast('Enter a valid school name'); return; }

    const data = { name, logo };
    DB.updateSchool(school.id, data);
    App.updateSchool(data);
    document.getElementById('settingsSchoolName').textContent = name;
    App.toast('School profile updated');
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
    if (newPass.length < 4)               { App.toast('Password must be at least 4 characters'); return; }
    if (newPass === oldPass)              { App.toast('Choose a different new password'); return; }

    DB.updateSchool(school.id, { password: newPass });
    App.updateSchool({ password: newPass });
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
        setTimeout(() => Auth.logout(true), 1500);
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
    const input  = document.getElementById('settDeletePass').value;
    if (!input) { App.toast('Enter password to confirm'); return; }
    if (input !== school.password) { App.toast('Password is incorrect'); return; }
    DB.deleteSchool(school.id);
    document.getElementById('settDeletePass').value = '';
    App.toast('All data deleted');
    setTimeout(() => Auth.logout(true), 1000);
  }

  function previewLogo(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      document.getElementById('settingsSchoolLogoPreview').src = ev.target.result;
      document.getElementById('settingsSchoolLogoPreview').style.display = 'block';
      document.getElementById('settingsSchoolLogoPlaceholder').style.display = 'none';
    };
    reader.readAsDataURL(file);
  }

  return { render, updateSchoolProfile, changePassword, exportBackup, importBackup, deleteAllData, previewLogo };

})();

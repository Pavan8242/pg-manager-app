/* ============================================================
   auth.js — Login, Setup, Password, Security Question
   ============================================================ */

const Auth = (() => {

  // ── Show correct login panel ──────────────────────────────
  function init() {
    const schools = DB.getSchools();
    if (!schools.length) {
      _show('panelSetup');
    } else {
      const lastId = localStorage.getItem('lastSchoolId');
      const school = schools.find(s => s.id === lastId) || schools[0];
      document.getElementById('loginSchoolName').textContent = school.name;
      _show('panelLogin');
    }
  }

  function _show(panelId) {
    ['panelSetup','panelLogin','panelForgot'].forEach(id => {
      document.getElementById(id).style.display = id === panelId ? 'block' : 'none';
    });
  }

  // ── First time setup ──────────────────────────────────────
  function setup() {
    const name     = _val('setupSchoolName');
    const username = _val('setupUsername');
    const password = _val('setupPassword');
    const question = _val('setupSecQuestion');
    const answer   = _val('setupSecAnswer').toLowerCase().trim();

    if (!name || !username || !password || !question || !answer) {
      App.toast('Please fill all fields'); return;
    }
    if (password.length < 4) { App.toast('Password must be at least 4 characters'); return; }

    const school = DB.addSchool({ name, username, password, securityQuestion: question, securityAnswer: answer });
    localStorage.setItem('lastSchoolId', school.id);
    _loginSuccess(school);
  }

  // ── Login ─────────────────────────────────────────────────
  function login() {
    const username = _val('loginUsername');
    const password = _val('loginPassword');

    if (!username || !password) { App.toast('Enter username and password'); return; }

    const schools = DB.getSchools();
    const school  = schools.find(s => s.username === username && s.password === password);

    if (!school) { App.toast('Wrong username or password ❌'); return; }

    localStorage.setItem('lastSchoolId', school.id);
    _val('loginPassword', '');
    _loginSuccess(school);
  }

  // ── Forgot password flow ──────────────────────────────────
  function showForgot() {
    const lastId = localStorage.getItem('lastSchoolId');
    const school = DB.getSchools().find(s => s.id === lastId);
    if (!school) { App.toast('No school found'); return; }
    document.getElementById('forgotQuestion').textContent = school.securityQuestion || 'No security question set';
    _show('panelForgot');
  }

  function resetPassword() {
    const lastId  = localStorage.getItem('lastSchoolId');
    const school  = DB.getSchools().find(s => s.id === lastId);
    const answer  = _val('forgotAnswer').toLowerCase().trim();
    const newPass = _val('forgotNewPass');
    const confirm = _val('forgotConfirm');

    if (!answer || !newPass || !confirm) { App.toast('Fill all fields'); return; }
    if (answer !== (school.securityAnswer || '').toLowerCase().trim()) {
      App.toast('Wrong answer ❌'); return;
    }
    if (newPass !== confirm) { App.toast('Passwords do not match'); return; }
    if (newPass.length < 4)  { App.toast('Password too short'); return; }

    DB.updateSchool(school.id, { password: newPass });
    App.toast('Password reset! Please login ✅');
    _show('panelLogin');
    ['forgotAnswer','forgotNewPass','forgotConfirm'].forEach(id => _val(id, ''));
  }

  // ── Logout ────────────────────────────────────────────────
  function logout() {
    if (!confirm('Logout?')) return;
    DB.setSchool(null);
    document.getElementById('appScreen').classList.remove('active');
    document.getElementById('loginScreen').classList.add('active');
    init();
  }

  // ── Internal success handler ──────────────────────────────
  function _loginSuccess(school) {
    DB.setSchool(school.id);
    document.getElementById('loginScreen').classList.remove('active');
    document.getElementById('appScreen').classList.add('active');
    App.start(school);
  }

  // ── Helper ────────────────────────────────────────────────
  function _val(id, v) {
    const el = document.getElementById(id);
    if (v !== undefined) { el.value = v; return; }
    return el ? el.value.trim() : '';
  }

  return { init, setup, login, showForgot, resetPassword, logout };

})();

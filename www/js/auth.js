/* ============================================================
   auth.js - Login, Setup, Password, Security Question
   ============================================================ */

const Auth = (() => {

  function init() {
    // Auto-login if a valid school session exists
    const lastId = localStorage.getItem('lastSchoolId');
    if (lastId) {
      const school = DB.getSchools().find(s => s.id === lastId);
      if (school) { _loginSuccess(school); return; }
    }
    _clearAuthForms();
    _show('panelStart');
  }

  function showLogin() {
    const schools = DB.getSchools();
    if (!schools.length) {
      App.toast('Create your school first');
      _show('panelSetup');
      return;
    }

    const lastId = localStorage.getItem('lastSchoolId');
    const school = schools.find(s => s.id === lastId) || schools[0];
    document.getElementById('loginSchoolName').textContent = school.name;
    _show('panelLogin');
  }

  function showSetup() {
    _show('panelSetup');
  }

  function _show(panelId) {
    ['panelStart', 'panelSetup', 'panelLogin', 'panelForgot'].forEach(id => {
      document.getElementById(id).style.display = id === panelId ? 'block' : 'none';
    });
  }

  function setup() {
    const name = _val('setupSchoolName');
    const username = _val('setupUsername').toLowerCase();
    const password = _val('setupPassword');
    const question = _val('setupSecQuestion');
    const answer = _val('setupSecAnswer').toLowerCase().trim();
    const logo = document.getElementById('setupSchoolLogoPreview').src;

    if (name.length < 3) { App.toast('Enter a valid school name'); return; }
    if (!/^[a-z0-9._-]{3,20}$/i.test(username)) {
      App.toast('Username must be 3 to 20 letters or numbers');
      return;
    }
    if (password.length < 4) { App.toast('Password must be at least 4 characters'); return; }
    if (!question) { App.toast('Choose a security question'); return; }
    if (answer.length < 2) { App.toast('Enter a proper security answer'); return; }

    const existing = DB.getSchools().some(s => s.username.toLowerCase() === username);
    if (existing) { App.toast('Username already exists'); return; }

    const school = DB.addSchool({
      name,
      username,
      password,
      securityQuestion: question,
      securityAnswer: answer,
      logo: logo && logo.startsWith('data:') ? logo : '',
    });
    localStorage.setItem('lastSchoolId', school.id);
    _loginSuccess(school);
  }

  function login() {
    const username = _val('loginUsername').toLowerCase();
    const password = _val('loginPassword');

    if (!username || !password) { App.toast('Enter username and password'); return; }

    const school = DB.getSchools().find(s => s.username.toLowerCase() === username && s.password === password);
    if (!school) { App.toast('Wrong username or password'); return; }

    localStorage.setItem('lastSchoolId', school.id);
    _val('loginPassword', '');
    _loginSuccess(school);
  }

  function showForgot() {
    const lastId = localStorage.getItem('lastSchoolId');
    const school = DB.getSchools().find(s => s.id === lastId);
    if (!school) { App.toast('No school found'); return; }

    document.getElementById('forgotQuestion').textContent = school.securityQuestion || 'No security question set';
    _show('panelForgot');
  }

  function resetPassword() {
    const lastId = localStorage.getItem('lastSchoolId');
    const school = DB.getSchools().find(s => s.id === lastId);
    const answer = _val('forgotAnswer').toLowerCase().trim();
    const newPass = _val('forgotNewPass');
    const confirm = _val('forgotConfirm');

    if (!school) { App.toast('No school found'); return; }
    if (!answer || !newPass || !confirm) { App.toast('Fill all fields'); return; }
    if (answer !== (school.securityAnswer || '').toLowerCase().trim()) {
      App.toast('Wrong answer');
      return;
    }
    if (newPass.length < 4) { App.toast('Password must be at least 4 characters'); return; }
    if (newPass !== confirm) { App.toast('Passwords do not match'); return; }

    DB.updateSchool(school.id, { password: newPass });
    App.toast('Password reset. Please login again');
    _show('panelLogin');
    ['forgotAnswer', 'forgotNewPass', 'forgotConfirm'].forEach(id => _val(id, ''));
  }

  function logout(force = false) {
    if (!force && !confirm('Logout?')) return;
    DB.setSchool(null);
    document.getElementById('appScreen').classList.remove('active');
    document.getElementById('loginScreen').classList.add('active');
    init();
  }

  function goBack() {
    const forgotVisible = document.getElementById('panelForgot').style.display === 'block';
    const loginVisible = document.getElementById('panelLogin').style.display === 'block';
    const setupVisible = document.getElementById('panelSetup').style.display === 'block';

    if (forgotVisible || loginVisible || setupVisible) {
      _show('panelStart');
      return true;
    }

    return false;
  }

  function _loginSuccess(school) {
    DB.setSchool(school.id);
    document.getElementById('loginScreen').classList.remove('active');
    document.getElementById('appScreen').classList.add('active');
    App.start(school);
  }

  function _clearAuthForms() {
    [
      'setupSchoolName',
      'setupUsername',
      'setupPassword',
      'setupSecAnswer',
      'loginUsername',
      'loginPassword',
      'forgotAnswer',
      'forgotNewPass',
      'forgotConfirm',
    ].forEach(id => _val(id, ''));
    document.getElementById('setupSecQuestion').value = '';
    document.getElementById('setupSchoolLogoPreview').src = '';
    document.getElementById('setupSchoolLogoPreview').style.display = 'none';
    document.getElementById('setupSchoolLogoPlaceholder').style.display = 'flex';
  }

  function previewSetupLogo(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      document.getElementById('setupSchoolLogoPreview').src = ev.target.result;
      document.getElementById('setupSchoolLogoPreview').style.display = 'block';
      document.getElementById('setupSchoolLogoPlaceholder').style.display = 'none';
    };
    reader.readAsDataURL(file);
  }

  function _val(id, v) {
    const el = document.getElementById(id);
    if (!el) return '';
    if (v !== undefined) {
      el.value = v;
      return '';
    }
    return el.value.trim();
  }

  return { init, showLogin, showSetup, setup, login, showForgot, resetPassword, logout, goBack, previewSetupLogo };

})();

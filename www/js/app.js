/* ============================================================
   app.js - Navigation, Dashboard, Toast, Init
   Loaded LAST - depends on all other JS files
   ============================================================ */

const App = (() => {

  let _school = null;
  let _currentPage = 'dashboard';
  let _history = ['dashboard'];
  let _lastBackPressAt = 0;
  let _selectMenu = null;
  let _selectBackdrop = null;
  const PAGES = ['dashboard', 'classes', 'students', 'staff', 'fees', 'expenses', 'attendance', 'exams', 'reports', 'settings'];
  const RUPEE = '\u20B9';

  function start(school) {
    _school = school;
    _history = ['dashboard'];
    _currentPage = 'dashboard';
    _syncTopbar('dashboard');
    navTo('dashboard', { resetHistory: true });
    _initBottomNav();
  }

  function navTo(page, options = {}) {
    if (!PAGES.includes(page)) return;

    PAGES.forEach(name => {
      const pageEl = document.getElementById('page-' + name);
      if (pageEl) pageEl.style.display = 'none';
    });

    document.getElementById('page-' + page).style.display = 'block';
    document.querySelectorAll('[data-page]').forEach(el => {
      el.classList.toggle('active', el.dataset.page === page);
    });
    closeMenu();

    if (options.resetHistory) {
      _history = [page];
    } else if (_currentPage !== page && !options.skipHistory) {
      _history.push(page);
    }

    _currentPage = page;
    _syncTopbar(page);
    _loadPage(page);
  }

  function _syncTopbar(page) {
    const titles = {
      dashboard: 'Dashboard',
      classes: 'Classes',
      students: 'Students',
      staff: 'Staff',
      fees: 'Fees',
      expenses: 'Expenses',
      attendance: 'Attendance',
      exams: 'Exams and Marks',
      reports: 'Reports',
      settings: 'Settings',
    };

    document.getElementById('topbarTitle').textContent = _school ? _school.name : 'School Manager';
    document.getElementById('topbarSubtitle').textContent = titles[page] || 'Dashboard';
    document.getElementById('topbarBackBtn').classList.toggle('hidden', page === 'dashboard');
    document.getElementById('topbarHomeLogo').classList.toggle('hidden', page !== 'dashboard');
    const logoImg = document.getElementById('topbarHomeLogoImg');
    if (logoImg && _school?.logo) logoImg.src = _school.logo;
  }

  function _loadPage(page) {
    if (page === 'dashboard') loadDashboard();
    if (page === 'classes') Classes.render();
    if (page === 'students') Students.render();
    if (page === 'staff') Staff.render();
    if (page === 'fees') Fees.render();
    if (page === 'expenses') Expenses.render();
    if (page === 'attendance') Attendance.init();
    if (page === 'exams') Exams.render();
    if (page === 'reports') Reports.init();
    if (page === 'settings') Settings.render();
    _normalizeMoneyLabels();
  }

  function goBack() {
    if (_closeSelectMenu()) return true;
    if (document.getElementById('sideMenuPanel')?.classList.contains('active')) {
      closeMenu(); return true;
    }
    const openSheet = document.querySelector('.overlay.active');
    if (openSheet) { closeSheet(openSheet.id); return true; }

    if (document.getElementById('appScreen').classList.contains('active')) {
      if (_currentPage !== 'dashboard') {
        navTo('dashboard', { resetHistory: true });
        return true;
      }
      return _confirmExit();
    }

    if (typeof Auth.goBack === 'function') {
      const handled = Auth.goBack();
      if (handled) return true;
    }

    return _confirmExit();
  }

  function _confirmExit() {
    const now = Date.now();
    if (now - _lastBackPressAt < 1800) {
      if (window.navigator && window.navigator.app && typeof window.navigator.app.exitApp === 'function') {
        window.navigator.app.exitApp();
      }
      return false;
    }
    _lastBackPressAt = now;
    toast('Press back again to exit');
    return true;
  }

  function loadDashboard() {
    const students = DB.getStudents();
    const staff = DB.getStaff();
    const fees = DB.getFees();
    const expenses = DB.getExpenses().filter(item => item.type === 'expense' && item.date.startsWith(DB.thisMonth()));
    const now = new Date();

    document.getElementById('statStudents').textContent = students.length;
    document.getElementById('statStaff').textContent = staff.length;

    const collected = fees.reduce((sum, fee) => sum + Number(fee.paidAmount || 0), 0);
    const total = fees.reduce((sum, fee) => sum + Number(fee.totalAmount || 0), 0);
    const pending = Math.max(0, total - collected);

    document.getElementById('statCollected').textContent = RUPEE + collected.toLocaleString('en-IN');
    document.getElementById('statPending').textContent = RUPEE + pending.toLocaleString('en-IN');
    document.getElementById('statExpenses').textContent =
      RUPEE + expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0).toLocaleString('en-IN');

    const attendance = DB.getAttendance().filter(item => item.date === DB.today());
    let present = 0;
    let totalAttendance = 0;
    attendance.forEach(item => {
      item.records.forEach(record => {
        totalAttendance += 1;
        if (record.status === 'P') present += 1;
      });
    });

    document.getElementById('statAttendance').textContent =
      totalAttendance ? Math.round((present / totalAttendance) * 100) + '%' : '-';

    document.getElementById('dashSchoolName').textContent = _school.name;
    document.getElementById('dashDate').textContent =
      now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  function updateSchool(data) {
    _school = { ..._school, ...data };
    _syncTopbar(_currentPage);
    if (_currentPage === 'dashboard') loadDashboard();
    if (_currentPage === 'settings') Settings.render();
  }

  function _initBottomNav() {}

  function openMenu() {
    document.getElementById('sideMenuBackdrop').classList.add('active');
    document.getElementById('sideMenuPanel').classList.add('active');
  }

  function closeMenu() {
    document.getElementById('sideMenuBackdrop').classList.remove('active');
    document.getElementById('sideMenuPanel').classList.remove('active');
  }

  function _normalizeMoneyLabels() {
    ['statCollected', 'statPending', 'statExpenses', 'feeStatPaid', 'feeStatPending', 'staffStatPayroll', 'expenseStatIncome', 'expenseStatExpense', 'expenseStatBalance'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = el.textContent.replace(/^Rs /, RUPEE).replace(/^[^0-9-]+/, RUPEE);
    });
  }

  function toast(msg, duration = 2500) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), duration);
  }

  function openSheet(id) {
    const sheet = document.getElementById(id);
    if (sheet) sheet.classList.add('active');
  }

  function closeSheet(id) {
    const sheet = document.getElementById(id);
    if (sheet) sheet.classList.remove('active');
  }

  function _initSelectMenus() {
    document.addEventListener('pointerdown', evt => {
      const select = evt.target.closest('select.form-control');
      if (!select || select.disabled || select.multiple || select.size > 1) return;

      evt.preventDefault();
      evt.stopPropagation();
      _openSelectMenu(select);
    }, true);

    document.addEventListener('mousedown', _blockNativeSelectMenu, true);
    document.addEventListener('click', _blockNativeSelectMenu, true);

    document.addEventListener('keydown', evt => {
      if (evt.key === 'Escape' && _closeSelectMenu()) return;
      const select = document.activeElement;
      if (!select?.matches?.('select.form-control')) return;
      if (evt.key !== 'Enter' && evt.key !== ' ') return;

      evt.preventDefault();
      _openSelectMenu(select);
    });
  }

  function _openSelectMenu(select) {
    _closeSelectMenu();
    if (!select.options.length) return;
    select.blur();

    _selectBackdrop = document.createElement('div');
    _selectBackdrop.className = 'select-menu-backdrop';
    _selectBackdrop.addEventListener('pointerdown', _closeSelectMenu);

    _selectMenu = document.createElement('div');
    _selectMenu.className = 'select-menu';

    Array.from(select.options).forEach((option, index) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'select-menu-option';
      item.textContent = option.textContent;
      item.disabled = option.disabled;
      item.classList.toggle('active', index === select.selectedIndex);
      item.addEventListener('pointerdown', evt => {
        evt.preventDefault();
        evt.stopPropagation();
        if (option.disabled) return;
        select.selectedIndex = index;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        _closeSelectMenu();
        select.blur();
      });
      _selectMenu.appendChild(item);
    });

    document.body.appendChild(_selectBackdrop);
    document.body.appendChild(_selectMenu);
    _positionSelectMenu(select);

    const active = _selectMenu.querySelector('.select-menu-option.active');
    if (active) active.scrollIntoView({ block: 'nearest' });
  }

  function _blockNativeSelectMenu(evt) {
    const select = evt.target.closest('select.form-control');
    if (!select || select.disabled || select.multiple || select.size > 1) return;
    evt.preventDefault();
    evt.stopPropagation();
  }

  function _positionSelectMenu(select) {
    const rect = select.getBoundingClientRect();
    const margin = 8;
    const gap = 4;
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
    const width = Math.min(Math.max(rect.width, 120), viewportWidth - margin * 2);
    const optionHeight = 42;
    const desiredHeight = Math.min(select.options.length * optionHeight, 260, viewportHeight - margin * 2);
    const spaceBelow = viewportHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    let maxHeight;
    let top;

    if (spaceBelow < 140 && spaceAbove > spaceBelow) {
      maxHeight = Math.max(80, Math.min(desiredHeight, spaceAbove - gap));
      top = Math.max(margin, rect.top - gap - maxHeight);
    } else {
      maxHeight = Math.max(80, Math.min(desiredHeight, spaceBelow - gap));
      top = Math.min(rect.bottom + gap, viewportHeight - margin - maxHeight);
    }

    const left = Math.min(Math.max(rect.left, margin), viewportWidth - margin - width);
    _selectMenu.style.left = left + 'px';
    _selectMenu.style.top = top + 'px';
    _selectMenu.style.width = width + 'px';
    _selectMenu.style.maxHeight = maxHeight + 'px';
  }

  function _closeSelectMenu() {
    const hadMenu = Boolean(_selectMenu || _selectBackdrop);
    if (_selectMenu) _selectMenu.remove();
    if (_selectBackdrop) _selectBackdrop.remove();
    _selectMenu = null;
    _selectBackdrop = null;
    return hadMenu;
  }

  function init() {
    Auth.init();
    _initBottomNav();
    _initSelectMenus();

    document.addEventListener('backbutton', evt => {
      evt.preventDefault();
      goBack();
    }, false);
  }

  return {
    start,
    navTo,
    goBack,
    loadDashboard,
    toast,
    openSheet,
    closeSheet,
    openMenu,
    closeMenu,
    init,
    updateSchool,
    getSchool: () => _school,
    getCurrentPage: () => _currentPage,
  };

})();

window.addEventListener('load', App.init);

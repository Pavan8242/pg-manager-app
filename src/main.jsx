import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DB } from './db.js';
import '../css/app.css';

const RUPEE = '\u20B9';
const PAGES = ['dashboard','classes','students','staff','fees','expenses','attendance','exams','reports','settings'];
const PAGE_TITLES = {
  dashboard:'Dashboard', classes:'Classes', students:'Students', staff:'Staff',
  fees:'Fees', expenses:'Expenses', attendance:'Attendance',
  exams:'Exams & Marks', reports:'Reports', settings:'Settings',
};
const FEE_TYPES = ['Monthly Fee','Term Fee','Annual Fee','Transport Fee','Exam Fee','Library Fee','Uniform Fee','Miscellaneous'];
const EXPENSE_CATEGORIES = ['Salary','Rent','Utilities','Transport','Stationery','Maintenance','Exam','Library','Uniform','Donation','Other Income','Miscellaneous'];
const PAYMENT_MODES = ['Cash','UPI','Bank Transfer','Cheque','Card'];

function money(v) { return RUPEE + Number(v||0).toLocaleString('en-IN'); }
function readImage(file) {
  return new Promise(r => {
    if (!file) return r('');
    const reader = new FileReader();
    reader.onload = e => r(e.target.result);
    reader.readAsDataURL(file);
  });
}
function optionList(items, placeholder='-- Select --') {
  return [{ value:'', label:placeholder }, ...items.map(i => ({ value:i.id, label:i.displayName||i.name }))];
}

/* ── SVG ICONS ── */
function Icon({ d, d2, size=20, stroke='currentColor', fill='none', sw=1.8 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill}
      stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <path d={d}/>{d2 && <path d={d2}/>}
    </svg>
  );
}
function CircleIcon({ cx=12, cy=12, r=4, stroke='currentColor', size=20, sw=1.8 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <circle cx={cx} cy={cy} r={r}/>
    </svg>
  );
}
// Combined icon with path + circle
function UserIcon({ size=20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  );
}
function UsersIcon({ size=20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
    </svg>
  );
}
function SettingsIcon({ size=20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/>
    </svg>
  );
}
function CheckIcon({ size=20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 11l3 3L22 4"/>
      <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
    </svg>
  );
}
function PrintIcon({ size=18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9V2h12v7"/>
      <path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/>
      <path d="M6 14h12v8H6z"/>
    </svg>
  );
}
function SearchSvg() {
  return (
    <svg className="search-icon" viewBox="0 0 24 24">
      <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
    </svg>
  );
}
function BackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 18l-6-6 6-6"/>
    </svg>
  );
}
function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="#fff" strokeWidth="2" strokeLinecap="round">
      <path d="M3 12h18M3 6h18M3 18h18"/>
    </svg>
  );
}
function CloseIcon({ color='#5A6074' }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth="2.5" strokeLinecap="round">
      <path d="M18 6L6 18M6 6l12 12"/>
    </svg>
  );
}
function LogoutIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
    </svg>
  );
}
function CameraIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none"
      stroke="#9AA0B4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/>
      <circle cx="12" cy="13" r="4"/>
    </svg>
  );
}

/* ── PREREQ BANNER ── */
function PrereqBanner({ message, action, onAction }) {
  return (
    <div className="prereq-banner">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#E65100" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}>
        <circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>
      </svg>
      <div style={{flex:1}}>
        <div className="prereq-text">{message}</div>
        {action && onAction && (
          <button className="prereq-action" onClick={onAction}>{action} →</button>
        )}
      </div>
    </div>
  );
}

/* ── CONFIRM DIALOG ── */
function ConfirmDialog({ title, message, onConfirm, onCancel }) {
  return (
    <div className="confirm-overlay">
      <div className="confirm-box">
        {title && <div className="confirm-title">{title}</div>}
        <div className="confirm-message">{message}</div>
        <div className="confirm-actions">
          <button className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button>
          <button className="btn btn-danger btn-sm" onClick={onConfirm}>Delete</button>
        </div>
      </div>
    </div>
  );
}

/* ── MAIN APP ── */
function App() {
  const [school, setSchool]   = useState(null);
  const [authView, setAuthView] = useState('start');
  const [page, setPage]       = useState('dashboard');
  const [drawer, setDrawer]   = useState(false);
  const [sheet, setSheet]     = useState(null);
  const [toast, setToast]     = useState('');
  const [tick, setTick]       = useState(0);
  const [confirm, setConfirm] = useState(null);

  const refresh = () => setTick(v => v + 1);
  const notify  = msg => { setToast(msg); window.setTimeout(() => setToast(''), 2600); };
  const askConfirm = (title, message, onConfirm) => setConfirm({ title, message, onConfirm });

  useEffect(() => {
    const id = localStorage.getItem('lastSchoolId');
    const s  = id ? DB.getSchools().find(x => x.id === id) : null;
    if (s) loginSuccess(s);
  }, []);

  useEffect(() => {
    const onBack = e => {
      e.preventDefault();
      if (confirm) { setConfirm(null); return; }
      if (sheet)   { setSheet(null);   return; }
      if (drawer)  { setDrawer(false); return; }
      if (school && page !== 'dashboard') { setPage('dashboard'); return; }
      notify('Press back again to exit');
    };
    document.addEventListener('backbutton', onBack, false);
    return () => document.removeEventListener('backbutton', onBack, false);
  }, [confirm, drawer, page, school, sheet]);

  function loginSuccess(s) {
    DB.setSchool(s.id);
    localStorage.setItem('lastSchoolId', s.id);
    setSchool(s); setPage('dashboard'); refresh();
  }
  function updateSchool(data) {
    DB.updateSchool(school.id, data);
    setSchool({ ...school, ...data }); refresh();
  }
  function logout(force=false) {
    if (!force && !window.confirm('Logout?')) return;
    DB.setSchool(null); setSchool(null); setAuthView('start'); setSheet(null);
  }

  if (!school) {
    return <AuthScreen view={authView} setView={setAuthView} onLogin={loginSuccess} toast={notify} />;
  }

  const pageProps = { tick, refresh, toast: notify, openSheet: setSheet, askConfirm };

  return (
    <div id="appScreen" className="screen active">
      <Topbar school={school} page={page}
        goBack={() => setPage('dashboard')}
        openMenu={() => setDrawer(true)} />
      <main className="page-content">
        {page==='dashboard'  && <Dashboard setPage={setPage} tick={tick} school={school} />}
        {page==='classes'    && <ClassesPage   {...pageProps} />}
        {page==='students'   && <StudentsPage  {...pageProps} />}
        {page==='staff'      && <StaffPage     {...pageProps} />}
        {page==='fees'       && <FeesPage      {...pageProps} />}
        {page==='expenses'   && <ExpensesPage  {...pageProps} />}
        {page==='attendance' && <AttendancePage tick={tick} refresh={refresh} toast={notify} />}
        {page==='exams'      && <ExamsPage     {...pageProps} />}
        {page==='reports'    && <ReportsPage   tick={tick} toast={notify} school={school} />}
        {page==='settings'   && <SettingsPage  school={school} updateSchool={updateSchool} toast={notify} logout={logout} />}
      </main>
      {drawer && (
        <SideDrawer page={page} setPage={p => { setPage(p); setDrawer(false); }}
          close={() => setDrawer(false)} logout={logout} school={school} />
      )}
      <SheetHost sheet={sheet} close={() => setSheet(null)} refresh={refresh} toast={notify} openSheet={setSheet} askConfirm={askConfirm} />
      {confirm && (
        <ConfirmDialog title={confirm.title} message={confirm.message}
          onConfirm={() => { confirm.onConfirm(); setConfirm(null); }}
          onCancel={() => setConfirm(null)} />
      )}
      <Toast message={toast} />
      <div id="printArea"></div>
    </div>
  );
}

/* ── AUTH SCREEN ── */
function AuthScreen({ view, setView, onLogin, toast }) {
  const [setup, setSetup] = useState({ name:'', username:'', password:'', question:'', answer:'', logo:'' });
  const [login, setLogin] = useState({ username:'', password:'' });
  const [forgot, setForgot] = useState({ answer:'', password:'', confirm:'' });
  const schools   = DB.getSchools();
  const lastSchool = schools.find(s => s.id === localStorage.getItem('lastSchoolId')) || schools[0];

  async function onLogo(e) {
    const logo = await readImage(e.target.files[0]);
    setSetup(d => ({ ...d, logo }));
  }
  function createSchool() {
    const username = setup.username.trim().toLowerCase();
    const answer   = setup.answer.trim().toLowerCase();
    if (setup.name.trim().length < 3)              return toast('Enter a valid school name');
    if (!/^[a-z0-9._-]{3,20}$/i.test(username))   return toast('Username: 3–20 letters or numbers');
    if (setup.password.length < 4)                 return toast('Password must be at least 4 characters');
    if (!setup.question)                           return toast('Choose a security question');
    if (answer.length < 2)                         return toast('Enter a proper security answer');
    if (schools.some(s => s.username.toLowerCase()===username)) return toast('Username already exists');
    const s = DB.addSchool({ name:setup.name.trim(), username, password:setup.password, securityQuestion:setup.question, securityAnswer:answer, logo:setup.logo||'' });
    onLogin(s);
  }
  function doLogin() {
    const username = login.username.trim().toLowerCase();
    const s = DB.getSchools().find(x => x.username.toLowerCase()===username && x.password===login.password);
    if (!s) return toast('Wrong username or password');
    onLogin(s);
  }
  function resetPassword() {
    if (!lastSchool) return toast('No school found');
    if (forgot.answer.trim().toLowerCase() !== (lastSchool.securityAnswer||'').toLowerCase().trim()) return toast('Wrong answer');
    if (forgot.password.length < 4)       return toast('Password must be at least 4 characters');
    if (forgot.password !== forgot.confirm) return toast('Passwords do not match');
    DB.updateSchool(lastSchool.id, { password: forgot.password });
    toast('Password reset — please login'); setView('login');
  }

  const QUESTIONS = ["What is your mother's maiden name?","What was your first school's name?","What is your favourite subject?","What is your pet's name?","What city were you born in?"];

  return (
    <div id="loginScreen" className="screen active">
      <div className="login-logo">🏫</div>
      <div className="login-title">School Manager</div>
      <div className="login-sub">Fully offline • Secure • Fast</div>

      {view==='start' && (
        <div className="login-card">
          <div className="login-card-title">Welcome</div>
          <div className="login-card-sub">Sign in or set up your school</div>
          <button className="btn btn-primary" onClick={() => schools.length ? setView('login') : setView('setup')}>Login</button>
          <button className="btn btn-outline mt-12" onClick={() => setView('setup')}>Create New School</button>
        </div>
      )}

      {view==='setup' && (
        <div className="login-card">
          <ImageUpload image={setup.logo} label="School Logo" onChange={onLogo} />
          <div className="login-card-title">Create School</div>
          <div className="login-card-sub">One-time setup for your school</div>
          <Input label="School Name *" value={setup.name} onChange={v => setSetup({...setup,name:v})} placeholder="e.g. St. Mary's High School" />
          <Input label="Admin Username *" value={setup.username} onChange={v => setSetup({...setup,username:v})} placeholder="e.g. admin" />
          <Input label="Password *" type="password" value={setup.password} onChange={v => setSetup({...setup,password:v})} placeholder="Min 4 characters" />
          <Field label="Security Question *">
            <Select value={setup.question} onChange={v => setSetup({...setup,question:v})}
              options={[{value:'',label:'-- Choose a question --'},...QUESTIONS.map(q=>({value:q,label:q}))]} />
          </Field>
          <Input label="Security Answer *" value={setup.answer} onChange={v => setSetup({...setup,answer:v})} placeholder="Your answer" />
          <button className="btn btn-primary" onClick={createSchool}>Create School &amp; Login</button>
          <button className="btn btn-ghost mt-12" onClick={() => setView('start')}>Back</button>
        </div>
      )}

      {view==='login' && (
        <div className="login-card">
          <div className="login-card-title">{lastSchool?.name || 'School Manager'}</div>
          <div className="login-card-sub">Enter your credentials to continue</div>
          <Input label="Username" value={login.username} onChange={v => setLogin({...login,username:v})} placeholder="Username" />
          <Input label="Password" type="password" value={login.password} onChange={v => setLogin({...login,password:v})} placeholder="Password" />
          <button className="btn btn-primary" onClick={doLogin}>Login</button>
          <div className="text-center mt-12">
            <button className="btn btn-ghost btn-sm" onClick={() => setView('forgot')}>Forgot Password?</button>
          </div>
        </div>
      )}

      {view==='forgot' && (
        <div className="login-card">
          <div className="login-card-title">Reset Password</div>
          <div className="login-card-sub">Answer your security question</div>
          <div className="card card-flat mb-8">
            <div className="text-xs text-muted mb-8">SECURITY QUESTION</div>
            <div className="font-bold text-sm">{lastSchool?.securityQuestion || 'No question set'}</div>
          </div>
          <Input label="Your Answer" value={forgot.answer} onChange={v => setForgot({...forgot,answer:v})} />
          <Input label="New Password" type="password" value={forgot.password} onChange={v => setForgot({...forgot,password:v})} />
          <Input label="Confirm Password" type="password" value={forgot.confirm} onChange={v => setForgot({...forgot,confirm:v})} />
          <button className="btn btn-primary" onClick={resetPassword}>Reset Password</button>
          <button className="btn btn-ghost mt-12" onClick={() => setView('login')}>Back to Login</button>
        </div>
      )}
    </div>
  );
}

/* ── TOPBAR ── */
function Topbar({ school, page, goBack, openMenu }) {
  return (
    <div className="topbar">
      {page !== 'dashboard'
        ? <button className="topbar-icon-btn" onClick={goBack} aria-label="Back"><BackIcon /></button>
        : <div className="topbar-logo-wrap">
            {school.logo
              ? <img src={school.logo} alt="logo" />
              : <span style={{fontSize:18}}>🏫</span>}
          </div>
      }
      <div className="topbar-title-wrap">
        <div className="topbar-title">{school.name}</div>
        <div className="topbar-subtitle">{PAGE_TITLES[page]}</div>
      </div>
      <button className="topbar-icon-btn" onClick={openMenu} aria-label="Menu"><MenuIcon /></button>
    </div>
  );
}

/* ── SIDE DRAWER ── */
const DRAWER_ITEMS = [
  { id:'dashboard',  label:'Home',         icon:'home'       },
  { id:'classes',    label:'Classes',      icon:'classes'    },
  { id:'students',   label:'Students',     icon:'students'   },
  { id:'staff',      label:'Staff',        icon:'staff'      },
  { id:'fees',       label:'Fees',         icon:'fees'       },
  { id:'expenses',   label:'Expenses',     icon:'expenses'   },
  { id:'attendance', label:'Attendance',   icon:'attendance' },
  { id:'exams',      label:'Exams & Marks',icon:'exams'      },
  { id:'reports',    label:'Reports',      icon:'reports'    },
  { id:'settings',   label:'Settings',     icon:'settings'   },
];
function DrawerIcon({ name }) {
  const d = {
    home:       'M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z',
    classes:    'M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2zM22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z',
    fees:       'M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6',
    expenses:   'M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6',
    attendance: 'M9 11l3 3L22 4',
    exams:      'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01',
    reports:    'M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414A1 1 0 0121 9.414V19a2 2 0 01-2 2z',
  };
  if (name==='students') return <UsersIcon size={20} />;
  if (name==='staff')    return <UserIcon  size={20} />;
  if (name==='settings') return <SettingsIcon size={20} />;
  if (name==='attendance') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 11l3 3L22 4"/>
        <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
      </svg>
    );
  }
  return <Icon d={d[name] || d.home} size={20} />;
}

function SideDrawer({ page, setPage, close, logout, school }) {
  return (
    <>
      <div className="drawer-backdrop active" onClick={close} />
      <div className="side-drawer open">
        <div className="drawer-header">
          <div className="drawer-school-logo">
            {school.logo ? <img src={school.logo} alt="logo" /> : '🏫'}
          </div>
          <div style={{flex:1,minWidth:0}}>
            <div className="drawer-school-name">{school.name}</div>
            <div className="drawer-school-user">@{school.username}</div>
          </div>
          <button className="drawer-close-btn" onClick={close}><CloseIcon color="#fff" /></button>
        </div>
        <div className="drawer-nav">
          {DRAWER_ITEMS.map(item => (
            <button key={item.id}
              className={`drawer-nav-item ${page===item.id ? 'active':''}`}
              onClick={() => setPage(item.id)}>
              <DrawerIcon name={item.icon} />
              {item.label}
            </button>
          ))}
          <div className="drawer-divider" />
          <button className="drawer-nav-item drawer-logout" onClick={() => logout(false)}>
            <LogoutIcon />Logout
          </button>
        </div>
      </div>
    </>
  );
}

/* ── DASHBOARD ── */
const QA_ITEMS = [
  { id:'classes',    label:'Classes',    icon:'classes',    color:''       },
  { id:'students',   label:'Students',   icon:'students',   color:'green'  },
  { id:'staff',      label:'Staff',      icon:'staff',      color:''       },
  { id:'fees',       label:'Fees',       icon:'fees',       color:'green'  },
  { id:'expenses',   label:'Expenses',   icon:'expenses',   color:'orange' },
  { id:'attendance', label:'Attendance', icon:'attendance', color:''       },
  { id:'exams',      label:'Exams',      icon:'exams',      color:'purple' },
  { id:'reports',    label:'Reports',    icon:'reports',    color:'orange' },
  { id:'settings',   label:'Settings',   icon:'settings',   color:''       },
];

function Dashboard({ setPage, tick, school }) {
  const stats = useMemo(() => {
    const students = DB.getStudents();
    const staff    = DB.getStaff();
    const fees     = DB.getFees();
    const expenses = DB.getExpenses().filter(i => i.type==='expense' && i.date.startsWith(DB.thisMonth()));
    const collected = fees.reduce((s,f) => s+Number(f.paidAmount||0), 0);
    const total     = fees.reduce((s,f) => s+Number(f.totalAmount||0), 0);
    const todayAtt  = DB.getAttendance().filter(a => a.date===DB.today());
    let present=0, totalAtt=0;
    todayAtt.forEach(a => a.records.forEach(r => { totalAtt++; if(r.status==='P') present++; }));
    return {
      students: students.length, staff: staff.length,
      collected, pending: Math.max(0, total-collected),
      expenses: expenses.reduce((s,i) => s+Number(i.amount||0), 0),
      attendance: totalAtt ? Math.round(present/totalAtt*100)+'%' : '—',
    };
  }, [tick]);

  return (
    <>
      <div className="welcome-card">
        {school.logo && <div className="welcome-logo"><img src={school.logo} alt="logo"/></div>}
        <div className="welcome-name">{school.name}</div>
        <div className="welcome-date">{new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</div>
      </div>
      <div className="stat-grid">
        <StatCard label="Students"   value={stats.students}           />
        <StatCard label="Attendance" value={stats.attendance}         />
        <StatCard label="Collected"  value={money(stats.collected)}   cls="green"  />
        <StatCard label="Pending"    value={money(stats.pending)}     cls="orange" />
        <StatCard label="Staff"      value={stats.staff}              />
        <StatCard label="Expenses"   value={money(stats.expenses)}    cls="red"    />
      </div>
      <div className="section-header"><div className="section-title">Modules</div></div>
      <div className="qa-grid">
        {QA_ITEMS.map(({ id, label, icon, color }) => (
          <button key={id} className="qa-btn" onClick={() => setPage(id)}>
            <div className={`qa-icon-wrap ${color}`}><DrawerIcon name={icon} /></div>
            <span className="qa-label">{label}</span>
          </button>
        ))}
      </div>
    </>
  );
}

/* ── CLASSES PAGE ── */
function ClassesPage({ tick, refresh, toast, openSheet, askConfirm }) {
  const classes = useMemo(() => DB.getClasses(), [tick]);
  function remove(id) {
    const cls = DB.getClassById(id);
    askConfirm('Delete Class', `Delete "${cls.displayName}"? All students, fees and exams in this class will also be removed.`, () => {
      DB.deleteClass(id); toast('Class deleted'); refresh();
    });
  }
  return (
    <>
      <Section title="Classes">
        <button className="btn btn-primary btn-sm" onClick={() => openSheet({type:'class'})}>+ Add Class</button>
      </Section>
      {!classes.length
        ? <Empty title="No classes yet" sub="Tap + Add Class to get started" icon="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2zM22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" />
        : classes.map(cls => (
          <ListItem key={cls.id}
            avatar={cls.name.charAt(0).toUpperCase()}
            title={cls.displayName}
            sub={`${DB.getStudentsByClass(cls.id).length} student(s)`}
            actions={<>
              <button className="btn btn-outline btn-xs" onClick={() => openSheet({type:'class',item:cls})}>Edit</button>
              <button className="btn btn-danger  btn-xs" onClick={() => remove(cls.id)}>Delete</button>
            </>}
          />
        ))
      }
    </>
  );
}

/* ── STUDENTS PAGE ── */
function StudentsPage({ tick, refresh, toast, openSheet, askConfirm, setPage }) {
  const [search, setSearch]           = useState('');
  const [classFilter, setClassFilter] = useState('');
  const classes  = useMemo(() => DB.getClasses(), [tick]);
  const students = useMemo(() => DB.getStudents().filter(s =>
    (!classFilter || s.classId===classFilter) &&
    (!search || s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.rollNo||'').includes(search) || (s.pen||'').includes(search))
  ), [tick, search, classFilter]);

  function remove(id) {
    const s = DB.getStudentById(id);
    askConfirm('Delete Student', `Delete ${s.name}? All their fees and marks will also be removed.`, () => {
      DB.deleteStudent(id); toast('Student deleted'); refresh();
    });
  }

  if (!classes.length) {
    return (
      <>
        <Section title="Students" />
        <PrereqBanner
          message="You need to create a class before adding students."
          action="Go to Classes"
          onAction={() => openSheet({type:'class'})}
        />
      </>
    );
  }

  return (
    <>
      <Section title={`Students (${students.length})`}>
        <button className="btn btn-primary btn-sm" onClick={() => openSheet({type:'student'})}>+ Add</button>
      </Section>
      <Search value={search} onChange={setSearch} placeholder="Search name, roll or PEN..." />
      <div className="chip-row">
        <button className={`chip ${!classFilter?'active':''}`} onClick={() => setClassFilter('')}>All</button>
        {classes.map(cls => (
          <button key={cls.id} className={`chip ${classFilter===cls.id?'active':''}`} onClick={() => setClassFilter(cls.id)}>{cls.displayName}</button>
        ))}
      </div>
      {!students.length
        ? <Empty title="No students found" sub="Tap + Add to begin" icon="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
        : students.map(s => {
          const cls = classes.find(c => c.id===s.classId);
          return (
            <ListItem key={s.id}
              avatar={s.photo ? <img src={s.photo}/> : s.name.charAt(0).toUpperCase()}
              title={s.name}
              sub={`${cls?.displayName||'—'}${s.rollNo?' · Roll '+s.rollNo:''}`}
              extra={`📱 ${s.mobile}`}
              actions={<>
                <button className="btn btn-outline btn-xs" onClick={() => openSheet({type:'studentProfile',item:s})}>View</button>
                <button className="btn btn-ghost   btn-xs" onClick={() => openSheet({type:'student',item:s})}>Edit</button>
                <button className="btn btn-danger  btn-xs" onClick={() => remove(s.id)}>✕</button>
              </>}
            />
          );
        })
      }
    </>
  );
}

/* ── STAFF PAGE ── */
function StaffPage({ tick, refresh, toast, openSheet, askConfirm }) {
  const [search, setSearch] = useState('');
  const staff = useMemo(() => DB.getStaff().filter(s =>
    !search || s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.designation||'').toLowerCase().includes(search.toLowerCase())
  ), [tick, search]);
  const payroll = useMemo(() => DB.getStaff().reduce((s,i) => s+Number(i.salary||0), 0), [tick]);

  function remove(id) {
    const s = DB.getStaffById(id);
    askConfirm('Delete Staff', `Delete ${s.name}?`, () => {
      DB.deleteStaff(id); toast('Staff deleted'); refresh();
    });
  }
  return (
    <>
      <Section title="Staff">
        <button className="btn btn-primary btn-sm" onClick={() => openSheet({type:'staff'})}>+ Add Staff</button>
      </Section>
      <div className="stat-grid">
        <StatCard label="Total Staff" value={DB.getStaff().length} />
        <StatCard label="Teachers"    value={DB.getStaff().filter(s=>s.staffType==='Teaching').length} cls="green" />
        <StatCard label="Payroll/mo"  value={money(payroll)} cls="orange" />
      </div>
      <Search value={search} onChange={setSearch} placeholder="Search staff..." />
      {!staff.length
        ? <Empty title="No staff added" sub="Add teachers and school staff" icon="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
        : staff.map(s => (
          <ListItem key={s.id}
            avatar={s.name.charAt(0).toUpperCase()}
            title={s.name}
            sub={`${s.designation||'Staff'} · ${s.staffType}`}
            extra={s.mobile || ''}
            actions={<>
              <button className="btn btn-outline btn-xs" onClick={() => openSheet({type:'staffProfile',item:s})}>View</button>
              <button className="btn btn-ghost   btn-xs" onClick={() => openSheet({type:'staff',item:s})}>Edit</button>
              <button className="btn btn-danger  btn-xs" onClick={() => remove(s.id)}>Delete</button>
            </>}
          />
        ))
      }
    </>
  );
}

/* ── FEES PAGE ── */
function FeesPage({ tick, refresh, toast, openSheet, askConfirm }) {
  const [search, setSearch] = useState('');
  const allFees = useMemo(() => DB.getFees(), [tick]);
  const fees    = useMemo(() => allFees.filter(fee => {
    const s = DB.getStudentById(fee.studentId);
    return !search || s?.name.toLowerCase().includes(search.toLowerCase());
  }), [allFees, search]);
  const paid  = allFees.reduce((s,f) => s+Number(f.paidAmount||0), 0);
  const total = allFees.reduce((s,f) => s+Number(f.totalAmount||0), 0);

  const hasClasses  = DB.getClasses().length > 0;
  const hasStudents = DB.getStudents().length > 0;

  function remove(id) {
    askConfirm('Delete Fee Record', 'Delete this fee record?', () => {
      DB.deleteFee(id); toast('Deleted'); refresh();
    });
  }

  function openCollect() {
    if (!hasClasses)  return toast('Add a class first, then add students');
    if (!hasStudents) return toast('Add students before collecting fees');
    openSheet({type:'feeCollect'});
  }
  function openStructure() {
    if (!hasClasses) return toast('Add a class first before setting up fee structure');
    openSheet({type:'feeStructure'});
  }
  return (
    <>
      <Section title="Fees">
        <div className="flex gap-8">
          <button className="btn btn-outline btn-sm" onClick={openStructure}>Structure</button>
          <button className="btn btn-primary btn-sm" onClick={openCollect}>+ Collect</button>
        </div>
      </Section>
      {!hasClasses && <PrereqBanner message="Add classes and students before managing fees." action="Add Class" onAction={() => openSheet({type:'class'})} />}
      {hasClasses && !hasStudents && <PrereqBanner message="Add students to a class before collecting fees." action="Add Student" onAction={() => openSheet({type:'student'})} />}
      <div className="stat-grid">
        <StatCard label="Collected" value={money(paid)}                   cls="green"  />
        <StatCard label="Pending"   value={money(Math.max(0,total-paid))} cls="orange" />
      </div>
      <Search value={search} onChange={setSearch} placeholder="Search student..." />
      {!fees.length
        ? <Empty title="No fee records" sub="Tap + Collect Fee to add" icon="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
        : fees.map(fee => {
          const student = DB.getStudentById(fee.studentId);
          const pending = Math.max(0, Number(fee.totalAmount)-Number(fee.paidAmount));
          const pct = fee.totalAmount>0 ? Math.min(100,Math.round(fee.paidAmount/fee.totalAmount*100)) : 0;
          return (
            <div key={fee.id} className="card fade-in">
              <div className="flex-between mb-8">
                <div>
                  <div className="font-bold">{student?.name||'Deleted Student'}</div>
                  <div className="text-sm text-muted">{fee.label||fee.feeType} · {DB.fmtDate(fee.date)}</div>
                </div>
                <span className={`badge ${pending?'badge-orange':'badge-green'}`}>
                  {pending ? money(pending)+' due' : 'Paid ✓'}
                </span>
              </div>
              <div className="text-sm text-muted mb-8">
                Paid: <b style={{color:'var(--success)'}}>{money(fee.paidAmount)}</b> / Total: <b>{money(fee.totalAmount)}</b>
                {fee.receiptNo && <span className="text-muted"> · #{fee.receiptNo}</span>}
              </div>
              <div className="progress-track mb-8">
                <div className={`progress-fill ${pending?'':'green'}`} style={{width:`${pct}%`}} />
              </div>
              <div className="text-right">
                <button className="btn btn-danger btn-xs" onClick={() => remove(fee.id)}>Delete</button>
              </div>
            </div>
          );
        })
      }
    </>
  );
}

/* ── EXPENSES PAGE ── */
function ExpensesPage({ tick, refresh, toast, openSheet, askConfirm }) {
  const [month,    setMonth]    = useState(DB.thisMonth());
  const [category, setCategory] = useState('');
  const rows = useMemo(() =>
    DB.getExpenses()
      .filter(i => (!month||i.date.startsWith(month)) && (!category||i.category===category))
      .sort((a,b) => b.date.localeCompare(a.date))
  , [tick, month, category]);
  const entries = rows.filter(i => i.type!=='budget');
  const income  = entries.filter(i=>i.type==='income').reduce((s,i)=>s+Number(i.amount||0),0);
  const expense = entries.filter(i=>i.type==='expense').reduce((s,i)=>s+Number(i.amount||0),0);

  function remove(id) {
    askConfirm('Delete Entry', 'Delete this entry?', () => {
      DB.deleteExpense(id); toast('Entry deleted'); refresh();
    });
  }
  return (
    <>
      <Section title="Expenses">
        <div className="flex gap-8">
          <button className="btn btn-outline btn-sm" onClick={() => openSheet({type:'expense',entryType:'income'})}>+ Income</button>
          <button className="btn btn-primary btn-sm" onClick={() => openSheet({type:'expense',entryType:'expense'})}>+ Expense</button>
        </div>
      </Section>
      <div className="stat-grid">
        <StatCard label="Income"  value={money(income)}          cls="green"  />
        <StatCard label="Expense" value={money(expense)}         cls="red"    />
        <StatCard label="Balance" value={money(income-expense)}  cls={income-expense<0?'red':''}  />
      </div>
      <div className="card">
        <Input label="Month" type="month" value={month} onChange={setMonth} />
        <Field label="Category">
          <Select value={category} onChange={setCategory}
            options={[{value:'',label:'All Categories'},...EXPENSE_CATEGORIES.map(v=>({value:v,label:v}))]} />
        </Field>
      </div>
      <Section title="Budgets">
        <button className="btn btn-outline btn-sm" onClick={() => openSheet({type:'expense',entryType:'budget'})}>Set Budget</button>
      </Section>
      <BudgetList entries={entries} />
      {!entries.length
        ? <Empty title="No entries this month" sub="Add expenses and income" icon="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
        : entries.map(item => (
          <div key={item.id} className="card fade-in">
            <div className="flex-between mb-8">
              <div>
                <div className="font-bold">{item.title}</div>
                <div className="text-sm text-muted">{item.category} · {DB.fmtDate(item.date)} · {item.paymentMode}</div>
              </div>
              <span className={`badge ${item.type==='income'?'badge-green':'badge-red'}`}>
                {item.type==='income'?'+':'-'}{money(item.amount)}
              </span>
            </div>
            {item.vendor && <div className="text-sm text-muted mb-8">Party: {item.vendor}</div>}
            <div className="flex-between">
              <span className="text-xs text-muted">{item.receiptNo?'Receipt: '+item.receiptNo:''}</span>
              <div className="flex gap-8">
                <button className="btn btn-ghost  btn-xs" onClick={() => openSheet({type:'expense',item})}>Edit</button>
                <button className="btn btn-danger btn-xs" onClick={() => remove(item.id)}>Delete</button>
              </div>
            </div>
          </div>
        ))
      }
    </>
  );
}

/* ── ATTENDANCE PAGE ── */
function AttendancePage({ tick, refresh, toast }) {
  const classes  = useMemo(() => DB.getClasses(), [tick]);
  const staffList = useMemo(() => DB.getStaff(), [tick]);
  const [tab,        setTab]        = useState('students');
  const [classId,    setClassId]    = useState('');
  const [date,       setDate]       = useState(DB.today());
  const [staffDate,  setStaffDate]  = useState(DB.today());
  const [stuStatus,  setStuStatus]  = useState({});
  const [staffStatus,setStaffStatus]= useState({});

  const students   = useMemo(() => classId ? DB.getStudentsByClass(classId) : [], [classId, tick]);
  const existing   = useMemo(() => (classId&&date) ? DB.getAttByClassDate(classId,date) : null, [classId, date, tick]);
  const exStaff    = useMemo(() => staffDate ? DB.getStaffAttByDate(staffDate) : null, [staffDate, tick]);

  useEffect(() => {
    const next = {};
    students.forEach(s => { next[s.id] = existing?.records.find(r=>r.studentId===s.id)?.status || 'P'; });
    setStuStatus(next);
  }, [classId, date, tick]);

  useEffect(() => {
    const next = {};
    staffList.forEach(s => { next[s.id] = exStaff?.records.find(r=>r.staffId===s.id)?.status || 'P'; });
    setStaffStatus(next);
  }, [staffDate, tick]);

  function save() {
    if (!classId||!date) return toast('Select class and date');
    DB.saveAttendance(classId, date, students.map(s=>({studentId:s.id,status:stuStatus[s.id]||'A'})));
    toast('Attendance saved ✓'); refresh();
  }
  function saveStaff() {
    if (!staffDate) return toast('Select a date');
    DB.saveStaffAttendance(staffDate, staffList.map(s=>({staffId:s.id,status:staffStatus[s.id]||'A'})));
    toast('Staff attendance saved ✓'); refresh();
  }

  return (
    <>
      <Section title="Attendance" />
      <div className="tab-row">
        <button className={`tab-btn ${tab==='students'?'active':''}`} onClick={() => setTab('students')}>Students</button>
        <button className={`tab-btn ${tab==='staff'?'active':''}`}    onClick={() => setTab('staff')}>Staff</button>
      </div>
      {tab==='students' ? (
        <>
          {!classes.length
            ? <PrereqBanner message="Add classes and students before marking attendance." />
            : <>
              <div className="card">
                <Input label="Date" type="date" value={date} onChange={setDate} />
                <Field label="Class">
                  <Select value={classId} onChange={setClassId} options={optionList(classes,'-- Select Class --')} />
                </Field>
                {classId && DB.getStudentsByClass(classId).length===0 &&
                  <div className="text-sm text-muted" style={{padding:'6px 0'}}>No students in this class yet.</div>}
                {students.length>0 && (
                  <button className="btn btn-outline btn-sm"
                    onClick={() => setStuStatus(Object.fromEntries(students.map(s=>[s.id,'P'])))}>
                    Mark All Present
                  </button>
                )}
              </div>
              {students.map(s => (
                <AttRow key={s.id}
                  avatar={s.photo?<img src={s.photo}/>:s.name.charAt(0)}
                  name={s.name} sub={`Roll: ${s.rollNo||'—'}`}
                  status={stuStatus[s.id]}
                  setStatus={st => setStuStatus({...stuStatus,[s.id]:st})} />
              ))}
              {classId && students.length>0 && <button className="btn btn-primary" onClick={save}>Save Attendance</button>}
            </>
          }
        </>
      ) : (
        <>
          {!staffList.length
            ? <PrereqBanner message="Add staff members before marking staff attendance." />
            : <>
              <div className="card">
                <Input label="Date" type="date" value={staffDate} onChange={setStaffDate} />
                <button className="btn btn-outline btn-sm"
                  onClick={() => setStaffStatus(Object.fromEntries(staffList.map(s=>[s.id,'P'])))}>
                  Mark All Present
                </button>
              </div>
              {staffList.map(s => (
                <AttRow key={s.id}
                  avatar={s.name.charAt(0).toUpperCase()}
                  name={s.name} sub={s.designation||s.staffType}
                  status={staffStatus[s.id]}
                  setStatus={st => setStaffStatus({...staffStatus,[s.id]:st})} />
              ))}
              <button className="btn btn-primary" onClick={saveStaff}>Save Staff Attendance</button>
            </>
          }
        </>
      )}
    </>
  );
}

/* ── EXAMS PAGE ── */
function ExamsPage({ tick, refresh, toast, openSheet, askConfirm }) {
  const exams   = useMemo(() => DB.getExams(), [tick]);
  const classes = useMemo(() => DB.getClasses(), [tick]);

  function remove(id) {
    askConfirm('Delete Exam', 'Delete this exam and all its marks?', () => {
      DB.deleteExam(id); toast('Exam deleted'); refresh();
    });
  }

  function openCreate() {
    if (!classes.length) return toast('Add a class first before creating an exam');
    openSheet({type:'examCreate'});
  }
  return (
    <>
      <Section title="Exams & Marks">
        <button className="btn btn-primary btn-sm" onClick={openCreate}>+ Create Exam</button>
      </Section>
      {!classes.length && <PrereqBanner message="Add classes and students before creating exams." action="Add Class" onAction={() => openSheet({type:'class'})} />}
      {!exams.length
        ? <Empty title="No exams yet" sub="Tap + Create Exam to start" icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9h6m-6 4h6" />
        : exams.map(exam => {
          const cls = DB.getClassById(exam.classId);
          return (
            <ListItem key={exam.id}
              avatar="📝"
              title={exam.name}
              sub={`${cls?.displayName||'—'} · ${exam.type}`}
              extra={`${exam.subjects.length} subject(s) · Max: ${exam.maxMark} · Pass: ${exam.passMark}`}
              actions={
                <div style={{display:'flex',flexDirection:'column',gap:4}}>
                  <button className="btn btn-primary btn-xs" onClick={() => openSheet({type:'marks',item:exam})}>Marks</button>
                  <button className="btn btn-outline btn-xs" onClick={() => openSheet({type:'examCopy',item:exam})}>Copy</button>
                  <button className="btn btn-danger  btn-xs" onClick={() => remove(exam.id)}>✕</button>
                </div>
              }
            />
          );
        })
      }
    </>
  );
}

/* ── REPORTS PAGE ── */
function ReportsPage({ tick, toast, school }) {
  const [tab, setTab]               = useState('students');
  const [studentClass, setStudentClass] = useState('');
  const [feeFrom, setFeeFrom]       = useState(new Date(new Date().getFullYear(),new Date().getMonth(),1).toISOString().split('T')[0]);
  const [feeTo,   setFeeTo]         = useState(DB.today());
  const [expMonth, setExpMonth]     = useState(DB.thisMonth());
  const [attClass, setAttClass]     = useState('');
  const [attMonth, setAttMonth]     = useState(DB.thisMonth());
  const [resClass, setResClass]     = useState('');
  const [resExam,  setResExam]      = useState('');
  const classes = DB.getClasses();
  const TABS = ['students','staff','fees','expenses','pending','attendance','results'];

  function exportRows(filename, rows) {
    if (rows.length<=1) return toast('No data to export');
    const csv = rows.map(r => r.map(c => '"'+String(c??'').replace(/"/g,'""')+'"').join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
    a.download = filename; a.click();
    toast('Exported successfully');
  }

  function printCard(studentId, examId) {
    const s    = DB.getStudentById(studentId);
    const cls  = DB.getClassById(s.classId);
    const exam = examId ? DB.getExamById(examId) : null;
    const marks = DB.getMarks().filter(m => m.studentId===studentId && (!examId||m.examId===examId));
    const maxMark  = exam?.maxMark  || 100;
    const passMark = exam?.passMark || 35;
    const obtained = marks.reduce((t,m) => t+Number(m.obtained||0), 0);
    const total    = marks.length * maxMark;
    const pct      = total>0 ? Math.round(obtained/total*100) : 0;
    const grade    = DB.getGrade(pct);
    const pass     = pct >= Math.round(passMark/maxMark*100);
    const schoolName = school?.name || 'School Manager';

    const subjectRows = marks.map(m => {
      const mp = maxMark>0 ? Math.round(m.obtained/maxMark*100) : 0;
      return `<tr><td>${m.subject}</td><td style="text-align:center">${m.obtained}</td><td style="text-align:center">${maxMark}</td><td style="text-align:center">${mp}%</td><td style="text-align:center">${DB.getGrade(mp).g}</td></tr>`;
    }).join('');

    document.getElementById('printArea').innerHTML = `
      <div class="report-card-print">
        <h2>${schoolName}</h2>
        <h3>${exam ? exam.name+' — '+exam.type : 'Result'} · Report Card</h3>
        <table><tr><td><b>Name:</b> ${s.name}</td><td><b>Class:</b> ${cls?.displayName||'—'}</td></tr>
          <tr><td><b>Roll No:</b> ${s.rollNo||'—'}</td><td><b>Parent:</b> ${s.parentName}</td></tr></table>
        <table>
          <thead><tr><th>Subject</th><th>Marks</th><th>Max</th><th>%</th><th>Grade</th></tr></thead>
          <tbody>${subjectRows}</tbody>
        </table>
        <div class="summary-row">
          <div class="summary-box"><div class="summary-label">Total</div><div class="summary-value">${obtained}/${total}</div></div>
          <div class="summary-box"><div class="summary-label">Percentage</div><div class="summary-value">${pct}%</div></div>
          <div class="summary-box"><div class="summary-label">Grade</div><div class="summary-value">${grade.g}</div></div>
          <div class="summary-box"><div class="summary-label">Result</div><div class="summary-value" style="color:${pass?'#2E7D32':'#C62828'}">${pass?'PASS':'FAIL'}</div></div>
        </div>
      </div>`;
    document.getElementById('printArea').style.display = 'block';
    window.print();
    document.getElementById('printArea').style.display = 'none';
  }

  return (
    <>
      <Section title="Reports" />
      <div className="tab-row">
        {TABS.map(t => (
          <button key={t} className={`tab-btn ${tab===t?'active':''}`} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase()+t.slice(1)}
          </button>
        ))}
      </div>
      {tab==='students'   && <StudentsReport   classes={classes} classId={studentClass} setClassId={setStudentClass} exportRows={exportRows} />}
      {tab==='staff'      && <StaffReport      exportRows={exportRows} />}
      {tab==='fees'       && <FeesReport       from={feeFrom} to={feeTo} setFrom={setFeeFrom} setTo={setFeeTo} exportRows={exportRows} />}
      {tab==='expenses'   && <ExpensesReport   month={expMonth} setMonth={setExpMonth} exportRows={exportRows} />}
      {tab==='pending'    && <PendingReport    exportRows={exportRows} />}
      {tab==='attendance' && <AttendanceReport classes={classes} classId={attClass} setClassId={setAttClass} month={attMonth} setMonth={setAttMonth} exportRows={exportRows} />}
      {tab==='results'    && <ResultsReport    classes={classes} classId={resClass} setClassId={setResClass} examId={resExam} setExamId={setResExam} exportRows={exportRows} printCard={printCard} />}
    </>
  );
}

function StudentsReport({ classes, classId, setClassId, exportRows }) {
  const rows = DB.getStudents().filter(s => !classId||s.classId===classId);
  return (
    <>
      <Field label="Class"><Select value={classId} onChange={setClassId} options={optionList(classes,'All Classes')} /></Field>
      <button className="btn btn-outline btn-sm mb-8" onClick={() => exportRows('students.csv',[
        ['Name','Class','Roll','PEN','Parent','Mobile'],
        ...rows.map(s=>[s.name,DB.getClassById(s.classId)?.displayName,s.rollNo,s.pen,s.parentName,s.mobile])
      ])}>Export CSV</button>
      <RptTable headers={['#','Name','Class','Roll','Parent','Mobile']}
        rows={rows.map((s,i)=>[i+1,s.name,DB.getClassById(s.classId)?.displayName||'—',s.rollNo||'—',s.parentName,s.mobile])} />
    </>
  );
}
function StaffReport({ exportRows }) {
  const rows = DB.getStaff();
  return (
    <>
      <button className="btn btn-outline btn-sm mb-8" onClick={() => exportRows('staff.csv',[
        ['Name','Type','Designation','Salary','Mobile'],
        ...rows.map(s=>[s.name,s.staffType,s.designation,s.salary,s.mobile])
      ])}>Export CSV</button>
      <RptTable headers={['Name','Type','Designation','Salary','Mobile']}
        rows={rows.map(s=>[s.name,s.staffType,s.designation,money(s.salary),s.mobile])} />
    </>
  );
}
function FeesReport({ from, to, setFrom, setTo, exportRows }) {
  const rows = DB.getFees().filter(f=>(!from||f.date>=from)&&(!to||f.date<=to));
  const total = rows.reduce((s,f)=>s+Number(f.paidAmount||0),0);
  return (
    <>
      <div className="card">
        <Input label="From" type="date" value={from} onChange={setFrom} />
        <Input label="To"   type="date" value={to}   onChange={setTo}   />
      </div>
      {rows.length>0 && <div className="stat-grid"><StatCard label="Total Collected" value={money(total)} cls="green" /></div>}
      <button className="btn btn-outline btn-sm mb-8" onClick={() => exportRows('fees.csv',[
        ['Student','Fee','Paid','Total','Date','Receipt'],
        ...rows.map(f=>[DB.getStudentById(f.studentId)?.name||'Deleted',f.label||f.feeType,f.paidAmount,f.totalAmount,f.date,f.receiptNo||''])
      ])}>Export CSV</button>
      <RptTable headers={['Student','Fee','Paid','Total','Date']}
        rows={rows.map(f=>[DB.getStudentById(f.studentId)?.name||'Deleted',f.label||f.feeType,money(f.paidAmount),money(f.totalAmount),DB.fmtDate(f.date)])} />
    </>
  );
}
function ExpensesReport({ month, setMonth, exportRows }) {
  const rows = DB.getExpenses().filter(i=>i.date.startsWith(month));
  return (
    <>
      <div className="card"><Input label="Month" type="month" value={month} onChange={setMonth} /></div>
      <button className="btn btn-outline btn-sm mb-8" onClick={() => exportRows('expenses.csv',[
        ['Date','Type','Title','Category','Amount'],
        ...rows.map(e=>[e.date,e.type,e.title,e.category,e.amount])
      ])}>Export CSV</button>
      <RptTable headers={['Date','Type','Title','Category','Amount']}
        rows={rows.map(e=>[DB.fmtDate(e.date),e.type,e.title,e.category,money(e.amount)])} />
    </>
  );
}
function PendingReport({ exportRows }) {
  const rows = DB.getStudents().map(s => {
    const fees    = DB.getFeesByStudent(s.id);
    const paid    = fees.reduce((t,f)=>t+Number(f.paidAmount||0),0);
    const total   = fees.reduce((t,f)=>t+Number(f.totalAmount||0),0);
    return { s, paid, total, pending:total-paid };
  }).filter(r=>r.pending>0).sort((a,b)=>b.pending-a.pending);
  const grand = rows.reduce((t,r)=>t+r.pending,0);
  return (
    <>
      {rows.length>0 && <div className="stat-grid"><StatCard label="Total Pending" value={money(grand)} cls="red" /></div>}
      <button className="btn btn-outline btn-sm mb-8" onClick={() => exportRows('pending_fees.csv',[
        ['Student','Class','Paid','Total','Pending'],
        ...rows.map(r=>[r.s.name,DB.getClassById(r.s.classId)?.displayName,r.paid,r.total,r.pending])
      ])}>Export CSV</button>
      <RptTable headers={['Student','Class','Paid','Total','Pending']}
        rows={rows.map(r=>[r.s.name,DB.getClassById(r.s.classId)?.displayName||'—',money(r.paid),money(r.total),money(r.pending)])} />
    </>
  );
}
function AttendanceReport({ classes, classId, setClassId, month, setMonth, exportRows }) {
  const students = classId ? DB.getStudentsByClass(classId) : [];
  const att      = (classId&&month) ? DB.getAttByClassMonth(classId,month) : [];
  const tableRows = students.map(s => {
    let p=0,a=0,l=0;
    att.forEach(day => {
      const r = day.records.find(x=>x.studentId===s.id);
      if(r?.status==='P') p++; else if(r?.status==='A') a++; else if(r?.status==='L') l++;
    });
    return [s.name, p, a, l, att.length ? Math.round(p/att.length*100)+'%' : '—'];
  });
  return (
    <>
      <div className="card">
        <Field label="Class"><Select value={classId} onChange={setClassId} options={optionList(classes,'-- Select Class --')} /></Field>
        <Input label="Month" type="month" value={month} onChange={setMonth} />
      </div>
      <button className="btn btn-outline btn-sm mb-8" onClick={() => exportRows('attendance.csv',[
        ['Student','Present','Absent','Leave','%'],
        ...tableRows
      ])}>Export CSV</button>
      <RptTable headers={['Student','P','A','L','%']} rows={tableRows} />
    </>
  );
}
function ResultsReport({ classes, classId, setClassId, examId, setExamId, exportRows, printCard }) {
  const exams    = classId ? DB.getExamsByClass(classId) : DB.getExams();
  const students = classId ? DB.getStudentsByClass(classId) : DB.getStudents();
  const rows = students.map(s => {
    const marks = DB.getMarks().filter(m=>m.studentId===s.id&&(!examId||m.examId===examId));
    if (!marks.length) return null;
    const exam    = examId ? DB.getExamById(examId) : null;
    const max     = exam?.maxMark || 100;
    const pass    = exam?.passMark || 35;
    const obtained = marks.reduce((t,m)=>t+Number(m.obtained||0),0);
    const total    = marks.length * max;
    const pct      = total ? Math.round(obtained/total*100) : 0;
    return { s, obtained, total, pct, grade:DB.getGrade(pct), passed:pct>=Math.round(pass/max*100) };
  }).filter(Boolean).sort((a,b)=>b.pct-a.pct);

  return (
    <>
      <div className="card">
        <Field label="Class">
          <Select value={classId} onChange={v=>{setClassId(v);setExamId('');}} options={optionList(classes,'All Classes')} />
        </Field>
        <Field label="Exam">
          <Select value={examId} onChange={setExamId}
            options={[{value:'',label:'-- All Exams --'},...exams.map(e=>({value:e.id,label:`${e.name} (${e.type})`}))]} />
        </Field>
      </div>
      <button className="btn btn-outline btn-sm mb-8" onClick={() => exportRows('results.csv',[
        ['Rank','Student','Marks','%','Grade','Result'],
        ...rows.map((r,i)=>[i+1,r.s.name,`${r.obtained}/${r.total}`,r.pct+'%',r.grade.g,r.passed?'Pass':'Fail'])
      ])}>Export CSV</button>
      {!rows.length ? <Empty title="No marks found" sub="Select a class and exam" /> : (
        <div className="table-wrap">
          <table className="report-table">
            <thead><tr><th>#</th><th>Student</th><th>Marks</th><th>%</th><th>Grade</th><th>Result</th><th></th></tr></thead>
            <tbody>
              {rows.map((r,i) => (
                <tr key={r.s.id}>
                  <td><b>{i+1}</b></td>
                  <td>{r.s.name}</td>
                  <td>{r.obtained}/{r.total}</td>
                  <td><b>{r.pct}%</b></td>
                  <td><span className={`badge ${r.grade.cls}`}>{r.grade.g}</span></td>
                  <td><span className={`badge ${r.passed?'badge-green':'badge-red'}`}>{r.passed?'Pass':'Fail'}</span></td>
                  <td>
                    <button className="btn btn-outline btn-xs" style={{display:'inline-flex',gap:4,alignItems:'center'}}
                      onClick={() => printCard(r.s.id, examId)}>
                      <PrintIcon size={13}/> Print
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

/* ── SETTINGS PAGE ── */
function SettingsPage({ school, updateSchool, toast, logout }) {
  const [name,       setName]       = useState(school.name);
  const [logo,       setLogo]       = useState(school.logo||'');
  const [pass,       setPass]       = useState({old:'',next:'',confirm:''});
  const [deletePass, setDeletePass] = useState('');

  async function onLogo(e) { setLogo(await readImage(e.target.files[0])); }
  function saveProfile() {
    if (name.trim().length<3) return toast('Enter a valid school name');
    updateSchool({name:name.trim(),logo}); toast('School profile updated');
  }
  function changePassword() {
    if (!pass.old||!pass.next||!pass.confirm) return toast('Fill all fields');
    if (pass.old!==school.password)           return toast('Current password is wrong');
    if (pass.next!==pass.confirm)             return toast('New passwords do not match');
    if (pass.next.length<4)                   return toast('Password must be at least 4 characters');
    updateSchool({password:pass.next});
    setPass({old:'',next:'',confirm:''}); toast('Password updated');
  }
  function exportBackup() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(DB.exportBackup(),null,2)],{type:'application/json'}));
    a.download = 'schoolmanager_backup_'+DB.today()+'.json';
    a.click(); toast('Backup exported');
  }
  function importBackup(e) {
    const file = e.target.files[0];
    if (!file||!window.confirm('This will overwrite ALL data. Are you sure?')) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try { DB.importBackup(JSON.parse(ev.target.result)); toast('Restored — please login again'); logout(true); }
      catch { toast('Invalid backup file'); }
    };
    reader.readAsText(file);
  }
  function deleteAll() {
    if (deletePass!==school.password) return toast('Password is incorrect');
    DB.deleteSchool(school.id); toast('All data deleted'); logout(true);
  }

  return (
    <>
      <Section title="Settings" />
      <div className="card">
        <div className="text-xs text-muted mb-8">SCHOOL PROFILE</div>
        <ImageUpload image={logo} label="Logo" onChange={onLogo} />
        <Input label="School Name" value={name} onChange={setName} />
        <div className="text-sm text-muted mt-8">Username: <b>{school.username}</b></div>
        <button className="btn btn-primary mt-12" onClick={saveProfile}>Save Profile</button>
      </div>
      <div className="card">
        <div className="font-bold mb-8">Change Password</div>
        <Input label="Current Password" type="password" value={pass.old}     onChange={v=>setPass({...pass,old:v})} />
        <Input label="New Password"     type="password" value={pass.next}    onChange={v=>setPass({...pass,next:v})} />
        <Input label="Confirm Password" type="password" value={pass.confirm} onChange={v=>setPass({...pass,confirm:v})} />
        <button className="btn btn-primary" onClick={changePassword}>Update Password</button>
      </div>
      <div className="card">
        <div className="font-bold mb-8">Data Backup</div>
        <button className="btn btn-outline" onClick={exportBackup}>Export Backup (.json)</button>
        <label className="btn btn-ghost mt-12" style={{cursor:'pointer'}}>
          Import / Restore Backup
          <input type="file" accept=".json" style={{display:'none'}} onChange={importBackup} />
        </label>
      </div>
      <div className="card">
        <div className="font-bold mb-8" style={{color:'var(--danger)'}}>Danger Zone</div>
        <Input label="Enter Password to Confirm" type="password" value={deletePass} onChange={setDeletePass} />
        <button className="btn btn-danger" onClick={deleteAll}>Delete All School Data</button>
      </div>
      <div className="card text-center text-muted">
        <div className="text-sm">School Manager v1.0</div>
        <div className="text-xs mt-8">Fully Offline · React + Capacitor</div>
      </div>
    </>
  );
}

/* ── SHEET HOST ── */
function SheetHost({ sheet, close, refresh, toast, openSheet, askConfirm }) {
  if (!sheet) return null;
  const titles = {
    class:'', student:'', studentProfile:'Student Profile',
    staff:'', staffProfile:'Staff Profile',
    feeStructure:'Fee Structure', feeCollect:'Collect Fee',
    expense:'', examCreate:'Create Exam', examCopy:'Copy Exam', marks:'Enter Marks',
  };
  const autoTitles = {
    class:    sheet.item?'Edit Class':'Add Class',
    student:  sheet.item?'Edit Student':'Add Student',
    staff:    sheet.item?'Edit Staff':'Add Staff',
    expense:  sheet.item?'Edit Entry':sheet.entryType==='income'?'Add Income':sheet.entryType==='budget'?'Set Budget':'Add Expense',
  };
  const title = autoTitles[sheet.type] || titles[sheet.type] || '';
  const props = { sheet, close, refresh, toast, openSheet, askConfirm };
  return (
    <div className="overlay active">
      <div className="sheet">
        <div className="sheet-handle"/>
        <div className="sheet-header">
          <div className="sheet-title">{title}</div>
          <button className="sheet-close" onClick={close}><CloseIcon /></button>
        </div>
        {sheet.type==='class'          && <ClassForm       {...props} />}
        {sheet.type==='student'        && <StudentForm     {...props} />}
        {sheet.type==='studentProfile' && <StudentProfile  student={sheet.item} />}
        {sheet.type==='staff'          && <StaffForm       {...props} />}
        {sheet.type==='staffProfile'   && <StaffProfile    staff={sheet.item} />}
        {sheet.type==='feeStructure'   && <FeeStructureForm {...props} />}
        {sheet.type==='feeCollect'     && <FeeCollectForm  {...props} />}
        {sheet.type==='expense'        && <ExpenseForm     {...props} />}
        {sheet.type==='examCreate'     && <ExamCreateForm  {...props} />}
        {sheet.type==='examCopy'       && <ExamCopyForm    {...props} />}
        {sheet.type==='marks'          && <MarksForm       {...props} />}
      </div>
    </div>
  );
}

/* ── FORMS ── */
function ClassForm({ sheet, close, refresh, toast }) {
  const [name,    setName]    = useState(sheet.item?.name||'');
  const [section, setSection] = useState(sheet.item?.section||'');
  function save() {
    if (name.trim().length<2) return toast('Enter a valid class name');
    const displayName = section.trim() ? `${name.trim()} - ${section.trim()}` : name.trim();
    if (DB.getClasses().some(c=>c.displayName.toLowerCase()===displayName.toLowerCase()&&c.id!==sheet.item?.id))
      return toast('This class already exists');
    sheet.item
      ? DB.updateClass(sheet.item.id,{name:name.trim(),section:section.trim(),displayName})
      : DB.addClass({name:name.trim(),section:section.trim(),displayName});
    toast(sheet.item?'Class updated':'Class added'); refresh(); close();
  }
  return (
    <>
      <Input label="Class Name *" value={name} onChange={setName} placeholder="e.g. Class 8" />
      <Input label="Section (optional)" value={section} onChange={setSection} placeholder="e.g. A" />
      <button className="btn btn-primary" onClick={save}>Save Class</button>
    </>
  );
}

function StudentForm({ sheet, close, refresh, toast }) {
  const s = sheet.item || {};
  const [form, setForm] = useState({
    name:s.name||'', classId:s.classId||'', rollNo:s.rollNo||'', pen:s.pen||'',
    gender:s.gender||'', bloodGroup:s.bloodGroup||'', dob:s.dob||'',
    admissionDate:s.admissionDate||DB.today(), aadhaar:s.aadhaar||'',
    parentName:s.parentName||'', fatherName:s.fatherName||'', motherName:s.motherName||'',
    guardianName:s.guardianName||'', mobile:s.mobile||'', mobile2:s.mobile2||'',
    socialCategory:s.socialCategory||'', minority:s.minority||'', disability:s.disability||'',
    bpl:s.bpl||'No', scholarship:s.scholarship||'No', medium:s.medium||'',
    address:s.address||'', photo:s.photo||'',
  });
  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  async function onPhoto(e) { set('photo', await readImage(e.target.files[0])); }
  function save() {
    if (form.name.trim().length<3)        return toast('Enter student full name');
    if (!form.classId)                    return toast('Select a class');
    if (form.parentName.trim().length<3)  return toast('Enter parent name');
    if (!/^\d{10}$/.test(form.mobile.trim())) return toast('Enter a valid 10-digit mobile number');
    const data = {...form,name:form.name.trim(),parentName:form.parentName.trim(),mobile:form.mobile.trim()};
    sheet.item ? DB.updateStudent(sheet.item.id,data) : DB.addStudent(data);
    toast(sheet.item?'Student updated':'Student added'); refresh(); close();
  }
  return (
    <>
      <ImageUpload image={form.photo} label="Photo" onChange={onPhoto} round />
      <Input label="Full Name *" value={form.name} onChange={v=>set('name',v)} />
      <Field label="Class *">
        <Select value={form.classId} onChange={v=>set('classId',v)} options={optionList(DB.getClasses(),'-- Select Class --')} />
      </Field>
      <Input label="Roll Number" value={form.rollNo} onChange={v=>set('rollNo',v)} />
      <Input label="PEN / Student ID" value={form.pen} onChange={v=>set('pen',v)} />
      <TwoSelects
        aLabel="Gender" aValue={form.gender} aSet={v=>set('gender',v)} aOptions={['','Male','Female','Other']}
        bLabel="Blood Group" bValue={form.bloodGroup} bSet={v=>set('bloodGroup',v)} bOptions={['','A+','A-','B+','B-','O+','O-','AB+','AB-']} />
      <Input label="Date of Birth"   type="date" value={form.dob}           onChange={v=>set('dob',v)} />
      <Input label="Admission Date"  type="date" value={form.admissionDate} onChange={v=>set('admissionDate',v)} />
      <Input label="Aadhaar Number"  value={form.aadhaar}    onChange={v=>set('aadhaar',v)} />
      <Input label="Parent Name *"   value={form.parentName} onChange={v=>set('parentName',v)} />
      <Input label="Parent Mobile *" value={form.mobile}     onChange={v=>set('mobile',v)} />
      <Input label="Secondary Mobile" value={form.mobile2}   onChange={v=>set('mobile2',v)} />
      <Input label="Father Name"     value={form.fatherName} onChange={v=>set('fatherName',v)} />
      <Input label="Mother Name"     value={form.motherName} onChange={v=>set('motherName',v)} />
      <Input label="Guardian Name"   value={form.guardianName} onChange={v=>set('guardianName',v)} />
      <Field label="Social Category">
        <Select value={form.socialCategory} onChange={v=>set('socialCategory',v)}
          options={['','General','SC','ST','OBC'].map(v=>({value:v,label:v||'-- Select --'}))} />
      </Field>
      <Field label="Minority">
        <Select value={form.minority} onChange={v=>set('minority',v)}
          options={['','Muslim','Christian','Sikh','Buddhist','Parsi','Jain'].map(v=>({value:v,label:v||'Not Applicable'}))} />
      </Field>
      <Field label="Disability">
        <Select value={form.disability} onChange={v=>set('disability',v)}
          options={['','Visual Impairment','Hearing Impairment','Locomotor Disability','Intellectual Disability','Multiple Disabilities'].map(v=>({value:v,label:v||'None'}))} />
      </Field>
      <TwoSelects
        aLabel="BPL" aValue={form.bpl} aSet={v=>set('bpl',v)} aOptions={['No','Yes']}
        bLabel="Scholarship" bValue={form.scholarship} bSet={v=>set('scholarship',v)} bOptions={['No','Yes']} />
      <Input label="Medium of Instruction" value={form.medium} onChange={v=>set('medium',v)} />
      <Field label="Address">
        <textarea className="form-control" value={form.address} onChange={e=>set('address',e.target.value)} />
      </Field>
      <button className="btn btn-primary" onClick={save}>Save Student</button>
    </>
  );
}

function StaffForm({ sheet, close, refresh, toast }) {
  const item = sheet.item || {};
  const [form, setForm] = useState({
    name:item.name||'', staffType:item.staffType||'Teaching', designation:item.designation||'',
    salary:item.salary||'', mobile:item.mobile||'', email:item.email||'',
    qualification:item.qualification||'', joinDate:item.joinDate||DB.today(),
    aadhaar:item.aadhaar||'', bankAccount:item.bankAccount||'', address:item.address||'',
  });
  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  function save() {
    if (form.name.trim().length<3)  return toast('Enter staff full name');
    if (!form.designation.trim())   return toast('Enter designation');
    if (form.mobile && !/^\d{10}$/.test(form.mobile.trim())) return toast('Mobile must be 10 digits');
    const data = {...form,salary:Number(form.salary||0)};
    sheet.item ? DB.updateStaff(sheet.item.id,data) : DB.addStaff(data);
    toast(sheet.item?'Staff updated':'Staff added'); refresh(); close();
  }
  return (
    <>
      <Input label="Full Name *" value={form.name} onChange={v=>set('name',v)} />
      <Field label="Staff Type">
        <Select value={form.staffType} onChange={v=>set('staffType',v)}
          options={['Teaching','Non-Teaching'].map(v=>({value:v,label:v}))} />
      </Field>
      <Input label="Designation *"        value={form.designation}  onChange={v=>set('designation',v)} />
      <Input label={`Monthly Salary (${RUPEE})`} type="number" value={form.salary} onChange={v=>set('salary',v)} />
      <Input label="Mobile"               value={form.mobile}       onChange={v=>set('mobile',v)} />
      <Input label="Email"    type="email" value={form.email}       onChange={v=>set('email',v)} />
      <Input label="Qualification"        value={form.qualification} onChange={v=>set('qualification',v)} />
      <Input label="Joining Date" type="date" value={form.joinDate} onChange={v=>set('joinDate',v)} />
      <Input label="Aadhaar Number"       value={form.aadhaar}      onChange={v=>set('aadhaar',v)} />
      <Input label="Bank Account"         value={form.bankAccount}  onChange={v=>set('bankAccount',v)} />
      <Field label="Address">
        <textarea className="form-control" value={form.address} onChange={e=>set('address',e.target.value)} />
      </Field>
      <button className="btn btn-primary" onClick={save}>Save Staff</button>
    </>
  );
}

function FeeStructureForm({ refresh, toast }) {
  const [classId, setClassId] = useState('');
  const [feeType, setFeeType] = useState(FEE_TYPES[0]);
  const [label,   setLabel]   = useState('');
  const [amount,  setAmount]  = useState('');
  const list = classId ? DB.getFeeStructureByClass(classId) : [];
  function add() {
    if (!classId)                        return toast('Select a class first');
    if (!Number(amount)||Number(amount)<=0) return toast('Enter a valid amount');
    DB.addFeeStructure({classId,label:label.trim()||feeType,feeType,amount:Number(amount)});
    setLabel(''); setAmount(''); refresh(); toast('Fee structure saved');
  }
  return (
    <>
      <Field label="Class"><Select value={classId} onChange={setClassId} options={optionList(DB.getClasses(),'-- Select Class --')} /></Field>
      {!classId
        ? <div className="text-muted text-sm text-center" style={{padding:16}}>Select a class to view its fee structure</div>
        : list.length===0
          ? <div className="text-muted text-sm" style={{padding:'8px 0'}}>No fee structure yet for this class.</div>
          : list.map(item=>(
              <div key={item.id} className="fee-tag">
                {item.label}: {money(item.amount)}
                <span className="fee-tag-remove" onClick={()=>{DB.deleteFeeStructure(item.id);refresh();}}>×</span>
              </div>
            ))
      }
      <div className="card card-flat">
        <div className="font-bold text-sm mb-8">Add Fee Item</div>
        <Field label="Fee Type">
          <Select value={feeType} onChange={setFeeType} options={FEE_TYPES.map(v=>({value:v,label:v}))} />
        </Field>
        <Input label="Custom Label (optional)" value={label}  onChange={setLabel}  placeholder="Leave blank to use type" />
        <Input label={`Amount (${RUPEE})`} type="number" value={amount} onChange={setAmount} />
        <button className="btn btn-primary mt-12" onClick={add}>Add to Structure</button>
      </div>
    </>
  );
}

function FeeCollectForm({ close, refresh, toast }) {
  const [classId,   setClassId]   = useState('');
  const [studentId, setStudentId] = useState('');
  const [date,      setDate]      = useState(DB.today());
  const [receiptNo, setReceiptNo] = useState('');
  const [amounts,   setAmounts]   = useState({});
  const students  = classId ? DB.getStudentsByClass(classId) : [];
  const structure = classId ? DB.getFeeStructureByClass(classId) : [];
  function save() {
    if (!classId||!studentId||!date) return toast('Select class, student and date');
    let saved=0;
    for (const item of structure) {
      const amt = Number(amounts[item.id]||0);
      if (amt>0) {
        if (amt>Number(item.amount)) return toast('Paid amount cannot exceed total amount');
        DB.addFee({studentId,structureId:item.id,label:item.label,feeType:item.feeType,totalAmount:item.amount,paidAmount:amt,date,receiptNo});
        saved++;
      }
    }
    if (!saved) return toast('Enter at least one amount');
    toast(saved+' fee record(s) saved'); refresh(); close();
  }
  return (
    <>
      <Field label="Class *">
        <Select value={classId} onChange={v=>{setClassId(v);setStudentId('');setAmounts({});}}
          options={optionList(DB.getClasses(),'-- Select Class --')} />
      </Field>
      <Field label="Student *">
        <Select value={studentId} onChange={setStudentId}
          options={optionList(students, classId?'-- Select Student --':'-- Select Class First --').map(o=>({
            ...o, label: o.value ? students.find(s=>s.id===o.value)?.name+(students.find(s=>s.id===o.value)?.rollNo?' (Roll '+students.find(s=>s.id===o.value).rollNo+')':'') : o.label
          }))} />
      </Field>
      {studentId && !structure.length && (
        <div className="prereq-banner" style={{marginBottom:12}}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E65100" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
          <div style={{flex:1}}>
            <div className="prereq-text">No fee structure set for this class.</div>
            <div className="prereq-text" style={{marginTop:4,fontSize:12}}>Go to Fees → Structure to add fee items for this class first.</div>
          </div>
        </div>
      )}
      {studentId && structure.map(item=>(
        <div key={item.id} className="card card-flat">
          <div className="flex-between mb-8">
            <div className="font-bold text-sm">{item.label}</div>
            <div className="text-muted text-sm">Total: {money(item.amount)}</div>
          </div>
          <Input label={`Amount Paying (${RUPEE})`} type="number" value={amounts[item.id]||''}
            onChange={v=>setAmounts({...amounts,[item.id]:v})} />
        </div>
      ))}
      <Input label="Date *" type="date" value={date} onChange={setDate} />
      <Input label="Receipt No. (optional)" value={receiptNo} onChange={setReceiptNo} />
      <button className="btn btn-primary" onClick={save}>Save Fee Collection</button>
    </>
  );
}

function ExpenseForm({ sheet, close, refresh, toast }) {
  const item = sheet.item || {};
  const [form, setForm] = useState({
    type:item.type||sheet.entryType||'expense', title:item.title||'',
    category:item.category||'Miscellaneous', amount:item.amount||'',
    date:item.date||DB.today(), paymentMode:item.paymentMode||'Cash',
    vendor:item.vendor||'', receiptNo:item.receiptNo||'', note:item.note||'',
  });
  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  const isBudget = form.type==='budget';
  function save() {
    if (!form.title.trim())                       return toast(isBudget?'Enter budget name':'Enter title');
    if (!Number(form.amount)||Number(form.amount)<=0) return toast('Enter valid amount');
    sheet.item
      ? DB.updateExpense(sheet.item.id,{...form,amount:Number(form.amount)})
      : DB.addExpense({...form,amount:Number(form.amount)});
    toast(sheet.item?'Entry updated':isBudget?'Budget saved':'Entry saved'); refresh(); close();
  }
  return (
    <>
      <Field label="Type">
        <Select value={form.type} onChange={v=>set('type',v)}
          options={['expense','income','budget'].map(v=>({value:v,label:v.charAt(0).toUpperCase()+v.slice(1)}))} />
      </Field>
      <Input label="Title *" value={form.title} onChange={v=>set('title',v)} />
      <Field label="Category">
        <Select value={form.category} onChange={v=>set('category',v)}
          options={EXPENSE_CATEGORIES.map(v=>({value:v,label:v}))} />
      </Field>
      <Input label={isBudget?`Monthly Limit (${RUPEE})`:`Amount (${RUPEE})`} type="number" value={form.amount} onChange={v=>set('amount',v)} />
      <Input label="Date" type="date" value={form.date} onChange={v=>set('date',v)} />
      {!isBudget && (
        <>
          <Field label="Payment Mode">
            <Select value={form.paymentMode} onChange={v=>set('paymentMode',v)}
              options={PAYMENT_MODES.map(v=>({value:v,label:v}))} />
          </Field>
          <Input label="Vendor / Party"  value={form.vendor}    onChange={v=>set('vendor',v)} />
          <Input label="Receipt No."     value={form.receiptNo} onChange={v=>set('receiptNo',v)} />
        </>
      )}
      <Field label="Note">
        <textarea className="form-control" value={form.note} onChange={e=>set('note',e.target.value)} />
      </Field>
      <button className="btn btn-primary" onClick={save}>Save Entry</button>
    </>
  );
}

function ExamCreateForm({ close, refresh, toast }) {
  const [form,     setForm]     = useState({classId:'',name:'',type:'Unit Test',maxMark:100,passMark:35});
  const [subject,  setSubject]  = useState('');
  const [subjects, setSubjects] = useState([]);
  function addSubject() {
    const n = subject.trim();
    if (!n||subjects.some(s=>s.toLowerCase()===n.toLowerCase())) return;
    setSubjects([...subjects,n]); setSubject('');
  }
  function save() {
    if (!form.classId||!form.name.trim()) return toast('Fill class and exam name');
    if (!subjects.length)                 return toast('Add at least one subject');
    if (Number(form.passMark)>=Number(form.maxMark)) return toast('Pass mark must be less than max mark');
    DB.addExam({...form,name:form.name.trim(),maxMark:Number(form.maxMark),passMark:Number(form.passMark),subjects});
    toast('Exam created'); refresh(); close();
  }
  return (
    <>
      <Field label="Class *">
        <Select value={form.classId} onChange={v=>setForm({...form,classId:v})} options={optionList(DB.getClasses(),'-- Select Class --')} />
      </Field>
      <Input label="Exam Name *" value={form.name} onChange={v=>setForm({...form,name:v})} />
      <Field label="Exam Type">
        <Select value={form.type} onChange={v=>setForm({...form,type:v})}
          options={['Unit Test','Half Yearly','Annual'].map(v=>({value:v,label:v}))} />
      </Field>
      <Input label="Max Marks per Subject"  type="number" value={form.maxMark}  onChange={v=>setForm({...form,maxMark:v})} />
      <Input label="Pass Marks per Subject" type="number" value={form.passMark} onChange={v=>setForm({...form,passMark:v})} />
      <Field label="Subjects">
        <div className="flex gap-8">
          <input className="form-control" value={subject} placeholder="Subject name"
            onChange={e=>setSubject(e.target.value)}
            onKeyDown={e=>e.key==='Enter'&&addSubject()} />
          <button className="btn btn-outline btn-sm" onClick={addSubject}>Add</button>
        </div>
        <div style={{marginTop:8}}>
          {subjects.map(s=>(
            <div key={s} className="fee-tag">{s}
              <span className="fee-tag-remove" onClick={()=>setSubjects(subjects.filter(x=>x!==s))}>×</span>
            </div>
          ))}
        </div>
      </Field>
      <button className="btn btn-primary" onClick={save}>Create Exam</button>
    </>
  );
}

function ExamCopyForm({ sheet, close, refresh, toast }) {
  const [targetClass, setTargetClass] = useState('');
  const classes = DB.getClasses().filter(c => c.id !== sheet.item.classId);
  function save() {
    if (!targetClass) return toast('Select a target class');
    DB.copyExam(sheet.item.id, targetClass); toast('Exam copied'); refresh(); close();
  }
  if (!classes.length) {
    return <PrereqBanner message="No other classes available to copy to. Add another class first." />;
  }
  return (
    <>
      <Field label="Target Class *">
        <Select value={targetClass} onChange={setTargetClass} options={optionList(classes,'-- Select Target Class --')} />
      </Field>
      <button className="btn btn-primary" onClick={save}>Copy Exam</button>
    </>
  );
}

function MarksForm({ sheet, close, refresh, toast }) {
  const exam     = sheet.item;
  const students = DB.getStudentsByClass(exam.classId);
  const [marks, setMarks] = useState(() => {
    const next = {};
    students.forEach(s => exam.subjects.forEach(sub => {
      next[`${s.id}_${sub}`] = DB.getMarksByStudentExam(s.id,exam.id).find(m=>m.subject===sub)?.obtained??'';
    }));
    return next;
  });
  function save() {
    for (const s of students) for (const sub of exam.subjects) {
      const val = marks[`${s.id}_${sub}`];
      if (val==='') continue;
      const obtained = Number(val);
      if (!Number.isFinite(obtained)||obtained<0||obtained>exam.maxMark) return toast('Marks must be between 0 and max marks');
      DB.saveMark({studentId:s.id,examId:exam.id,subject:sub,obtained});
    }
    toast('Marks saved'); refresh(); close();
  }
  return (
    <>
      <div className="text-sm text-muted mb-8">{exam.name} · Max: {exam.maxMark} · Pass: {exam.passMark}</div>
      {!students.length
        ? <Empty title="No students in this class" />
        : students.map(s=>(
          <div key={s.id} className="card card-flat">
            <div className="font-bold mb-8">{s.name}{s.rollNo?` (Roll ${s.rollNo})`:''}</div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
              {exam.subjects.map(sub=>(
                <Input key={sub} label={`${sub} (/${exam.maxMark})`} type="number"
                  value={marks[`${s.id}_${sub}`]}
                  onChange={v=>setMarks({...marks,[`${s.id}_${sub}`]:v})} />
              ))}
            </div>
          </div>
        ))
      }
      <button className="btn btn-primary" onClick={save}>Save Marks</button>
    </>
  );
}

/* ── PROFILE VIEWS ── */
function StudentProfile({ student }) {
  const cls  = DB.getClassById(student.classId);
  const fees = DB.getFeesByStudent(student.id);
  const paid    = fees.reduce((s,f)=>s+Number(f.paidAmount||0),0);
  const total   = fees.reduce((s,f)=>s+Number(f.totalAmount||0),0);
  const pending = Math.max(0,total-paid);
  const FIELDS  = ['dob','admissionDate','gender','bloodGroup','aadhaar','parentName','mobile','mobile2','fatherName','motherName','guardianName','socialCategory','minority','disability','bpl','scholarship','medium'];
  return (
    <>
      <div className="text-center" style={{marginBottom:16}}>
        <div className="avatar" style={{width:70,height:70,fontSize:26,margin:'0 auto 10px'}}>
          {student.photo ? <img src={student.photo}/> : student.name.charAt(0)}
        </div>
        <div className="font-bold" style={{fontSize:19}}>{student.name}</div>
        <span className="badge badge-blue">{cls?.displayName||'—'}</span>
        {student.rollNo && <span className="badge badge-gray" style={{marginLeft:6}}>Roll {student.rollNo}</span>}
      </div>
      <div className="detail-grid">
        {FIELDS.map(k=>(
          <DetailCell key={k} label={k}
            value={k.includes('Date')||k==='dob' ? DB.fmtDate(student[k]) : student[k]} />
        ))}
      </div>
      {student.address && (
        <><div className="divider"/>
        <div className="text-muted text-xs mb-8">ADDRESS</div>
        <div className="font-bold mb-8">{student.address}</div></>
      )}
      <div className="stat-grid">
        <StatCard label="Fees Paid" value={money(paid)}    cls="green" />
        <StatCard label="Pending"   value={money(pending)} cls={pending>0?'orange':''} />
      </div>
    </>
  );
}

function StaffProfile({ staff }) {
  const FIELDS = ['name','staffType','designation','salary','mobile','email','qualification','joinDate','aadhaar','bankAccount','address'];
  return (
    <>
      <div className="text-center" style={{marginBottom:16}}>
        <div className="avatar" style={{width:70,height:70,fontSize:26,margin:'0 auto 10px'}}>
          {staff.name.charAt(0).toUpperCase()}
        </div>
        <div className="font-bold" style={{fontSize:19}}>{staff.name}</div>
        <span className="badge badge-blue">{staff.designation}</span>
      </div>
      <div className="detail-grid">
        {FIELDS.map(k=>(
          <DetailCell key={k} label={k}
            value={k==='salary'?money(staff[k]):k==='joinDate'?DB.fmtDate(staff[k]):staff[k]} />
        ))}
      </div>
    </>
  );
}

function BudgetList({ entries }) {
  const budgets = DB.getExpenses().filter(i=>i.type==='budget');
  if (!budgets.length) return <div className="text-sm text-muted" style={{marginBottom:12}}>Set category budgets to track monthly spending.</div>;
  return budgets.map(budget=>{
    const spent = entries.filter(i=>i.type==='expense'&&i.category===budget.category).reduce((s,i)=>s+Number(i.amount||0),0);
    const limit = Number(budget.amount||0);
    const pct   = limit>0 ? Math.min(100,Math.round(spent/limit*100)) : 0;
    return (
      <div key={budget.id} className="card card-flat">
        <div className="flex-between mb-8">
          <div className="font-bold text-sm">{budget.category}</div>
          <div className="text-sm text-muted">{money(spent)} / {money(limit)}</div>
        </div>
        <div className="progress-track">
          <div className={`progress-fill ${spent>limit?'red':'green'}`} style={{width:`${pct}%`}} />
        </div>
      </div>
    );
  });
}

/* ── REUSABLE UI COMPONENTS ── */
function Select({ value, onChange, options }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const close = e => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);
  const selected = options.find(o=>o.value===value) || options[0];
  return (
    <div className="react-select" ref={ref}>
      <button type="button" className="form-control react-select-btn" onClick={()=>setOpen(!open)}>
        <span style={{flex:1,textAlign:'left',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{selected?.label||'-- Select --'}</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M6 9l6 6 6-6"/></svg>
      </button>
      {open && (
        <div className="react-select-menu">
          {options.map(o=>(
            <button type="button" key={o.value+'|'+o.label}
              className={`react-select-option ${o.value===value?'active':''}`}
              onClick={()=>{onChange(o.value);setOpen(false);}}>
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Input({ label, value, onChange, type='text', placeholder='' }) {
  return (
    <Field label={label}>
      <input className="form-control" type={type} value={value??''} placeholder={placeholder}
        onChange={e=>onChange(e.target.value)} />
    </Field>
  );
}
function Field({ label, children }) {
  return <div className="form-group"><label>{label}</label>{children}</div>;
}
function ImageUpload({ image, label, onChange, round=false }) {
  const id = useMemo(()=>'file_'+Math.random().toString(36).slice(2),[]);
  return (
    <>
      <div className={`photo-upload ${round?'':'school-logo-upload'}`}
        style={round?{}:{borderRadius:20}}
        onClick={()=>document.getElementById(id).click()}>
        {image
          ? <img src={image} alt=""/>
          : <span className="photo-placeholder"><CameraIcon /></span>}
      </div>
      <input id={id} type="file" accept="image/*" style={{display:'none'}} onChange={onChange} />
    </>
  );
}
function TwoSelects({ aLabel,aValue,aSet,aOptions, bLabel,bValue,bSet,bOptions }) {
  return (
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
      <Field label={aLabel}>
        <Select value={aValue} onChange={aSet} options={aOptions.map(v=>({value:v,label:v||'-- Select --'}))} />
      </Field>
      <Field label={bLabel}>
        <Select value={bValue} onChange={bSet} options={bOptions.map(v=>({value:v,label:v||'-- Select --'}))} />
      </Field>
    </div>
  );
}
function Section({ title, children }) {
  return <div className="section-header"><div className="section-title">{title}</div>{children}</div>;
}
function Search({ value, onChange, placeholder }) {
  return (
    <div className="search-wrap">
      <SearchSvg />
      <input className="search-input" value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}
function StatCard({ label, value, cls='' }) {
  return (
    <div className={`stat-card ${cls}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  );
}
function ListItem({ avatar, title, sub, extra, actions }) {
  return (
    <div className="list-item fade-in">
      <div className="avatar">{avatar}</div>
      <div className="item-info">
        <div className="item-name">{title}</div>
        {sub   && <div className="item-sub">{sub}</div>}
        {extra && <div className="item-sub">{extra}</div>}
      </div>
      <div className="item-actions">{actions}</div>
    </div>
  );
}
function Empty({ title, sub, icon }) {
  return (
    <div className="empty">
      {icon && <Icon d={icon} size={52} stroke="var(--text-3)" sw={1.5} />}
      <div className="empty-title">{title}</div>
      {sub && <div className="empty-sub">{sub}</div>}
    </div>
  );
}
function DetailCell({ label, value }) {
  const pretty = String(label).replace(/([A-Z])/g,' $1').replace(/^./,s=>s.toUpperCase());
  return (
    <div>
      <div className="text-muted text-xs mb-8" style={{textTransform:'uppercase',letterSpacing:'0.4px'}}>{pretty}</div>
      <div className="font-bold">{value||'—'}</div>
    </div>
  );
}
function AttRow({ avatar, name, sub, status, setStatus }) {
  return (
    <div className="list-item fade-in">
      <div className="avatar">{avatar}</div>
      <div className="item-info">
        <div className="item-name">{name}</div>
        <div className="item-sub">{sub}</div>
      </div>
      <div className="flex gap-8">
        {['P','A','L'].map(s=>(
          <button key={s} className={`btn btn-xs att-btn ${status===s?s:'none'}`} onClick={()=>setStatus(s)}>{s}</button>
        ))}
      </div>
    </div>
  );
}
function RptTable({ headers, rows }) {
  if (!rows.length) return <Empty title="No records found" />;
  return (
    <div className="table-wrap">
      <table className="report-table">
        <thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
function Toast({ message }) {
  return <div id="toast" className={message?'show':''}>{message}</div>;
}

/* ── MOUNT ── */
createRoot(document.getElementById('root')).render(<App />);

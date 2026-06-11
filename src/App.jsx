import React, { useEffect, useState } from "react";
import { App as CapApp } from "@capacitor/app";
import { DB } from "./db.js";

import { AuthScreen } from "./components/Auth.jsx";
import { Topbar } from "./components/Topbar.jsx";
import { SideDrawer } from "./components/SideDrawer.jsx";
import { Dashboard } from "./components/Dashboard.jsx";
import { SheetHost } from "./components/SheetHost.jsx";
import { ConfirmDialog, Toast } from "./components/UI.jsx";

import { ClassesPage } from "./pages/ClassesPage.jsx";
import { StaffPage } from "./pages/StaffPage.jsx";
import { FeesPage } from "./pages/FeesPage.jsx";
import { ExpensesPage } from "./pages/ExpensesPage.jsx";
import { AttendancePage } from "./pages/AttendancePage.jsx";
import { ExamsPage } from "./pages/ExamsPage.jsx";
import { ReportsPage } from "./pages/ReportsPage.jsx";
import { SettingsPage } from "./pages/SettingsPage.jsx";
import { HolidaysPage } from "./pages/HolidaysPage.jsx";

export function App() {
  const [school, setSchool] = useState(null);
  const [authView, setAuthView] = useState("start");
  const [page, setPage] = useState("dashboard");
  const [prevPage, setPrevPage] = useState(null);
  const [drawer, setDrawer] = useState(false);
  const [sheet, setSheet] = useState(null);
  const [toast, setToast] = useState("");
  const [tick, setTick] = useState(0);
  const [confirm, setConfirm] = useState(null);
  const [activeSession, setActiveSessionState] = useState(null);

  const refresh = () => setTick((v) => v + 1);
  const notify = (msg) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2600);
  };
  const askConfirm = (title, message, onConfirm) =>
    setConfirm({ title, message, onConfirm });

  // Smooth page navigation
  function navigateTo(p) {
    if (p === page) return;
    setPrevPage(page);
    setPage(p);
  }

  // Switch session — changes the DB key prefix
  function switchSession(sessionId) {
    if (!school) return;
    DB.setSchool(sessionId);
    DB.setActiveSession(school.id, sessionId);
    setActiveSessionState(sessionId);
    refresh();
    notify("Session switched");
  }

  // Auto-login from last session
  useEffect(() => {
    const id = localStorage.getItem("lastSchoolId");
    const s = id ? DB.getSchools().find((x) => x.id === id) : null;
    if (s) loginSuccess(s);
  }, []);

  // Hardware back button handler (Android)
  useEffect(() => {
    let backPressedOnce = false;
    let backPressTimer = null;

    const handleBack = () => {
      if (confirm) {
        setConfirm(null);
        return;
      }
      if (sheet) {
        setSheet(null);
        return;
      }
      if (drawer) {
        setDrawer(false);
        return;
      }
      if (school && page !== "dashboard") {
        navigateTo("dashboard");
        return;
      }
      if (backPressedOnce) {
        CapApp.exitApp();
        return;
      }
      backPressedOnce = true;
      notify("Press back again to exit");
      backPressTimer = setTimeout(() => {
        backPressedOnce = false;
      }, 2500);
    };

    let listenerHandle;
    CapApp.addListener("backButton", handleBack).then((h) => {
      listenerHandle = h;
    });
    return () => {
      if (listenerHandle) listenerHandle.remove();
      if (backPressTimer) clearTimeout(backPressTimer);
    };
  }, [confirm, drawer, page, school, sheet]);

  function loginSuccess(s) {
    // Guarantee a "Default" session exists that maps to the school's original data
    DB.ensureDefaultSession(s.id);

    // Resolve active session — fall back to the default session (id === school.id)
    const sessions = DB.getSessionsBySchool(s.id);
    let activeId = DB.getActiveSessionId(s.id);
    if (!activeId || !sessions.find((x) => x.id === activeId)) {
      // No saved preference or stale id — land on Default session
      activeId = s.id;
      DB.setActiveSession(s.id, s.id);
    }
    DB.setSchool(activeId);
    localStorage.setItem("lastSchoolId", s.id);
    setSchool(s);
    setActiveSessionState(activeId);
    navigateTo("dashboard");
    refresh();
  }

  function updateSchool(data) {
    DB.updateSchool(school.id, data);
    setSchool({ ...school, ...data });
    refresh();
  }

  function logout(force = false) {
    if (!force && !window.confirm("Logout?")) return;
    DB.setSchool(null);
    setSchool(null);
    setActiveSessionState(null);
    setAuthView("start");
    setSheet(null);
  }

  if (!school) {
    return (
      <AuthScreen
        view={authView}
        setView={setAuthView}
        onLogin={loginSuccess}
        toast={notify}
      />
    );
  }

  const sessions = DB.getSessionsBySchool(school.id);

  const pageProps = {
    tick,
    refresh,
    toast: notify,
    openSheet: setSheet,
    askConfirm,
  };

  return (
    <div id="appScreen" className="screen active">
      <Topbar
        school={school}
        page={page}
        goBack={() => navigateTo("dashboard")}
        openMenu={() => setDrawer(true)}
        sessions={sessions}
        activeSessionId={activeSession}
        onSwitchSession={switchSession}
      />
      <main className="page-content">
        <div key={page} className="page-slide">
          {page === "dashboard" && (
            <Dashboard setPage={navigateTo} school={school} />
          )}
          {page === "classes" && <ClassesPage {...pageProps} />}
          {page === "staff" && <StaffPage {...pageProps} />}
          {page === "fees" && <FeesPage {...pageProps} school={school} />}
          {page === "expenses" && <ExpensesPage {...pageProps} />}
          {page === "attendance" && (
            <AttendancePage tick={tick} refresh={refresh} toast={notify} />
          )}
          {page === "exams" && <ExamsPage {...pageProps} />}
          {page === "reports" && (
            <ReportsPage tick={tick} toast={notify} school={school} />
          )}
          {page === "holidays" && (
            <HolidaysPage {...pageProps} />
          )}
          {page === "settings" && (
            <SettingsPage
              school={school}
              updateSchool={updateSchool}
              toast={notify}
              logout={logout}
              sessions={sessions}
              activeSessionId={activeSession}
              onSwitchSession={switchSession}
              schoolId={school.id}
              refresh={refresh}
            />
          )}
        </div>
      </main>
      {drawer && (
        <SideDrawer
          page={page}
          setPage={(p) => {
            navigateTo(p);
            setDrawer(false);
          }}
          close={() => setDrawer(false)}
          logout={logout}
          school={school}
        />
      )}
      <SheetHost
        sheet={sheet}
        close={() => setSheet(null)}
        refresh={refresh}
        toast={notify}
        openSheet={setSheet}
        askConfirm={askConfirm}
      />
      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          onConfirm={() => {
            confirm.onConfirm();
            setConfirm(null);
          }}
          onCancel={() => setConfirm(null)}
        />
      )}
      <Toast message={toast} />
      <div id="printArea"></div>
    </div>
  );
}

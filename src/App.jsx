import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { App as CapApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { DB } from "./db.js";
import { checkLicense, ensureInstallDate } from "./utils/license.js";
import { runAutoBackup } from "./utils/autoBackup.js";
import { requestAppPermissions } from "./utils/permissions.js";
import { registerFCMToken } from "./utils/fcm.js";

import { AuthScreen, OnboardingWizard } from "./components/Auth.jsx";
import { ActivationPage } from "./pages/ActivationPage.jsx";
import { SubscriptionPage } from "./pages/SubscriptionPage.jsx";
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
  const [drawer, setDrawer] = useState(false);
  const [sheet, setSheet] = useState(null);
  const [toast, setToast] = useState("");
  const [tick, setTick] = useState(0);
  const [confirm, setConfirm] = useState(null);
  const [activeSession, setActiveSessionState] = useState(null);
  const [onboardingSchool, setOnboardingSchool] = useState(null);
  const [showSubscription, setShowSubscription] = useState(false);

  // Run license check synchronously so we never sit in "checking" state
  // Always call ensureInstallDate so the trial clock starts from first launch,
  // regardless of dev/prod — otherwise checkLicense() returns "trial_expired"
  // on a fresh install before the date is written.
  const isDev = import.meta.env.DEV;
  ensureInstallDate();
  const initialLicense = (() => {
    if (isDev) return { status: "trial", daysLeft: 15 };
    return checkLicense();
  })();
  const isLicenseBlocked =
    !isDev && (
      initialLicense.status === "trial_expired" ||
      initialLicense.status === "expired" ||
      initialLicense.status === "invalid"
    );

  const [licenseStatus, setLicenseStatus] = useState(isLicenseBlocked ? "invalid" : "ok");
  const [licenseReason, setLicenseReason] = useState(isLicenseBlocked ? initialLicense.status : "");

  const refresh = () => setTick((v) => v + 1);
  const toastTimer = useRef(null);
  const notify = (msg) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2000);
  };
  const askConfirm = (title, message, onConfirm, confirmLabel = "Delete") =>
    setConfirm({ title, message, onConfirm, confirmLabel });

  // ── Auto-login on launch ───────────────────────────────────────────
  useEffect(() => {
    // Migrate any pre-hash plaintext passwords on first run (async, non-blocking)
    DB.migratePasswords();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (licenseStatus !== "ok") return;
    const id = localStorage.getItem("lastSchoolId");
    const s = id ? DB.getSchools().find((x) => x.id === id) : null;
    if (s) loginSuccess(s);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Smooth page navigation
  function navigateTo(p) {
    if (p === page) return;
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

  // Listen for PDF download toasts fired from utils.js (outside React tree)
  useEffect(() => {
    const handler = (e) => notify(e.detail);
    window.addEventListener("app:toast", handler);
    return () => window.removeEventListener("app:toast", handler);
  }, []);

  // ── FCM notification tap handler ─────────────────────────────────────
  // Brings the app to the foreground and shows a toast when a push
  // notification is tapped — works whether the app is in the background
  // (notificationActionPerformed) or already in the foreground
  // (notificationReceived).
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let actionListener = null;
    let receiveListener = null;

    async function setupFCMListeners() {
      try {
        const { FirebaseMessaging } = await import("@capacitor-firebase/messaging");

        // Fired when user TAPS a notification (app in background or killed)
        actionListener = await FirebaseMessaging.addListener(
          "notificationActionPerformed",
          (event) => {
            const n = event.notification;
            const title = n?.title || "School Manager";
            const body  = n?.body  || "";
            // App is already open at this point (Android brought it to fg).
            // Just show a toast so the user knows what triggered the open.
            notify(body ? `${title}: ${body}` : title);
          }
        );

        // Fired when a notification arrives while the app is in the FOREGROUND
        receiveListener = await FirebaseMessaging.addListener(
          "notificationReceived",
          (event) => {
            const n = event.notification;
            const title = n?.title || "School Manager";
            const body  = n?.body  || "";
            notify(body ? `${title}: ${body}` : title);
          }
        );
      } catch (err) {
        // Plugin not available in browser dev mode — ignore silently
        console.debug("FCM listeners not set up:", err?.message);
      }
    }

    setupFCMListeners();

    return () => {
      actionListener?.remove?.();
      receiveListener?.remove?.();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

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
      activeId = s.id;
      DB.setActiveSession(s.id, s.id);
    }
    DB.setSchool(activeId);
    localStorage.setItem("lastSchoolId", s.id);
    setSchool(s);
    setActiveSessionState(activeId);
    setPage("dashboard"); // use setPage directly — navigateTo skips if already "dashboard"
    refresh();

    // Run auto-backup silently after login (once per day)
    setTimeout(() => runAutoBackup(), 3000);

    // Request all runtime permissions once (notifications + storage).
    // Pass registerFCMToken as callback — runs only after notification
    // permission is granted so the FCM token fetch is always permitted.
    setTimeout(() => requestAppPermissions(registerFCMToken), 1500);
  }

  function updateSchool(data) {
    DB.updateSchool(school.id, data);
    setSchool({ ...school, ...data });
    refresh();
  }

  // Convert the base64 logo to a blob: URL once.
  // Blob URLs are treated by Chromium as proper resources — they never
  // get corrupted on navigation the way inline data: strings do.
  const blobUrlRef = useRef("");
  const stableLogo = useMemo(() => {
    const raw = school?.logo || "";
    if (!raw) {
      if (blobUrlRef.current) { URL.revokeObjectURL(blobUrlRef.current); blobUrlRef.current = ""; }
      return "";
    }
    // If it's already a blob or non-base64 URL, use as-is
    if (!raw.startsWith("data:")) return raw;
    // Revoke old blob before creating a new one
    if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    const [header, b64] = raw.split(",");
    const mime = header.match(/:(.*?);/)?.[1] || "image/jpeg";
    const bytes = atob(b64);
    const arr = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
    const blob = new Blob([arr], { type: mime });
    blobUrlRef.current = URL.createObjectURL(blob);
    return blobUrlRef.current;
  }, [school?.logo]);  // eslint-disable-line react-hooks/exhaustive-deps

  // Must be declared before any conditional returns (Rules of Hooks)
  // In dev mode return the same mock as initialLicense so banners/progress bars
  // always render correctly during development without needing a real install date.
  const currentLicenseStatus = useMemo(
    () => (isDev ? { status: "trial", daysLeft: 15 } : checkLicense()),
    [tick] // eslint-disable-line react-hooks/exhaustive-deps
  );

  function logout(force = false) {
    if (!force) {
      askConfirm("Logout", "Are you sure you want to logout?", () => {
        localStorage.removeItem("lastSchoolId");
        DB.setSchool(null);
        setSchool(null);
        setActiveSessionState(null);
        setAuthView("start");
        setSheet(null);
      }, "Logout");
      return;
    }
    localStorage.removeItem("lastSchoolId");
    DB.setSchool(null);
    setSchool(null);
    setActiveSessionState(null);
    setAuthView("start");
    setSheet(null);
  }

  // ── Gate: show activation screen if license invalid ──────────────────
  if (licenseStatus === "invalid") {
    // Resolve the school that was last active so we can show its name
    const lastSchoolId = localStorage.getItem("lastSchoolId");
    const blockedSchool = lastSchoolId
      ? DB.getSchools().find((s) => s.id === lastSchoolId) || null
      : null;

    // Show SubscriptionPage as an overlay when user taps "View plans & pricing"
    if (showSubscription) {
      return (
        <SubscriptionPage
          school={blockedSchool}
          licenseStatus={initialLicense}
          onBack={() => setShowSubscription(false)}
        />
      );
    }
    return (
      <ActivationPage
        onSuccess={() => setLicenseStatus("ok")}
        reason={licenseReason}
        onGetLicense={() => setShowSubscription(true)}
        schoolName={blockedSchool?.name || null}
      />
    );
  }

  if (!school) {
    return (
      <AuthScreen
        view={authView}
        setView={setAuthView}
        onLogin={loginSuccess}
        onCreated={(s) => {
          loginSuccess(s);
          setOnboardingSchool(s);
        }}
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
      {/* Subscription page — full-screen overlay */}
      {showSubscription && (
        <SubscriptionPage
          school={school}
          licenseStatus={currentLicenseStatus}
          onBack={() => setShowSubscription(false)}
        />
      )}
      <Topbar
        school={school}
        logo={stableLogo}
        page={page}
        goBack={() => navigateTo("dashboard")}
        openMenu={() => setDrawer(true)}
        sessions={sessions}
        activeSessionId={activeSession}
        onSwitchSession={switchSession}
      />
      {/* Slot for FeesPage header — rendered here so it never scrolls */}
      {page === "fees" && <div id="fee-header-slot" />}
      <main className={`page-content${page === "fees" ? " page-content--fees" : ""}`}>
        {/* Dashboard stays mounted permanently — prevents logo re-decode corruption */}
        <div className={`page-slide${page === "dashboard" ? " page-active" : " page-hidden"}`}>
          <Dashboard setPage={navigateTo} school={school} logo={stableLogo} licenseStatus={currentLicenseStatus} openSubscription={() => setShowSubscription(true)} />
        </div>

        {page !== "dashboard" && (
          <div key={page} className="page-slide page-active">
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
                licenseStatus={currentLicenseStatus}
                onLicenseActivated={refresh}
                askConfirm={askConfirm}
                openSubscription={() => setShowSubscription(true)}
              />
            )}
          </div>
        )}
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
          licenseStatus={currentLicenseStatus}
          openSubscription={() => setShowSubscription(true)}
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
          confirmLabel={confirm.confirmLabel}
          onConfirm={() => {
            confirm.onConfirm();
            setConfirm(null);
          }}
          onCancel={() => setConfirm(null)}
        />
      )}
      <Toast message={toast} />
      <div id="printArea"></div>
      {/* Onboarding wizard — shown once after first school creation */}
      {onboardingSchool && (
        <OnboardingWizard
          school={onboardingSchool}
          onDone={() => setOnboardingSchool(null)}
        />
      )}
    </div>
  );
}

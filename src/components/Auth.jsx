import { useEffect, useState } from "react";
import { DB, hashPassword, verifyPassword } from "../db.js";
import { readImage } from "../utils.js";
import { haptic } from "../utils/haptics.js";
import { Input, Field, Select, ImageUpload } from "./UI.jsx";
import appLogo from "../assets/logo.png";

const TOTAL_STEPS = 3;

const QUESTIONS = [
  "What is your mother's maiden name?",
  "What was your first school's name?",
  "What is your favourite subject?",
  "What is your pet's name?",
  "What city were you born in?",
];

/* ─────────────────────────────────────────────
   ONBOARDING WIZARD
   Shown once after first school creation
───────────────────────────────────────────── */
function OnboardingWizard({ school, onDone }) {
  const [step, setStep] = useState(1); // 1=class, 2=students, 3=done
  const [className, setClassName] = useState("");
  const [section, setSection] = useState("A");
  const [students, setStudents] = useState([{ name: "", rollNo: "" }]);
  const [classId, setClassId] = useState(null);

  useEffect(() => {
    DB.setSchool(school.id);
  }, [school.id]);

  function addStudentRow() {
    setStudents((s) => [...s, { name: "", rollNo: "" }]);
  }

  function updateStudent(i, field, val) {
    setStudents((s) => s.map((r, i2) => i2 === i ? { ...r, [field]: val } : r));
  }

  function removeStudentRow(i) {
    haptic("light");
    setStudents((s) => s.filter((_, idx) => idx !== i));
  }

  function saveClass() {
    if (!className.trim()) return;
    const cls = DB.addClass({
      name: className.trim(),
      section: section.trim() || "A",
    });
    setClassId(cls.id);
    haptic("light");
    setStep(2);
  }

  function saveStudents() {
    if (!classId) { setStep(3); return; }
    students.filter((s) => s.name.trim()).forEach((s) => {
      DB.addStudent({ classId, name: s.name.trim(), rollNo: s.rollNo.trim() });
    });
    haptic("light");
    setStep(3);
  }

  const pct = Math.round(((step - 1) / TOTAL_STEPS) * 100);

  return (
    <div className="onboarding-overlay">
      <div className="onboarding-card">
        {/* Progress */}
        <div className="onboarding-progress-track">
          <div className="onboarding-progress-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="text-xs text-muted" style={{ textAlign: "right", marginBottom: 16 }}>
          Step {step} of {TOTAL_STEPS}
        </div>

        {step === 1 && (
          <>
            <div className="onboarding-icon">
              <img src={appLogo} alt="School Manager" style={{ width: 56, height: 56, objectFit: "contain", borderRadius: 14 }} />
            </div>
            <div className="onboarding-title">Welcome, {school.name}!</div>
            <div className="onboarding-sub">Let's set up your first class to get started.</div>
            <Input label="Class Name *" value={className} onChange={setClassName} placeholder="e.g. Class 1" />
            <Input label="Section" value={section} onChange={setSection} placeholder="e.g. A" />
            <button
              className="btn btn-primary"
              disabled={!className.trim()}
              onClick={saveClass}
            >
              Add Class →
            </button>
            <button className="btn btn-ghost mt-8" onClick={onDone}>
              Skip Setup
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <div className="onboarding-icon">👨‍🎓</div>
            <div className="onboarding-title">Add Students</div>
            <div className="onboarding-sub">Add a few students now or skip and add them later.</div>
            <div style={{ maxHeight: 260, overflowY: "auto", marginBottom: 12 }}>
              {students.map((s, i) => (
                <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-end", marginBottom: 8 }}>
                  <div style={{ flex: 2 }}>
                    <Input label={i === 0 ? "Student Name" : ""} value={s.name} onChange={(v) => updateStudent(i, "name", v)} placeholder="Full name" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <Input label={i === 0 ? "Roll No." : ""} value={s.rollNo} onChange={(v) => updateStudent(i, "rollNo", v)} placeholder="Roll" />
                  </div>
                  {students.length > 1 && (
                    <button
                      className="btn btn-danger btn-xs"
                      style={{ marginBottom: 6, flexShrink: 0 }}
                      onClick={() => removeStudentRow(i)}
                    >✕</button>
                  )}
                </div>
              ))}
            </div>
            <button className="btn btn-outline btn-sm" onClick={addStudentRow} style={{ marginBottom: 12 }}>
              + Add Another
            </button>
            <button className="btn btn-primary" onClick={saveStudents}>
              Save & Continue →
            </button>
            <button className="btn btn-ghost mt-8" onClick={() => setStep(3)}>
              Skip for Now
            </button>
          </>
        )}

        {step === 3 && (
          <>
            <div className="onboarding-icon" style={{ fontSize: 52 }}>🎉</div>
            <div className="onboarding-title">You're all set!</div>
            <div className="onboarding-sub">
              Your school is ready. Explore the modules from the dashboard.
            </div>
            <div className="onboarding-checklist">
              <div className="onboarding-check">✓ School profile created</div>
              <div className="onboarding-check">✓ First class added</div>
              {classId && <div className="onboarding-check">✓ Students added</div>}
            </div>
            <button className="btn btn-primary" onClick={onDone}>
              Go to Dashboard →
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export { OnboardingWizard };

/* ─────────────────────────────────────────────
   Inline error message component
───────────────────────────────────────────── */
function ErrorMsg({ msg }) {
  if (!msg) return null;
  return (
    <div className="auth-error-msg" role="alert">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v4M12 16h.01" />
      </svg>
      {msg}
    </div>
  );
}

/* ─────────────────────────────────────────────
   Success message component
───────────────────────────────────────────── */
function SuccessMsg({ msg }) {
  if (!msg) return null;
  return (
    <div className="auth-success-msg" role="status">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12" />
      </svg>
      {msg}
    </div>
  );
}

export function AuthScreen({ view, setView, onLogin, onCreated, toast }) {
  const [setup, setSetup] = useState({
    name: "",
    username: "",
    password: "",
    question: "",
    answer: "",
    logo: "",
  });
  const [setupErrors, setSetupErrors] = useState({});

  const [login, setLogin] = useState({ username: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [forgot, setForgot] = useState({
    answer: "",
    password: "",
    confirm: "",
  });
  const [forgotErrors, setForgotErrors] = useState({});
  const [forgotSuccess, setForgotSuccess] = useState("");

  const schools = DB.getSchools();

  // selectedSchoolId tracks which school the user has picked for login/forgot
  const [selectedSchoolId, setSelectedSchoolId] = useState(() => {
    return localStorage.getItem("lastSchoolId") || schools[0]?.id || "";
  });

  const selectedSchool = schools.find((s) => s.id === selectedSchoolId) || schools[0] || null;

  // Clear errors and reset credential fields when switching views or selected school
  useEffect(() => {
    setLoginError("");
    setSetupErrors({});
    setForgotErrors({});
    setForgotSuccess("");
    setLogin({ username: "", password: "" });
    setForgot({ answer: "", password: "", confirm: "" });
  }, [view, selectedSchoolId]);

  // Migrate any existing plaintext passwords to SHA-256 hashes on first run
  useEffect(() => {
    DB.migratePasswords();
  }, []);

  async function onLogo(e) {
    const logo = await readImage(e.target.files[0]);
    setSetup((d) => ({ ...d, logo }));
  }

  async function createSchool() {
    const errors = {};
    const username = setup.username.trim().toLowerCase();
    const answer = setup.answer.trim().toLowerCase();

    if (setup.name.trim().length < 3)
      errors.name = "School name must be at least 3 characters";
    if (!username)
      errors.username = "Username is required";
    else if (!/^[a-z0-9._-]{3,20}$/i.test(username))
      errors.username = "Username: 3–20 characters, letters or numbers only";
    if (!setup.password)
      errors.password = "Password is required";
    else if (setup.password.length < 4)
      errors.password = "Password must be at least 4 characters";
    if (!setup.question)
      errors.question = "Please choose a security question";
    if (!answer)
      errors.answer = "Security answer is required";
    else if (answer.length < 2)
      errors.answer = "Answer must be at least 2 characters";
    if (schools.some((s) => s.username.toLowerCase() === username))
      errors.username = "This username is already taken";

    setSetupErrors(errors);
    if (Object.keys(errors).length > 0) return;

    try {
      const hashedPassword = await hashPassword(setup.password);
      const s = DB.addSchool({
        name: setup.name.trim(),
        username,
        password: hashedPassword,
        securityQuestion: setup.question,
        securityAnswer: answer,
        logo: setup.logo || "",
      });
      haptic("medium");
      if (onCreated) onCreated(s);
      else onLogin(s);
    } catch (err) {
      setSetupErrors({ general: "Something went wrong. Please try again." });
    }
  }

  async function doLogin() {
    if (!login.username.trim()) { setLoginError("Username is required"); return; }
    if (!login.password)        { setLoginError("Password is required"); return; }

    setLoginError("");
    setLoginLoading(true);
    try {
      const username = login.username.trim().toLowerCase();

      // Find school by username match first
      const candidate = schools.find(
        (x) => x.id === selectedSchool?.id && x.username.toLowerCase() === username
      );

      if (!candidate) {
        setLoginError(`Username not found for ${selectedSchool?.name || "this school"}.`);
        haptic("light");
        return;
      }

      // Verify password — handles SHA-256, fallback (fb:...) and legacy hashes
      const { match, rehash } = await verifyPassword(login.password, candidate.password);

      if (!match) {
        setLoginError("Incorrect password. Please try again.");
        haptic("light");
        return;
      }

      // Upgrade fallback hash to SHA-256 silently if possible
      if (rehash) {
        DB.updateSchool(candidate.id, { password: rehash });
      }

      haptic("light");
      onLogin(candidate);
    } catch (err) {
      setLoginError("Something went wrong. Please try again.");
    } finally {
      setLoginLoading(false);
    }
  }

  async function resetPassword() {
    const errors = {};
    if (!forgot.answer.trim())
      errors.answer = "Please enter your security answer";
    else if (
      forgot.answer.trim().toLowerCase() !==
      (selectedSchool?.securityAnswer || "").toLowerCase().trim()
    )
      errors.answer = "That answer is incorrect. Please try again.";

    if (!forgot.password)
      errors.password = "New password is required";
    else if (forgot.password.length < 4)
      errors.password = "Password must be at least 4 characters";

    if (!errors.password && !forgot.confirm)
      errors.confirm = "Please confirm your new password";
    else if (!errors.password && forgot.password !== forgot.confirm)
      errors.confirm = "Passwords do not match";

    setForgotErrors(errors);
    setForgotSuccess("");
    if (Object.keys(errors).length > 0) return;

    if (!selectedSchool) {
      setForgotErrors({ general: "No school account found." });
      return;
    }

    try {
      const hashedPassword = await hashPassword(forgot.password);
      DB.updateSchool(selectedSchool.id, { password: hashedPassword });
      haptic("light");
      setForgotSuccess("Password reset successfully! Redirecting to login…");
      setTimeout(() => {
        setView("login");
        setForgot({ answer: "", password: "", confirm: "" });
      }, 1800);
    } catch (err) {
      setForgotErrors({ general: "Something went wrong. Please try again." });
    }
  }

  // Allow submitting login with Enter key
  function handleLoginKeyDown(e) {
    if (e.key === "Enter") doLogin();
  }

  // School picker — only rendered when multiple schools exist
  function SchoolPicker() {
    if (schools.length <= 1) return null;
    return (
      <div className="school-picker">
        <div className="school-picker-label">Select School</div>
        <div className="school-picker-list">
          {schools.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`school-picker-item${s.id === selectedSchoolId ? " active" : ""}`}
              onClick={() => { haptic("light"); setSelectedSchoolId(s.id); }}
            >
              {s.logo ? (
                <img src={s.logo} alt="" className="school-picker-logo" />
              ) : (
                <div className="school-picker-avatar">
                  {s.name.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="school-picker-name">{s.name}</span>
              {s.id === selectedSchoolId && (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: "auto", flexShrink: 0, color: "var(--primary)" }}>
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div id="loginScreen" className="screen active">

      <div className="login-logo">
        <img src={appLogo} alt="School Manager" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
      </div>
      <div className="login-title">School Manager</div>
      <div className="login-sub">Fully offline • Secure • Fast</div>

      {view === "start" && (
        <div className="login-card">
          <div className="login-card-title">Welcome</div>
          <div className="login-card-sub">Sign in or set up your school</div>
          <button
            className="btn btn-primary"
            onClick={() =>
              schools.length ? setView("login") : setView("setup")
            }
          >
            Login
          </button>
          <button
            className="btn btn-outline mt-12"
            onClick={() => setView("setup")}
          >
            Create New School
          </button>
        </div>
      )}

      {view === "setup" && (
        <div className="login-card">
          <ImageUpload
            image={setup.logo}
            label="School Logo"
            onChange={onLogo}
          />
          <div className="login-card-title">Create School</div>
          <div className="login-card-sub">One-time setup for your school</div>
          {setupErrors.general && <ErrorMsg msg={setupErrors.general} />}
          <div className="form-group">
            <label>School Name *</label>
            <input
              className={`form-control${setupErrors.name ? " input-error" : ""}`}
              type="text"
              value={setup.name}
              onChange={(e) => { setSetup({ ...setup, name: e.target.value }); setSetupErrors((p) => ({ ...p, name: "" })); }}
              placeholder="e.g. St. Mary's High School"
            />
            <ErrorMsg msg={setupErrors.name} />
          </div>
          <div className="form-group">
            <label>Admin Username *</label>
            <input
              className={`form-control${setupErrors.username ? " input-error" : ""}`}
              type="text"
              value={setup.username}
              onChange={(e) => { setSetup({ ...setup, username: e.target.value }); setSetupErrors((p) => ({ ...p, username: "" })); }}
              placeholder="e.g. admin"
            />
            <ErrorMsg msg={setupErrors.username} />
          </div>
          <div className="form-group">
            <label>Password *</label>
            <input
              className={`form-control${setupErrors.password ? " input-error" : ""}`}
              type="password"
              value={setup.password}
              onChange={(e) => { setSetup({ ...setup, password: e.target.value }); setSetupErrors((p) => ({ ...p, password: "" })); }}
              placeholder="Min 4 characters"
            />
            <ErrorMsg msg={setupErrors.password} />
          </div>
          <div className="form-group">
            <label>Security Question *</label>
            <Select
              value={setup.question}
              onChange={(v) => { setSetup({ ...setup, question: v }); setSetupErrors((p) => ({ ...p, question: "" })); }}
              options={[
                { value: "", label: "-- Choose a question --" },
                ...QUESTIONS.map((q) => ({ value: q, label: q })),
              ]}
            />
            <ErrorMsg msg={setupErrors.question} />
          </div>
          <div className="form-group">
            <label>Security Answer *</label>
            <input
              className={`form-control${setupErrors.answer ? " input-error" : ""}`}
              type="text"
              value={setup.answer}
              onChange={(e) => { setSetup({ ...setup, answer: e.target.value }); setSetupErrors((p) => ({ ...p, answer: "" })); }}
              placeholder="Your answer"
            />
            <ErrorMsg msg={setupErrors.answer} />
          </div>
          <button className="btn btn-primary" onClick={createSchool}>
            Create School &amp; Login
          </button>
          <button
            className="btn btn-ghost mt-12"
            onClick={() => setView("start")}
          >
            Back
          </button>
        </div>
      )}

      {view === "login" && (
        <div className="login-card">
          <SchoolPicker />
          <div className="login-card-title">
            {selectedSchool?.name || "School Manager"}
          </div>
          <div className="login-card-sub">
            Enter your credentials to continue
          </div>
          {loginError && <ErrorMsg msg={loginError} />}
          <div className="form-group">
            <label>Username</label>
            <input
              className={`form-control${loginError ? " input-error" : ""}`}
              type="text"
              value={login.username}
              onChange={(e) => { setLogin({ ...login, username: e.target.value }); setLoginError(""); }}
              onKeyDown={handleLoginKeyDown}
              placeholder="Username"
              autoComplete="username"
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              className={`form-control${loginError ? " input-error" : ""}`}
              type="password"
              value={login.password}
              onChange={(e) => { setLogin({ ...login, password: e.target.value }); setLoginError(""); }}
              onKeyDown={handleLoginKeyDown}
              placeholder="Password"
              autoComplete="current-password"
            />
          </div>
          <button className="btn btn-primary" onClick={doLogin} disabled={loginLoading}>
            {loginLoading ? "Logging in…" : "Login"}
          </button>
          <div className="text-center mt-12" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setView("forgot")}
            >
              Forgot Password?
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setView("setup")}
            >
              + New School
            </button>
          </div>
        </div>
      )}

      {view === "forgot" && (
        <div className="login-card">
          <div className="login-card-title">Reset Password</div>
          <div className="login-card-sub">Answer your security question</div>
          <SchoolPicker />
          {forgotErrors.general && <ErrorMsg msg={forgotErrors.general} />}
          {forgotSuccess && <SuccessMsg msg={forgotSuccess} />}
          {!selectedSchool && (
            <ErrorMsg msg="No school account found. Please create one first." />
          )}
          {selectedSchool && (
            <>
              <div className="card card-flat mb-8">
                <div className="text-xs text-muted mb-8">
                  SECURITY QUESTION{schools.length > 1 ? ` · ${selectedSchool.name.toUpperCase()}` : ""}
                </div>
                <div className="font-bold text-sm">
                  {selectedSchool.securityQuestion || "No question set"}
                </div>
              </div>
              <div className="form-group">
                <label>Your Answer</label>
                <input
                  className={`form-control${forgotErrors.answer ? " input-error" : ""}`}
                  type="text"
                  value={forgot.answer}
                  onChange={(e) => { setForgot({ ...forgot, answer: e.target.value }); setForgotErrors((p) => ({ ...p, answer: "" })); }}
                  placeholder="Your security answer"
                />
                <ErrorMsg msg={forgotErrors.answer} />
              </div>
              <div className="form-group">
                <label>New Password</label>
                <input
                  className={`form-control${forgotErrors.password ? " input-error" : ""}`}
                  type="password"
                  value={forgot.password}
                  onChange={(e) => { setForgot({ ...forgot, password: e.target.value }); setForgotErrors((p) => ({ ...p, password: "" })); }}
                  placeholder="Min 4 characters"
                />
                <ErrorMsg msg={forgotErrors.password} />
              </div>
              <div className="form-group">
                <label>Confirm Password</label>
                <input
                  className={`form-control${forgotErrors.confirm ? " input-error" : ""}`}
                  type="password"
                  value={forgot.confirm}
                  onChange={(e) => { setForgot({ ...forgot, confirm: e.target.value }); setForgotErrors((p) => ({ ...p, confirm: "" })); }}
                  placeholder="Repeat new password"
                />
                <ErrorMsg msg={forgotErrors.confirm} />
              </div>
              <button className="btn btn-primary" onClick={resetPassword} disabled={!!forgotSuccess}>
                Reset Password
              </button>
            </>
          )}
          <button
            className="btn btn-ghost mt-12"
            onClick={() => setView("login")}
          >
            Back to Login
          </button>
        </div>
      )}
    </div>
  );
}

import React, { useState } from "react";
import { DB } from "../db.js";
import { readImage } from "../utils.js";
import { haptic } from "../utils/haptics.js";
import { Input, Field, Select, ImageUpload } from "./UI.jsx";
import appLogo from "../assets/logo.png";

/* ─────────────────────────────────────────────
   ONBOARDING WIZARD
   Shown once after first school creation
───────────────────────────────────────────── */
function OnboardingWizard({ school, onDone }) {
  const [step, setStep] = useState(1); // 1=class, 2=students, 3=done
  const [className, setClassName] = useState("");
  const [section, setSection] = useState("A");
  const [students, setStudents] = useState([{ name: "", rollNo: "" }]);
  const [saving, setSaving] = useState(false);

  const TOTAL_STEPS = 3;

  function addStudentRow() {
    setStudents((s) => [...s, { name: "", rollNo: "" }]);
  }

  function updateStudent(i, field, val) {
    setStudents((s) => s.map((r, idx) => idx === i ? { ...r, [field]: val } : r));
  }

  function removeStudentRow(i) {
    haptic("light");
    setStudents((s) => s.filter((_, idx) => idx !== i));
  }

  function saveClass() {
    if (!className.trim()) return;
    DB.setSchool(school.id);
    const cls = DB.addClass({
      name: className.trim(),
      section: section.trim() || "A",
    });
    haptic("light");
    setStep(2);
    return cls;
  }

  function saveStudents() {
    DB.setSchool(school.id);
    const cls = DB.getClasses()[0];
    if (!cls) return setStep(3);
    students.filter((s) => s.name.trim()).forEach((s) => {
      DB.addStudent({ classId: cls.id, name: s.name.trim(), rollNo: s.rollNo.trim() });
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
              <div className="onboarding-check">✓ Students added</div>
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

export function AuthScreen({ view, setView, onLogin, toast }) {
  const [setup, setSetup] = useState({
    name: "",
    username: "",
    password: "",
    question: "",
    answer: "",
    logo: "",
  });
  const [login, setLogin] = useState({ username: "", password: "" });
  const [forgot, setForgot] = useState({
    answer: "",
    password: "",
    confirm: "",
  });
  const [onboardingSchool, setOnboardingSchool] = useState(null);
  const schools = DB.getSchools();
  const lastSchool =
    schools.find((s) => s.id === localStorage.getItem("lastSchoolId")) ||
    schools[0];

  async function onLogo(e) {
    const logo = await readImage(e.target.files[0]);
    setSetup((d) => ({ ...d, logo }));
  }

  function createSchool() {
    const username = setup.username.trim().toLowerCase();
    const answer = setup.answer.trim().toLowerCase();
    if (setup.name.trim().length < 3) return toast("Enter a valid school name");
    if (!/^[a-z0-9._-]{3,20}$/i.test(username))
      return toast("Username: 3–20 letters or numbers");
    if (setup.password.length < 4)
      return toast("Password must be at least 4 characters");
    if (!setup.question) return toast("Choose a security question");
    if (answer.length < 2) return toast("Enter a proper security answer");
    if (schools.some((s) => s.username.toLowerCase() === username))
      return toast("Username already exists");
    const s = DB.addSchool({
      name: setup.name.trim(),
      username,
      password: setup.password,
      securityQuestion: setup.question,
      securityAnswer: answer,
      logo: setup.logo || "",
    });
    haptic("medium");
    // Show onboarding wizard before navigating to dashboard
    setOnboardingSchool(s);
  }

  function doLogin() {
    const username = login.username.trim().toLowerCase();
    const s = DB.getSchools().find(
      (x) =>
        x.username.toLowerCase() === username && x.password === login.password,
    );
    if (!s) return toast("Wrong username or password");
    haptic("light");
    onLogin(s);
  }

  function resetPassword() {
    if (!lastSchool) return toast("No school found");
    if (
      forgot.answer.trim().toLowerCase() !==
      (lastSchool.securityAnswer || "").toLowerCase().trim()
    )
      return toast("Wrong answer");
    if (forgot.password.length < 4)
      return toast("Password must be at least 4 characters");
    if (forgot.password !== forgot.confirm)
      return toast("Passwords do not match");
    DB.updateSchool(lastSchool.id, { password: forgot.password });
    haptic("light");
    toast("Password reset — please login");
    setView("login");
  }

  const QUESTIONS = [
    "What is your mother's maiden name?",
    "What was your first school's name?",
    "What is your favourite subject?",
    "What is your pet's name?",
    "What city were you born in?",
  ];

  return (
    <div id="loginScreen" className="screen active">
      {/* Onboarding wizard — shown after first school creation */}
      {onboardingSchool && (
        <OnboardingWizard
          school={onboardingSchool}
          onDone={() => {
            setOnboardingSchool(null);
            onLogin(onboardingSchool);
          }}
        />
      )}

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
          <Input
            label="School Name *"
            value={setup.name}
            onChange={(v) => setSetup({ ...setup, name: v })}
            placeholder="e.g. St. Mary's High School"
          />
          <Input
            label="Admin Username *"
            value={setup.username}
            onChange={(v) => setSetup({ ...setup, username: v })}
            placeholder="e.g. admin"
          />
          <Input
            label="Password *"
            type="password"
            value={setup.password}
            onChange={(v) => setSetup({ ...setup, password: v })}
            placeholder="Min 4 characters"
          />
          <Field label="Security Question *">
            <Select
              value={setup.question}
              onChange={(v) => setSetup({ ...setup, question: v })}
              options={[
                { value: "", label: "-- Choose a question --" },
                ...QUESTIONS.map((q) => ({ value: q, label: q })),
              ]}
            />
          </Field>
          <Input
            label="Security Answer *"
            value={setup.answer}
            onChange={(v) => setSetup({ ...setup, answer: v })}
            placeholder="Your answer"
          />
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
          <div className="login-card-title">
            {lastSchool?.name || "School Manager"}
          </div>
          <div className="login-card-sub">
            Enter your credentials to continue
          </div>
          <Input
            label="Username"
            value={login.username}
            onChange={(v) => setLogin({ ...login, username: v })}
            placeholder="Username"
          />
          <Input
            label="Password"
            type="password"
            value={login.password}
            onChange={(v) => setLogin({ ...login, password: v })}
            placeholder="Password"
          />
          <button className="btn btn-primary" onClick={doLogin}>
            Login
          </button>
          <div className="text-center mt-12">
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setView("forgot")}
            >
              Forgot Password?
            </button>
          </div>
        </div>
      )}

      {view === "forgot" && (
        <div className="login-card">
          <div className="login-card-title">Reset Password</div>
          <div className="login-card-sub">Answer your security question</div>
          <div className="card card-flat mb-8">
            <div className="text-xs text-muted mb-8">SECURITY QUESTION</div>
            <div className="font-bold text-sm">
              {lastSchool?.securityQuestion || "No question set"}
            </div>
          </div>
          <Input
            label="Your Answer"
            value={forgot.answer}
            onChange={(v) => setForgot({ ...forgot, answer: v })}
          />
          <Input
            label="New Password"
            type="password"
            value={forgot.password}
            onChange={(v) => setForgot({ ...forgot, password: v })}
          />
          <Input
            label="Confirm Password"
            type="password"
            value={forgot.confirm}
            onChange={(v) => setForgot({ ...forgot, confirm: v })}
          />
          <button className="btn btn-primary" onClick={resetPassword}>
            Reset Password
          </button>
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

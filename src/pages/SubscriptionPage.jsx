import React, { useState, useCallback, useEffect } from "react";
import emailjs from "@emailjs/browser";
import { haptic } from "../utils/haptics.js";
import appLogo from "../assets/logo.png";

const EMAILJS_SERVICE_ID    = import.meta.env.VITE_EMAILJS_SERVICE_ID    ?? "";
const EMAILJS_PURCHASE_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_PURCHASE_TEMPLATE_ID ?? "";
const EMAILJS_PUBLIC_KEY    = import.meta.env.VITE_EMAILJS_PUBLIC_KEY    ?? "";

// EmailJS v4+ requires init() before send()
emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });

const PLANS = [
  {
    id:       "monthly",
    label:    "Monthly",
    price:    "₹999",
    period:   "/ month",
    desc:     "Great for trying out all features",
    highlight: false,
  },
  {
    id:        "quarterly",
    label:     "Quarterly",
    price:     "₹2,699",
    period:    "/ 3 months",
    desc:      "Save ₹298 vs monthly",
    highlight: false,
  },
  {
    id:        "annual",
    label:     "Annual",
    price:     "₹9,999",
    period:    "/ year",
    desc:      "Best value — save ₹1,989",
    highlight: true,
  },
  {
    id:       "lifetime",
    label:    "Lifetime",
    price:    "₹29,999",
    period:   "one-time",
    desc:     "Pay once, use forever",
    highlight: false,
  },
  {
    id:       "custom",
    label:    "Custom / Enterprise",
    price:    "Contact Us",
    period:   "",
    desc:     "Special requirements? Let us know",
    highlight: false,
  },
];

const EMPTY_FORM = {
  schoolName:  "",
  adminName:   "",
  email:       "",
  phone:       "",
  extraNeeds:  "",
};

/**
 * SubscriptionPage
 *
 * Props:
 *   school        — current school object (for auto-fill)
 *   licenseStatus — current license status (for contextual messaging)
 *   onBack        — callback to go back to the previous screen
 */
export function SubscriptionPage({ school, licenseStatus, onBack }) {
  const [selectedPlan, setSelectedPlan] = useState("annual");
  const [form, setForm]                 = useState(EMPTY_FORM);
  const [status, setStatus]             = useState("idle"); // idle | sending | success | error
  const [errorMsg, setErrorMsg]         = useState("");
  const [step, setStep]                 = useState("plans"); // plans | form

  // Auto-fill from school prop whenever it changes or page mounts
  useEffect(() => {
    if (!school) return;
    setForm((prev) => ({
      ...prev,
      schoolName: school.name?.trim()      || prev.schoolName,
      adminName:  school.adminName?.trim() || school.username?.trim() || prev.adminName,
    }));
  }, [school]);

  const activePlan = PLANS.find((p) => p.id === selectedPlan);
  const isCustom   = selectedPlan === "custom";
  const isRenewal  = licenseStatus?.status === "expiring" || licenseStatus?.status === "expired";

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrorMsg("");
  }, []);

  function handleSelectPlan(id) {
    haptic("light");
    setSelectedPlan(id);
  }

  function handleProceed() {
    haptic("light");
    setStep("form");
  }

  function handleBack() {
    haptic("light");
    if (step === "form") {
      setStep("plans");
      setStatus("idle");
      setErrorMsg("");
    } else {
      onBack?.();
    }
  }

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();

      if (!form.schoolName.trim()) {
        setErrorMsg("School name is required.");
        return;
      }
      if (!form.phone.trim() && !form.email.trim()) {
        setErrorMsg("Please provide at least a phone number or email so we can reach you.");
        return;
      }

      if (!EMAILJS_SERVICE_ID || !EMAILJS_PURCHASE_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY) {
        setStatus("error");
        setErrorMsg(
          "Email service not configured. Please email us directly at schoolmanagersupport@gmail.com"
        );
        return;
      }

      setStatus("sending");
      setErrorMsg("");

      try {
        await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_PURCHASE_TEMPLATE_ID, {
          school_name:   form.schoolName.trim(),
          admin_name:    form.adminName.trim() || "—",
          email:         form.email.trim()     || "—",
          phone:         form.phone.trim()     || "—",
          plan:          activePlan?.label     || selectedPlan,
          plan_price:    activePlan
                           ? `${activePlan.price}${activePlan.period ? " " + activePlan.period : ""}`
                           : "Custom",
          request_type:  isRenewal ? "Renewal" : "New Purchase",
          extra_needs:   form.extraNeeds.trim() || "—",
          submitted_at:  new Date().toLocaleString("en-IN"),
        });

        haptic("medium");
        setStatus("success");
      } catch (err) {
        setStatus("error");
        const msg    = (err?.text || err?.message || "").toLowerCase();
        const code   = err?.status;
        if (
          code === 400 ||
          msg.includes("service") ||
          msg.includes("template") ||
          msg.includes("key")
        ) {
          setErrorMsg(
            `Config error (${code || ""}): ${err?.text || err?.message || "Check your EmailJS service/template IDs"}`
          );
        } else if (msg.includes("network") || msg.includes("fetch")) {
          setErrorMsg("Network error. Please check your internet connection and try again.");
        } else {
          setErrorMsg(
            `Failed to send (${code || "unknown"}): ${err?.text || err?.message || "Unknown error"}`
          );
        }
      }
    },
    [form, selectedPlan, activePlan, isRenewal]
  );

  // ── Success screen ─────────────────────────────────────────────────────────
  if (status === "success") {
    return (
      <div className="subs-screen">
        <div className="subs-header">
          <button className="subs-back-btn" onClick={onBack} aria-label="Close">
            ✕
          </button>
          <span className="subs-header-title">Request Sent</span>
          <span />
        </div>

        <div className="subs-success-wrap">
          <div className="subs-success-icon">✅</div>
          <div className="subs-success-title">We've received your request!</div>
          <div className="subs-success-sub">
            We'll send your license key to{" "}
            <strong>
              {form.email.trim() || form.phone.trim() || form.schoolName}
            </strong>{" "}
            shortly.
          </div>
          <div className="subs-success-plan">
            Plan selected:{" "}
            <strong>
              {activePlan?.label} — {activePlan?.price}
              {activePlan?.period ? " " + activePlan.period : ""}
            </strong>
          </div>
          <button className="btn btn-primary subs-done-btn" onClick={onBack}>
            Done
          </button>
          <p className="subs-note">
            Questions? Email us at{" "}
            <a
              href="mailto:schoolmanagersupport@gmail.com"
              style={{ color: "var(--primary)", textDecoration: "underline" }}
            >
              schoolmanagersupport@gmail.com
            </a>
          </p>
        </div>
      </div>
    );
  }

  // ── Form step ──────────────────────────────────────────────────────────────
  if (step === "form") {
    return (
      <div className="subs-screen">
        <div className="subs-header">
          <button className="subs-back-btn" onClick={handleBack} aria-label="Go back">
            ←
          </button>
          <span className="subs-header-title">Your Details</span>
          <span />
        </div>

        <div className="subs-scroll">
          {/* Selected plan summary pill */}
          <div className="subs-selected-pill">
            <span className="subs-selected-pill-label">
              {activePlan?.label}
            </span>
            <span className="subs-selected-pill-price">
              {activePlan?.price}
              {activePlan?.period ? " " + activePlan.period : ""}
            </span>
            <button
              className="subs-selected-pill-change"
              onClick={() => setStep("plans")}
            >
              Change
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className="subs-form">
            <div className="subs-form-group">
              <label className="subs-label">School Name *</label>
              <input
                className="form-control"
                type="text"
                name="schoolName"
                value={form.schoolName}
                onChange={handleChange}
                placeholder="Your school name"
                autoComplete="organization"
                required
              />
            </div>

            <div className="subs-form-group">
              <label className="subs-label">Admin Name</label>
              <input
                className="form-control"
                type="text"
                name="adminName"
                value={form.adminName}
                onChange={handleChange}
                placeholder="Your name"
                autoComplete="name"
              />
            </div>

            <div className="subs-form-group">
              <label className="subs-label">Phone Number *</label>
              <input
                className="form-control"
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                autoComplete="tel"
              />
            </div>

            <div className="subs-form-group">
              <label className="subs-label">Email Address</label>
              <input
                className="form-control"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="your@email.com"
                autoComplete="email"
              />
            </div>

            {isCustom && (
              <div className="subs-form-group">
                <label className="subs-label">Describe your requirements *</label>
                <textarea
                  className="form-control"
                  name="extraNeeds"
                  value={form.extraNeeds}
                  onChange={handleChange}
                  placeholder="Tell us about your school size, special needs, or anything else…"
                  rows={4}
                  style={{ resize: "vertical", minHeight: 90 }}
                />
              </div>
            )}

            {!isCustom && (
              <div className="subs-form-group">
                <label className="subs-label">
                  Any special requirements? <span className="subs-optional">(optional)</span>
                </label>
                <textarea
                  className="form-control"
                  name="extraNeeds"
                  value={form.extraNeeds}
                  onChange={handleChange}
                  placeholder="e.g. multi-branch school, bulk discount, etc."
                  rows={3}
                  style={{ resize: "vertical", minHeight: 72 }}
                />
              </div>
            )}

            {errorMsg && (
              <div className="activation-error" style={{ marginBottom: 12 }}>
                {errorMsg}
                {status === "error" && (
                  <div style={{ marginTop: 6, fontSize: 12 }}>
                    Or email us:{" "}
                    <a
                      href="mailto:schoolmanagersupport@gmail.com"
                      style={{ color: "var(--primary)", textDecoration: "underline" }}
                    >
                      schoolmanagersupport@gmail.com
                    </a>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary subs-submit-btn"
              disabled={status === "sending"}
            >
              {status === "sending" ? "Sending…" : "Submit Request →"}
            </button>

            <p className="subs-note">
              We'll contact you with your license key within 24 hours.
            </p>
          </form>
        </div>
      </div>
    );
  }

  // ── Plans step (default) ───────────────────────────────────────────────────
  return (
    <div className="subs-screen">
      <div className="subs-header">
        <button className="subs-back-btn" onClick={handleBack} aria-label="Go back">
          ←
        </button>
        <span className="subs-header-title">
          {isRenewal ? "Renew Your Plan" : "Choose a Plan"}
        </span>
        <span />
      </div>

      <div className="subs-scroll">
        <div className="subs-top-logo">
          <img src={appLogo} alt="School Manager" />
        </div>
        <div className="subs-tagline">School Manager</div>
        <div className="subs-sub-tagline">Select the plan that works for your school</div>

        <div className="subs-plans-list">
          {PLANS.map((plan) => {
            const isSelected = selectedPlan === plan.id;
            return (
              <button
                key={plan.id}
                className={`subs-plan-card${isSelected ? " selected" : ""}${plan.highlight ? " best-value" : ""}`}
                onClick={() => handleSelectPlan(plan.id)}
                aria-pressed={isSelected}
              >
                {plan.highlight && (
                  <span className="subs-plan-badge">Most Popular</span>
                )}
                <div className="subs-plan-left">
                  <div className="subs-plan-radio">
                    <span className={`subs-radio-dot${isSelected ? " checked" : ""}`} />
                  </div>
                  <div className="subs-plan-info">
                    <div className="subs-plan-name">{plan.label}</div>
                    <div className="subs-plan-desc">{plan.desc}</div>
                  </div>
                </div>
                <div className="subs-plan-price-wrap">
                  <span className="subs-plan-price">{plan.price}</span>
                  {plan.period && (
                    <span className="subs-plan-period">{plan.period}</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <button
          className="btn btn-primary subs-proceed-btn"
          onClick={handleProceed}
        >
          Proceed with {activePlan?.label} →
        </button>

        <p className="subs-note">
          After submitting, we'll email or call you with your license key within 24 hours.
        </p>
      </div>
    </div>
  );
}

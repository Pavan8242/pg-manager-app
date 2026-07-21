import React, { useState } from "react";
import { haptic } from "../../utils/haptics.js";
import { activateLicense } from "../../utils/license.js";
import { ACTIVATION_URL } from "../../constants.js";

export function LicenseCard({ licenseStatus, onActivated, toast, openSubscription }) {
  const [key,     setKey]     = useState("");
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  if (!licenseStatus) return null;

  const { status, daysLeft, payload } = licenseStatus;

  const noActivePlan = status === "trial" || status === "trial_expiring" || status === "invalid";
  const nearExpiry   = (status === "expiring" || status === "valid") && (daysLeft ?? Infinity) <= 10;
  const showInput    = noActivePlan || nearExpiry;

  let planLabel, barPct, barColor, statusLine;

  if (status === "trial" || status === "trial_expiring") {
    const total = 15;
    const used  = total - (daysLeft ?? 0);
    barPct      = Math.min(100, Math.round((used / total) * 100));
    barColor    = status === "trial_expiring" ? "#e65100" : "#1565c0";
    planLabel   = "Free Trial";
    statusLine  = daysLeft === 1 ? "1 day left" : `${daysLeft} days left`;
  } else if (status === "valid" || status === "expiring") {
    const plan  = payload?.plan || "annual";
    const total = plan === "monthly" ? 30 : plan === "quarterly" ? 90 : 365;
    const act   = payload?.activatedAt ? new Date(payload.activatedAt) : null;
    const used  = act ? Math.floor((new Date() - act) / 86400000) : total - (daysLeft ?? total);
    barPct      = Math.min(100, Math.round((used / total) * 100));
    barColor    = status === "expiring" ? "#e65100" : "#2e7d32";
    planLabel   = plan.charAt(0).toUpperCase() + plan.slice(1) + " Plan";
    statusLine  = daysLeft === 1 ? "1 day left" : `${daysLeft} days left`;
  } else {
    planLabel  = "No Active Plan";
    barPct     = 0;
    barColor   = "#bdbdbd";
    statusLine = "Enter a key to activate";
  }

  const isUrgent = status === "trial_expiring" || status === "expiring" || nearExpiry;

  function handleKeyInput(val) {
    const raw   = val.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 16);
    const parts = raw.match(/.{1,4}/g) || [];
    setKey(parts.join("-"));
    setError("");
  }

  async function handleActivate() {
    const cleaned = key.replace(/\s/g, "");
    if (cleaned.length < 19) {
      setError("Please enter a complete key (XXXX-XXXX-XXXX-XXXX)");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await activateLicense(cleaned, ACTIVATION_URL);
      if (result.success) {
        setKey("");
        toast("✓ License activated successfully!");
        haptic("light");
        onActivated();
      } else {
        setError(result.error || "Activation failed. Please try again.");
      }
    } catch {
      setError("Could not connect. Please check your internet connection.");
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !loading) handleActivate();
  }

  return (
    <div className={`card settings-license-card${isUrgent ? " urgent" : ""}`}>
      <div className="text-xs text-muted mb-8">SUBSCRIPTION</div>

      <div className="settings-license-top">
        <span className="settings-license-label">{planLabel}</span>
        <span className={`settings-license-days${isUrgent ? " urgent" : ""}`}>{statusLine}</span>
      </div>

      <div className="settings-license-track">
        <div className="settings-license-fill" style={{ width: `${barPct}%`, background: barColor }} />
      </div>

      {showInput && (
        <div className="settings-license-input-wrap">
          <div className="text-xs text-muted" style={{ marginBottom: 6, lineHeight: 1.5 }}>
            {nearExpiry
              ? "⚠️ Your plan expires soon. Enter a new key to renew."
              : status === "trial" || status === "trial_expiring"
                ? "Enter a license key to activate a plan."
                : "Enter your license key to activate."}
          </div>
          <input
            className={`form-control activation-key-input${error ? " input-error" : ""}`}
            type="text"
            placeholder="XXXX-XXXX-XXXX-XXXX"
            value={key}
            onChange={(e) => handleKeyInput(e.target.value)}
            onKeyDown={handleKeyDown}
            autoCapitalize="characters"
            spellCheck={false}
            disabled={loading}
            maxLength={19}
            style={{ marginBottom: 8 }}
          />
          {error && <div className="activation-error" style={{ marginBottom: 8 }}>{error}</div>}
          <button className="btn btn-primary" style={{ width: "100%" }}
            onClick={handleActivate}
            disabled={loading || key.replace(/[^A-Za-z0-9]/g, "").length < 16}>
            {loading ? "Activating…" : "Activate Key"}
          </button>
          <p className="activation-help" style={{ marginTop: 10, marginBottom: 0, fontSize: 12 }}>
            Need a key?{" "}
            <button
              className="btn-link"
              onClick={() => openSubscription?.()}
              style={{ color: "var(--primary)", textDecoration: "underline", background: "none", border: "none", padding: 0, cursor: "pointer", fontSize: "inherit" }}
            >
              View plans &amp; pricing
            </button>
          </p>
        </div>
      )}
    </div>
  );
}

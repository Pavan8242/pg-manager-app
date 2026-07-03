import React, { useState } from "react";
import { activateLicense } from "../utils/license.js";
import { ACTIVATION_URL } from "../constants.js";
import appLogo from "../assets/logo.png";

/**
 * ActivationPage
 * Shown when:
 *   - 15-day free trial has ended (reason = "trial_expired")
 *   - License has expired (reason = "expired")
 *   - Token is corrupt/missing (reason = "invalid")
 */
export function ActivationPage({ onSuccess, reason }) {
  const [key, setKey]         = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  const isRenewal = reason === "expired";
  const subtitle  = isRenewal
    ? "Your license has expired. Enter your new key to continue."
    : "Your 15-day free trial has ended. Enter your license key to continue.";

  // Format input as XXXX-XXXX-XXXX-XXXX automatically
  function handleKeyInput(val) {
    const raw = val.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 16);
    const parts = raw.match(/.{1,4}/g) || [];
    setKey(parts.join("-"));
    setError("");
  }

  async function handleActivate() {
    const cleaned = key.replace(/\s/g, "");
    if (cleaned.length < 19) {
      setError("Please enter a complete license key (XXXX-XXXX-XXXX-XXXX)");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await activateLicense(cleaned, ACTIVATION_URL);
      if (result.success) {
        onSuccess();
      } else {
        setError(result.error || "Activation failed. Please try again.");
      }
    } catch {
      setError("Could not connect to server. Please check your internet connection.");
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !loading) handleActivate();
  }

  return (
    <div className="activation-screen">
      <div className="activation-card">
        {/* Logo */}
        <div className="activation-logo">
          <img src={appLogo} alt="School Manager" />
        </div>
        <h1 className="activation-title">School Manager</h1>
        <p className="activation-subtitle">{subtitle}</p>

        {/* Key input */}
        <div className="form-group" style={{ marginTop: 28 }}>
          <label className="form-label">License Key</label>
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
          />
          {error && <div className="activation-error">{error}</div>}
        </div>

        {/* Activate button */}
        <button
          className="btn btn-primary"
          style={{ marginTop: 20 }}
          onClick={handleActivate}
          disabled={loading || key.replace(/[^A-Za-z0-9]/g, "").length < 16}
        >
          {loading ? "Activating…" : "Activate"}
        </button>

        {/* Help */}
        <p className="activation-help">
          Need a license key? Contact us on{" "}
          <a href={`https://wa.me/917981673320?text=${encodeURIComponent("Hi, I'd like to purchase a license for School Manager app.")}`} target="_blank" rel="noreferrer">
            WhatsApp
          </a>
        </p>

        <p className="activation-note">
          Internet is required only for this one-time activation.
          After activation, the app works fully offline.
        </p>
      </div>
    </div>
  );
}

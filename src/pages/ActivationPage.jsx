import React, { useState, useRef } from "react";
import { activateLicense } from "../utils/license.js";
import { ACTIVATION_URL } from "../constants.js";
import appLogo from "../assets/logo.png";

// Valid characters in a license key (no 0/O/I/1 to avoid confusion)
const VALID_CHARS = /^[A-Za-z0-9]$/;
const VALID_CHARS_PATTERN = /[^A-Za-z0-9]/g;

/**
 * ActivationPage
 * Shown when:
 *   - 15-day free trial has ended (reason = "trial_expired")
 *   - License has expired (reason = "expired")
 *   - Token is corrupt/missing (reason = "invalid")
 */
export function ActivationPage({ onSuccess, reason, onGetLicense }) {
  const [key, setKey]         = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const [touched, setTouched] = useState(false);
  const inputRef = useRef(null);

  const isRenewal = reason === "expired";
  const subtitle  = isRenewal
    ? "Your license has expired. Enter your new key to continue."
    : "Your 15-day free trial has ended. Enter your license key to continue.";

  // Strip and count only alphanumeric chars
  const rawChars   = key.replace(VALID_CHARS_PATTERN, "");
  const charCount  = rawChars.length;
  const isComplete = charCount === 16;

  // Which of the 4 groups are fully typed (for progress dots)
  const groupsDone = Math.floor(charCount / 4);

  // Inline validation message (shown only after user has started typing)
  function getInlineHint() {
    if (!touched || charCount === 0) return null;
    if (charCount < 16) {
      const remaining = 16 - charCount;
      return `${remaining} character${remaining === 1 ? "" : "s"} remaining`;
    }
    return null; // complete — no hint needed
  }

  // Format raw alphanumeric string into XXXX-XXXX-XXXX-XXXX
  function formatKey(raw) {
    const parts = raw.match(/.{1,4}/g) || [];
    return parts.join("-");
  }

  // Handle typed input — auto-format, block invalid chars
  function handleKeyInput(val) {
    setTouched(true);
    setError("");

    // Strip everything non-alphanumeric, cap at 16 chars
    const raw = val.replace(VALID_CHARS_PATTERN, "").toUpperCase().slice(0, 16);
    setKey(formatKey(raw));
  }

  // Handle paste — clean up pasted keys regardless of format
  function handlePaste(e) {
    e.preventDefault();
    setTouched(true);
    setError("");

    const pasted = e.clipboardData.getData("text") || "";
    // Accept keys like "ABCD-EFGH-IJKL-MNPQ", "abcdefghijklmnpq",
    // "ABCD EFGH IJKL MNPQ", etc.
    const raw = pasted.replace(VALID_CHARS_PATTERN, "").toUpperCase().slice(0, 16);

    if (raw.length === 0) {
      setError("Clipboard doesn't contain a valid license key.");
      return;
    }

    setKey(formatKey(raw));

    // If it pasted a complete key, move focus to button
    if (raw.length === 16) {
      setTimeout(() => inputRef.current?.blur(), 50);
    }
  }

  // Validate and submit
  async function handleActivate() {
    setTouched(true);

    if (charCount === 0) {
      setError("Please enter your license key.");
      return;
    }
    if (charCount < 16) {
      setError(`Key is incomplete — ${16 - charCount} character${16 - charCount === 1 ? "" : "s"} missing.`);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await activateLicense(key, ACTIVATION_URL);
      if (result.success) {
        onSuccess();
      } else {
        // Map server error messages to user-friendly text
        const msg = result.error || "";
        if (msg.toLowerCase().includes("invalid license key") || msg.toLowerCase().includes("not found")) {
          setError("This license key doesn't exist. Check the key and try again.");
        } else if (msg.toLowerCase().includes("already activated") || msg.toLowerCase().includes("another device")) {
          setError("This key is already activated on another device. Contact support on WhatsApp.");
        } else if (msg.toLowerCase().includes("expired")) {
          setError("This license key has expired. Please purchase a new key.");
        } else {
          setError(msg || "Activation failed. Please try again.");
        }
      }
    } catch {
      setError("Could not connect to the server. Check your internet connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !loading) handleActivate();
  }

  // Determine input state class
  const inputClass = [
    "form-control activation-key-input",
    error                        ? "input-error"    : "",
    isComplete && !error         ? "input-success"  : "",
  ].filter(Boolean).join(" ");

  const hint = getInlineHint();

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
        <div className="form-group activation-input-group" style={{ marginTop: 28 }}>
          <label className="form-label">License Key</label>

          <div className="activation-input-wrap">
            <input
              ref={inputRef}
              className={inputClass}
              type="text"
              inputMode="text"
              placeholder="XXXX-XXXX-XXXX-XXXX"
              value={key}
              onChange={(e) => handleKeyInput(e.target.value)}
              onPaste={handlePaste}
              onKeyDown={handleKeyDown}
              onBlur={() => setTouched(true)}
              autoCapitalize="characters"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              disabled={loading}
              maxLength={19}
              aria-label="License key input"
              aria-describedby="key-hint key-error"
            />
            {/* Tick icon when complete */}
            {isComplete && !error && (
              <span className="activation-input-tick" aria-hidden="true">✓</span>
            )}
          </div>

          {/* Progress dots — 4 segments */}
          <div className="activation-progress" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={`activation-dot${i < groupsDone ? " filled" : ""}${i === groupsDone && charCount % 4 > 0 ? " partial" : ""}`}
              />
            ))}
          </div>

          {/* Hint (remaining chars) */}
          {hint && !error && (
            <div id="key-hint" className="activation-hint">{hint}</div>
          )}

          {/* Error message */}
          {error && (
            <div id="key-error" className="activation-error" role="alert">{error}</div>
          )}
        </div>

        {/* Activate button */}
        <button
          className="btn btn-primary activation-btn"
          style={{ marginTop: 20 }}
          onClick={handleActivate}
          disabled={loading || !isComplete}
          aria-busy={loading}
        >
          {loading ? (
            <>
              <span className="activation-spinner" aria-hidden="true" />
              Verifying…
            </>
          ) : "Activate"}
        </button>

        {/* Help */}
        <p className="activation-help">
          Need a license key?{" "}
          {onGetLicense ? (
            <button
              className="btn-link"
              onClick={onGetLicense}
              style={{ color: "var(--primary)", textDecoration: "underline", background: "none", border: "none", padding: 0, cursor: "pointer", fontSize: "inherit" }}
            >
              View plans &amp; pricing
            </button>
          ) : (
            <a href="mailto:schoolmanagersupport@gmail.com" style={{ color: "var(--primary)", textDecoration: "underline" }}>
              Contact us
            </a>
          )}
        </p>

        <p className="activation-note">
          Internet is required only for this one-time activation.
          After activation, the app works fully offline.
        </p>
      </div>
    </div>
  );
}

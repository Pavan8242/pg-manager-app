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
export function ActivationPage({ onSuccess, reason, onGetLicense, schoolName }) {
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
        <h1 className="activation-title">{schoolName || "School Manager"}</h1>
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

        {/* WhatsApp contact button */}
        <a
          href={`https://wa.me/917981673320?text=${encodeURIComponent(
            isRenewal
              ? "Hi, I need to renew my School Manager license. Please share the plans and pricing."
              : "Hi, I need a license key for School Manager. Please share the plans and pricing."
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-outline activation-btn"
          style={{ marginTop: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, textDecoration: "none" }}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="#25D366" aria-hidden="true">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
            <path d="M12 0C5.373 0 0 5.373 0 12c0 2.124.558 4.118 1.533 5.845L.057 23.426a.75.75 0 0 0 .918.919l5.632-1.476A11.944 11.944 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.907 0-3.686-.5-5.233-1.376l-.374-.217-3.882 1.018 1.034-3.773-.235-.386A9.956 9.956 0 0 1 2 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/>
          </svg>
          Contact us on WhatsApp
        </a>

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

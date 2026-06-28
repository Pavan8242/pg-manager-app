import React, { useState, useCallback } from "react";
import emailjs from "@emailjs/browser";

const EMAILJS_SERVICE_ID  = import.meta.env.VITE_EMAILJS_SERVICE_ID  ?? "";
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID ?? "";
const EMAILJS_PUBLIC_KEY  = import.meta.env.VITE_EMAILJS_PUBLIC_KEY  ?? "";

// EmailJS v4+ requires init() before send()
emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });

const EMPTY_FORM = { name: "", email: "", phone: "", message: "" };

export function AboutCard() {
  const [showContact, setShowContact] = useState(false);
  const [formData, setFormData]       = useState(EMPTY_FORM);
  const [status, setStatus]           = useState("idle"); // idle | sending | success | error
  const [errorMsg, setErrorMsg]       = useState("");

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.message.trim()) {
      setErrorMsg("Name and message are required.");
      return;
    }
    if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY) {
      setStatus("error");
      setErrorMsg("Email service is not configured. Please email us directly at schoolmanagersupport@gmail.com");
      return;
    }
    setStatus("sending");
    setErrorMsg("");
    try {
      await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
        name: formData.name, email: formData.email,
        phone: formData.phone, message: formData.message,
        time: new Date().toLocaleString(),
      });
      setStatus("success");
      setFormData(EMPTY_FORM);
    } catch (err) {
      setStatus("error");
      const msg    = (err?.text || err?.message || "").toLowerCase();
      const status = err?.status;
      if (status === 400 || msg.includes("service") || msg.includes("template") || msg.includes("key")) {
        setErrorMsg(`Config error (${status || ""}): ${err?.text || err?.message || "Check your EmailJS service/template IDs"}`);
      } else if (msg.includes("network") || msg.includes("fetch")) {
        setErrorMsg("Network error. Please check your internet connection and try again.");
      } else {
        setErrorMsg(`Failed to send (${status || "unknown"}): ${err?.text || err?.message || "Unknown error"}`);
      }
    }
  }, [formData]);

  const resetContact = useCallback(() => {
    setShowContact(false);
    setStatus("idle");
    setFormData(EMPTY_FORM);
    setErrorMsg("");
  }, []);

  return (
    <div className="card about-card">
      <div className="about-app-name">School Manager</div>
      <div className="about-version">Version 1.0.0</div>
      <div className="about-tagline">Fully Offline · Secure · Fast</div>

      <div className="about-divider" />

      {!showContact ? (
        <button className="btn btn-primary" style={{ width: "100%", marginBottom: 8 }}
          onClick={() => setShowContact(true)}>
          📩 Contact Us
        </button>
      ) : (
        <div className="contact-form-wrap">
          <div className="contact-form-header">
            <span style={{ fontWeight: 700, fontSize: 15 }}>Contact Us</span>
            <button className="contact-form-close" onClick={resetContact} aria-label="Close">✕</button>
          </div>

          {status === "success" ? (
            <div className="contact-success">
              <div style={{ fontSize: 36, marginBottom: 8 }}>✅</div>
              <div style={{ fontWeight: 700, fontSize: 15, color: "var(--success)" }}>Message sent!</div>
              <div style={{ fontSize: 13, color: "var(--text-2)", marginTop: 4 }}>We'll get back to you soon.</div>
              <button className="btn btn-outline" style={{ marginTop: 14, width: "100%" }} onClick={resetContact}>
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div className="contact-field">
                <label className="contact-label">Name *</label>
                <input className="form-control" type="text" name="name" value={formData.name}
                  onChange={handleChange} placeholder="Your name" autoComplete="name" required />
              </div>
              <div className="contact-field">
                <label className="contact-label">Email</label>
                <input className="form-control" type="email" name="email" value={formData.email}
                  onChange={handleChange} placeholder="your@email.com" autoComplete="email" />
              </div>
              <div className="contact-field">
                <label className="contact-label">Phone</label>
                <input className="form-control" type="tel" name="phone" value={formData.phone}
                  onChange={handleChange} placeholder="+91 98765 43210" autoComplete="tel" />
              </div>
              <div className="contact-field">
                <label className="contact-label">Message *</label>
                <textarea className="form-control" name="message" value={formData.message}
                  onChange={handleChange} placeholder="How can we help you?"
                  rows={4} style={{ resize: "vertical", minHeight: 90 }} required />
              </div>
              {errorMsg && (
                <div className="activation-error" style={{ marginBottom: 8 }}>
                  {errorMsg}
                  {status === "error" && (
                    <div style={{ marginTop: 6, fontSize: 12 }}>
                      Or email us directly:{" "}
                      <a href="mailto:schoolmanagersupport@gmail.com"
                        style={{ color: "var(--primary)", textDecoration: "underline" }}>
                        schoolmanagersupport@gmail.com
                      </a>
                    </div>
                  )}
                </div>
              )}
              <button type="submit" className="btn btn-primary" style={{ width: "100%" }}
                disabled={status === "sending"}>
                {status === "sending" ? "Sending…" : "Send Message"}
              </button>
            </form>
          )}
        </div>
      )}

      <div className="about-divider" />
      <div className="text-xs text-muted text-center" style={{ lineHeight: 1.6 }}>
        © 2026 School Manager. All rights reserved.
      </div>
    </div>
  );
}

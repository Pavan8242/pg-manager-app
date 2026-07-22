import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";

const PRIVACY_POLICY = `Privacy Policy
Last updated: July 2026

1. Introduction
PG Manager ("the App") is developed and operated by Pavan ("we", "us", or "our"). This Privacy Policy explains how we handle information when you use the App.

2. Data Storage
The App stores all property data — including tenant records, room details, rent history, and expense records — exclusively on your device using local storage. We do not collect, transmit, or store any of this data on our servers.

3. Data We Do Not Collect
We do not collect personal information such as names, email addresses, phone numbers, or financial records. We do not use analytics, advertising SDKs, or tracking tools of any kind.

4. Push Notifications
If you use the App on Android, your device may receive push notifications via Firebase Cloud Messaging (FCM). For this purpose, a device registration token is sent to our secure backend (Cloudflare Workers) solely to deliver notification messages. This token does not identify you personally and is not shared with third parties.

5. Licensing
To use the App beyond the free trial, a license key is required. During activation, your device submits a license key and a device identifier to our backend server to verify and activate the license. No personal data is submitted during this process.

6. Third-Party Services
The App may optionally connect to Google Drive for backup purposes. This connection is initiated solely by you and governed by Google's own Privacy Policy. We do not access or store your Google account credentials.

7. Data Security
All property data remains on your device and is never transmitted to any server during normal use. You are responsible for keeping your device secure and maintaining backups of your data.

8. Tenant Data
The App is a management tool used by PG and property owners. It may contain records of tenants including contact details and Aadhaar numbers. This data is entered by the property owner and stored locally on their device only. We do not have access to this data.

9. Changes to This Policy
We may update this Privacy Policy from time to time. Changes will be reflected within the App. Continued use of the App after changes constitutes acceptance of the updated policy.

10. Contact Us
If you have questions about this Privacy Policy, email us at: pgmanagersupport@gmail.com`;

const TERMS_CONDITIONS = `Terms and Conditions
Last updated: July 2026

1. Acceptance of Terms
By downloading, installing, or using PG Manager ("the App"), you agree to be bound by these Terms and Conditions. If you do not agree, do not use the App.

2. License to Use
We grant you a limited, non-exclusive, non-transferable license to use the App for managing your PG or rental property records. This license is personal to you and the property for which a valid license key has been activated.

3. Subscription and Payment
The App offers a free trial period of 15 days from the date of first installation. After the trial period, continued use requires a paid subscription. Subscription plans and pricing are communicated directly via WhatsApp or email. Payments are non-refundable unless required by applicable law.

4. License Keys
Each license key is valid for one device and one property only. License keys must not be shared, resold, or transferred without prior written consent. We reserve the right to revoke a license key if misuse is detected.

5. Permitted Use
You may use the App to manage tenant records, room details, rent collections, expenses, and property reports for your own property. You may not use the App for any unlawful purpose or in a way that infringes the rights of others.

6. Prohibited Use
You must not: (a) reverse engineer, decompile, or modify the App; (b) distribute or resell the App or any part of it; (c) use the App to store or process data in violation of applicable laws; (d) attempt to circumvent the licensing or trial system.

7. Data Responsibility
All data entered into the App is stored locally on your device. You are solely responsible for the accuracy, legality, and security of the data you enter. We are not liable for any loss, corruption, or unauthorised access to data on your device.

8. Backup and Data Loss
We strongly recommend regular backups using the built-in backup feature. We are not responsible for any data loss resulting from device failure, accidental deletion, or failure to maintain backups.

9. Availability and Updates
We reserve the right to update, modify, or discontinue the App at any time. We will make reasonable efforts to notify users of significant changes. Subscription fees do not guarantee uninterrupted access.

10. Limitation of Liability
To the fullest extent permitted by law, we shall not be liable for any indirect, incidental, or consequential damages arising from your use of the App, including but not limited to loss of data, loss of revenue, or business interruption.

11. Governing Law
These Terms are governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the courts in Hyderabad, Telangana, India.

12. Contact Us
For questions regarding these Terms, email us at: pgmanagersupport@gmail.com`;

export function LegalCard() {
  const [open, setOpen] = useState(null); // "privacy" | "terms" | null

  const title   = open === "privacy" ? "Privacy Policy" : "Terms & Conditions";
  const content = open === "privacy" ? PRIVACY_POLICY   : TERMS_CONDITIONS;

  // Intercept Android hardware back button when a legal page is open
  useEffect(() => {
    if (!open) return;

    let listenerHandle = null;

    async function addBackListener() {
      try {
        const { App: CapApp } = await import("@capacitor/app");
        listenerHandle = await CapApp.addListener("backButton", () => {
          setOpen(null);
        });
      } catch {
        // Not on native platform — ignore
      }
    }

    addBackListener();

    return () => {
      listenerHandle?.remove?.();
    };
  }, [open]);

  return (
    <>
      <div className="card">
        <div className="text-xs text-muted mb-8">LEGAL</div>
        <button className="legal-row-btn" onClick={() => setOpen("privacy")}>
          <span>Privacy Policy</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M9 18l6-6-6-6"/></svg>
        </button>
        <div style={{ height: 1, background: "var(--border)", margin: "4px 0" }} />
        <button className="legal-row-btn" onClick={() => setOpen("terms")}>
          <span>Terms &amp; Conditions</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M9 18l6-6-6-6"/></svg>
        </button>
      </div>

      {open && createPortal(
        <div className="legal-modal-overlay">
          <div className="legal-modal">
            <div className="legal-modal-header">
              <span className="legal-modal-title">{title}</span>
              <button className="legal-modal-close" onClick={() => setOpen(null)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
              </button>
            </div>
            <div className="legal-modal-body">
              {content.split("\n").map((line, i) => {
                const isHeading = /^\d+\./.test(line.trim()) || (line === line.toUpperCase() && line.trim().length > 3);
                if (!line.trim()) return <div key={i} style={{ height: 8 }} />;
                const emailMatch = line.match(/[\w.]+@[\w.]+/);
                if (emailMatch) {
                  const [before, after] = line.split(emailMatch[0]);
                  return (
                    <p key={i} className="legal-para">
                      {before}
                      <a href={`mailto:${emailMatch[0]}`} style={{ color: "var(--primary)", fontWeight: 600 }}>
                        {emailMatch[0]}
                      </a>
                      {after}
                    </p>
                  );
                }
                return <p key={i} className={isHeading ? "legal-heading" : "legal-para"}>{line}</p>;
              })}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

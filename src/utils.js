import { RUPEE } from "./constants.js";

/** Escapes characters that are meaningful in HTML to prevent XSS. */
function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function money(v) {
  return RUPEE + Number(v || 0).toLocaleString("en-IN");
}

export function readImage(file) {
  return new Promise((r) => {
    if (!file) return r("");
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const MAX = 300;
        const scale = Math.min(1, MAX / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        r(canvas.toDataURL("image/jpeg", 0.75));
      };
      img.onerror = () => r("");
      img.src = e.target.result;
    };
    reader.onerror = () => r("");
    reader.readAsDataURL(file);
  });
}

/**
 * Saves an image to the device filesystem (Capacitor) and returns a
 * persistent file:// URI. Falls back to base64 data URL in browser dev mode.
 *
 * Usage: const photoUri = await saveImageToFile(file, "student_<id>.jpg");
 * Store the returned URI in the DB record instead of the raw base64.
 *
 * On read-back: if the value starts with "file://" or "content://"
 *   → use it directly as <img src>
 *   → Capacitor WebView resolves local file URIs automatically
 * If it starts with "data:" → legacy base64, display as-is
 */
export async function saveImageToFile(file, filename) {
  if (!file) return "";

  // Always compress first
  const base64DataUrl = await readImage(file);
  if (!base64DataUrl) return "";

  // In browser dev mode — return base64 as-is
  if (!isCapacitor()) return base64DataUrl;

  try {
    const { Filesystem, Directory } = await import("@capacitor/filesystem");

    // Strip "data:image/jpeg;base64," prefix
    const base64Data = base64DataUrl.split(",")[1];

    await Filesystem.writeFile({
      path:      `photos/${filename}`,
      data:      base64Data,
      directory: Directory.Data,
      recursive: true,
    });

    const result = await Filesystem.getUri({
      path:      `photos/${filename}`,
      directory: Directory.Data,
    });

    return result.uri; // e.g. file:///data/user/0/.../photos/student_abc.jpg
  } catch {
    // Fallback to base64 if filesystem write fails
    return base64DataUrl;
  }
}

export function optionList(items, placeholder = "-- Select --") {
  return [
    { value: "", label: placeholder },
    ...items.map((i) => ({ value: i.id, label: i.displayName || i.name })),
  ];
}

/** Returns true when running inside Capacitor (native Android/iOS) */
export function isCapacitor() {
  return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
}

/**
 * Wraps raw body HTML into a complete, standalone HTML document string
 * with embedded print-ready CSS — safe to open in any browser or WebView.
 *
 * ── Layout ──────────────────────────────────────────────────────────
 * Screen  : white A4 card (794 × 1123 px) centred on a grey background
 * Print   : @page sets A4 portrait + 15 mm margins; card padding removed
 *           so the browser's own margin is the only whitespace around content
 * ────────────────────────────────────────────────────────────────────
 */
export function buildHtmlDocument(bodyHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>School Manager Report</title>
  <style>
    /* ── Reset ─────────────────────────── */
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    /* ── Screen chrome ─────────────────── */
    html { background: #d0d0d0; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 13px;
      line-height: 1.5;
      color: #111;
      background: #d0d0d0;
      padding: 24px 16px;
    }

    /* A4 at 96 dpi = 794 × 1123 px.
       Content column = 210 mm − 2×15 mm margins = 180 mm ≈ 734 px.
       We give the card 794 px so the browser centres it; inner padding
       mirrors the @page 15 mm margin so the screen preview looks like
       the final printed page. */
    .print-page {
      width: 794px;
      min-height: 1123px;
      margin: 0 auto;
      background: #fff;
      padding: 15mm 15mm 20mm;   /* top/side = same as @page margin; more at bottom */
      box-shadow: 0 3px 20px rgba(0,0,0,.18);
    }

    /* ── Page header ───────────────────── */
    .print-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2.5px solid #1565c0;
      padding-bottom: 10px;
      margin-bottom: 16px;
      gap: 14px;
    }
    .print-school      { display: flex; align-items: center; gap: 10px; }
    .print-school img  { height: 52px; width: 52px; object-fit: cover; border-radius: 8px; flex-shrink: 0; }
    .print-school-name { font-size: 17px; font-weight: 700; color: #1565c0; }
    .print-school-sub  { font-size: 11px; color: #555; margin-top: 3px; }
    .print-title-block { text-align: right; flex-shrink: 0; }
    .print-doc-title   { font-size: 15px; font-weight: 700; color: #111; }
    .print-date        { font-size: 10px; color: #888; margin-top: 4px; }

    /* ── Body ──────────────────────────── */
    .print-body { margin-bottom: 24px; }

    /* ── Footer ────────────────────────── */
    .print-footer {
      border-top: 1px solid #dde;
      padding-top: 8px;
      font-size: 10px;
      color: #999;
      text-align: center;
    }

    /* ── Table ─────────────────────────── */
    .print-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
      margin-bottom: 14px;
      page-break-inside: auto;
    }
    .print-table thead { display: table-header-group; }  /* repeat on page break */
    .print-table tr    { page-break-inside: avoid; }
    .print-table th {
      background: #1565c0;
      color: #fff;
      padding: 7px 9px;
      text-align: left;
      font-size: 11px;
      font-weight: 700;
      white-space: nowrap;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .print-table td {
      padding: 6px 9px;
      border-bottom: 1px solid #e8eaf0;
      vertical-align: top;
      word-break: break-word;
    }
    .print-table tr:nth-child(even) td {
      background: #f5f7ff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .print-table tr:last-child td { border-bottom: none; }

    /* ── Summary boxes (expenses / fees) ─ */
    .summary-row {
      display: table;          /* table layout survives print better than flex */
      width: 100%;
      border-collapse: separate;
      border-spacing: 10px 0;
      margin-bottom: 14px;
    }
    .summary-cell {
      display: table-cell;
      border: 1.5px solid #dde;
      border-radius: 8px;
      padding: 10px 12px;
      text-align: center;
      vertical-align: middle;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .summary-label { font-size: 11px; color: #666; margin-bottom: 4px; }
    .summary-value { font-size: 18px; font-weight: 700; }
    .summary-value.green  { color: #2e7d32; }
    .summary-value.red    { color: #c62828; }
    .summary-value.blue   { color: #1565c0; }
    .summary-value.orange { color: #e65100; }

    /* ── Result / receipt card ─────────── */
    .result-card-header {
      display: table;
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      background: #f0f4ff;
      border-radius: 10px;
      padding: 12px 14px;
      margin-bottom: 14px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .result-stats-row {
      display: table;
      width: 100%;
      border-collapse: separate;
      border-spacing: 10px 0;
      margin-top: 16px;
      margin-bottom: 0;
    }
    .result-stat {
      display: table-cell;
      border: 2px solid #e2e8f0;
      border-radius: 10px;
      padding: 10px 8px;
      text-align: center;
      vertical-align: middle;
    }
    .result-stat-label { font-size: 10px; color: #666; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
    .result-stat-value { font-size: 20px; font-weight: 800; }
    .result-stat.pass { background: #e8f5e9; border-color: #2e7d32; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .result-stat.fail { background: #ffebee; border-color: #c62828; -webkit-print-color-adjust: exact; print-color-adjust: exact; }

    /* ── Receipt box ───────────────────── */
    .receipt-box {
      border: 2px solid #1565c0;
      border-radius: 10px;
      padding: 18px;
      max-width: 480px;
      margin: 0 auto;
    }
    .receipt-meta {
      display: table;
      width: 100%;
      margin-bottom: 12px;
      font-size: 12px;
      color: #555;
    }
    .receipt-meta-l { display: table-cell; }
    .receipt-meta-r { display: table-cell; text-align: right; }
    .receipt-detail {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 12px;
      font-size: 13px;
    }
    .receipt-detail td { padding: 5px 0; vertical-align: top; }
    .receipt-detail td:first-child { color: #555; width: 120px; }
    .receipt-amount-box {
      background: #f0f4ff;
      border-radius: 8px;
      padding: 12px;
      margin-bottom: 12px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .receipt-footer {
      border-top: 1px dashed #ccc;
      padding-top: 10px;
      font-size: 11px;
      color: #888;
      display: table;
      width: 100%;
    }
    .receipt-footer-l { display: table-cell; }
    .receipt-footer-r { display: table-cell; text-align: right; }

    /* ── Print media ───────────────────── */
    @media print {
      html, body {
        background: #fff !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      .print-page {
        width: auto !important;
        min-height: auto !important;
        /* Keep inner padding so the header/footer don't sit against the edge */
        padding: 8mm 10mm 12mm !important;
        margin: 0 !important;
        box-shadow: none !important;
      }
      @page {
        size: A4 portrait;
        /* Reduced page margin so the inner padding handles spacing */
        margin: 8mm;
      }
    }
  </style>
</head>
<body>
  ${bodyHtml}
</body>
</html>`;
}

/**
 * Downloads/prints the given HTML content as a real PDF.
 *
 * - Browser: opens the content in a new tab and triggers window.print()
 * - Capacitor (Android): generates a real PDF using @capgo/capacitor-pdf-generator,
 *   saves it directly to the Documents (Downloads) directory, and shows an alert.
 *
 * @param {string} htmlContent  - The inner HTML to render (will be wrapped in buildHtmlDocument)
 * @param {string} [fileName]   - Optional base name (without extension), e.g. "Students_Report_2026-06-17"
 */
export async function printPDF(htmlContent, fileName) {
  const fullHtml = buildHtmlDocument(htmlContent);

  if (isCapacitor()) {
    try {
      const { PdfGenerator } = await import("@capgo/capacitor-pdf-generator");
      const { Filesystem, Directory } = await import("@capacitor/filesystem");
      const { LocalNotifications } = await import("@capacitor/local-notifications");

      // Generate PDF as base64 from the HTML string
      const result = await PdfGenerator.fromData({
        data: fullHtml,
        documentSize: "A4",
        orientation: "portrait",
        type: "base64",
        fileName: "report.pdf",
      });

      if (result.type !== "base64" || !result.base64) {
        throw new Error("PDF generation returned no data");
      }

      const safeName = (fileName || `Report_${Date.now()}`).replace(/[^a-zA-Z0-9_\-]/g, "_");
      const pdfName = `${safeName}.pdf`;

      // Save directly to Documents/Downloads folder
      await Filesystem.writeFile({
        path: pdfName,
        data: result.base64,
        directory: Directory.Documents,
        recursive: true,
      });

      // Get the real file:// URI so tapping the notification can open it
      const { uri: fileUri } = await Filesystem.getUri({
        path: pdfName,
        directory: Directory.Documents,
      });

      // Post the download notification — permission was already granted at login
      // via requestAppPermissions(). If somehow not granted, schedule() will
      // silently fail which is acceptable.
      try {
        // Register the "open file" action type once
        await LocalNotifications.registerActionTypes({
          types: [
            {
              id: "PDF_DOWNLOAD",
              actions: [
                { id: "open", title: "Open", foreground: true },
              ],
            },
          ],
        });

        await LocalNotifications.schedule({
          notifications: [
            {
              id: Math.floor(Math.random() * 100000),
              title: "Download complete",
              body: pdfName,
              actionTypeId: "PDF_DOWNLOAD",
              // Extra data carried to the tap handler
              extra: { fileUri },
              // Show in notification drawer even while app is in foreground
              ongoing: false,
              autoCancel: true,
              smallIcon: "ic_stat_file_download",   // falls back to app icon if absent
              iconColor: "#1565C0",
              sound: "default",                     // plays device default notification sound
              channelId: "school_manager_v2",        // routes into our high-importance channel
              attachments: undefined,
              schedule: { at: new Date(Date.now() + 100) },
            },
          ],
        });

        // Handle tap on the notification body OR the "Open" action button
        await LocalNotifications.addListener(
          "localNotificationActionPerformed",
          async (action) => {
            const uri = action.notification.extra?.fileUri;
            if (!uri) return;
            try {
              // Open the PDF with the device's default PDF viewer via _system target
              window.open(uri, "_system");
            } catch (openErr) {
              console.warn("Could not open PDF:", openErr);
            }
          },
        );
      } catch (notifErr) {
        console.debug("Could not post download notification:", notifErr?.message);
      }

      // Also fire the in-app toast as a quick visual confirmation
      window.dispatchEvent(new CustomEvent("app:toast", { detail: `✓ PDF saved: ${pdfName}` }));

    } catch (err) {
      console.error("Capacitor PDF download failed:", err);
      // Fallback: generate PDF and open share sheet so user can still save it
      try {
        const { PdfGenerator } = await import("@capgo/capacitor-pdf-generator");
        const { Filesystem, Directory } = await import("@capacitor/filesystem");
        const { Share } = await import("@capacitor/share");

        const result = await PdfGenerator.fromData({
          data: fullHtml,
          documentSize: "A4",
          orientation: "portrait",
          type: "base64",
          fileName: "report.pdf",
        });

        if (result?.base64) {
          const safeName = (fileName || `Report_${Date.now()}`).replace(/[^a-zA-Z0-9_\-]/g, "_");
          const pdfName = `${safeName}.pdf`;
          await Filesystem.writeFile({
            path: pdfName,
            data: result.base64,
            directory: Directory.Cache,
          });
          const { uri } = await Filesystem.getUri({ directory: Directory.Cache, path: pdfName });
          await Share.share({ title: "School Manager Report", url: uri, dialogTitle: "Save PDF" });
        } else {
          _printInNewWindow(fullHtml);
        }
      } catch (fallbackErr) {
        console.error("PDF fallback also failed:", fallbackErr);
        _printInNewWindow(fullHtml);
      }
    }
  } else {
    _printInNewWindow(fullHtml);
  }
}

/**
 * Generates a real PDF from the given inner HTML content and opens the
 * native share sheet so the user can send it via WhatsApp, Gmail, etc.
 *
 * On Android (Capacitor): uses @capgo/capacitor-pdf-generator to render
 * the HTML to a PDF natively, writes it to cache, then shares the .pdf file.
 *
 * On browser: falls back to print dialog (same as printPDF).
 *
 * @param {string} htmlContent - Inner HTML (will be wrapped in buildHtmlDocument)
 * @param {string} [title]     - Share title, also used to derive the file name
 */
export async function sharePDF(htmlContent, title = "School Manager Report") {
  const fullHtml = buildHtmlDocument(htmlContent);

  if (isCapacitor()) {
    try {
      const { PdfGenerator } = await import("@capgo/capacitor-pdf-generator");
      const { Filesystem, Directory } = await import("@capacitor/filesystem");
      const { Share } = await import("@capacitor/share");

      // Generate PDF as base64 from the HTML string
      const result = await PdfGenerator.fromData({
        data: fullHtml,
        documentSize: "A4",
        orientation: "portrait",
        type: "base64",
        fileName: "report.pdf",
      });

      if (result.type !== "base64" || !result.base64) {
        throw new Error("PDF generation returned no data");
      }

      // Derive a clean file name from the title
      const today = new Date().toISOString().split("T")[0];
      const safeTitle = title.replace(/[^a-zA-Z0-9\s]/g, "").trim().replace(/\s+/g, "_");
      const fileName = `${safeTitle}_${today}.pdf`;

      // Write the PDF bytes to the cache directory
      await Filesystem.writeFile({
        path: fileName,
        data: result.base64,
        directory: Directory.Cache,
      });

      const fileResult = await Filesystem.getUri({
        directory: Directory.Cache,
        path: fileName,
      });

      // Open native share sheet with the real PDF file
      await Share.share({
        title,
        url: fileResult.uri,
        dialogTitle: "Share Report",
      });
    } catch (err) {
      console.error("PDF generation/share failed:", err);
      // Fallback to print dialog
      _printInNewWindow(fullHtml);
    }
  } else {
    // Browser: open print dialog so user can Save as PDF
    _printInNewWindow(fullHtml);
  }
}

/** Opens the HTML in a new window and triggers the print dialog */
function _printInNewWindow(fullHtml) {
  const win = window.open("", "_blank");
  if (!win) {
    // Popup blocked — fall back to the hidden #printArea method
    const el = document.getElementById("printArea");
    if (el) {
      el.innerHTML = fullHtml;
      el.style.display = "block";
      setTimeout(() => {
        window.print();
        el.style.display = "none";
        el.innerHTML = "";
      }, 200);
    }
    return;
  }
  win.document.open();
  win.document.write(fullHtml);
  win.document.close();
  // Give images/fonts time to load before printing
  win.onload = () => {
    setTimeout(() => {
      win.focus();
      win.print();
      win.close();
    }, 300);
  };
  // Fallback if onload never fires (e.g. no resources to load)
  setTimeout(() => {
    try {
      win.focus();
      win.print();
      win.close();
    } catch (_) {
      // window already closed or print already triggered
    }
  }, 800);
}

/** Shared print page wrapper — adds school header + footer */
export function printPage({ schoolName, schoolLogo, title, subtitle, bodyHtml, fileName }) {
  const safeSchoolName = escapeHtml(schoolName || "School Manager");
  const safeTitle      = escapeHtml(title || "Report");
  const safeSubtitle   = subtitle ? escapeHtml(subtitle) : "";

  const logoHtml = schoolLogo
    ? `<img src="${escapeHtml(schoolLogo)}" style="height:52px;width:52px;object-fit:cover;border-radius:8px;margin-right:10px;vertical-align:middle;flex-shrink:0;" />`
    : "";
  const now = new Date().toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  });

  // Build a safe file name from the title + date if none provided
  const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
  const fileTitle = (title || "Report").replace(/[^a-zA-Z0-9\s]/g, "").trim().replace(/\s+/g, "_");
  const resolvedFileName = fileName || `${fileTitle}_${today}`;

  return printPDF(`
    <div class="print-page">
      <div class="print-header">
        <div class="print-school">
          ${logoHtml}
          <div>
            <div class="print-school-name">${safeSchoolName}</div>
            ${safeSubtitle ? `<div class="print-school-sub">${safeSubtitle}</div>` : ""}
          </div>
        </div>
        <div class="print-title-block">
          <div class="print-doc-title">${safeTitle}</div>
          <div class="print-date">Printed: ${now}</div>
        </div>
      </div>
      <div class="print-body">
        ${bodyHtml}
      </div>
      <div class="print-footer">
        ${safeSchoolName} &nbsp;·&nbsp; Generated on ${now}
      </div>
    </div>
  `, resolvedFileName);
}

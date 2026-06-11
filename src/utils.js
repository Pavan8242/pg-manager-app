import { RUPEE } from "./constants.js";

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

export function optionList(items, placeholder = "-- Select --") {
  return [
    { value: "", label: placeholder },
    ...items.map((i) => ({ value: i.id, label: i.displayName || i.name })),
  ];
}

/**
 * Inject HTML into #printArea and trigger window.print().
 * The @media print CSS hides everything else, so only printArea is visible.
 * On Android/iOS this opens the system print → Save as PDF dialog.
 */
export function printPDF(htmlContent) {
  const el = document.getElementById("printArea");
  if (!el) return;
  el.innerHTML = htmlContent;
  el.style.display = "block";
  setTimeout(() => {
    window.print();
    // Re-hide after print dialog closes (print is synchronous on most browsers)
    el.style.display = "none";
    el.innerHTML = "";
  }, 120);
}

/** Shared print page wrapper — adds school header + footer */
export function printPage({ schoolName, schoolLogo, title, subtitle, bodyHtml }) {
  const logoHtml = schoolLogo
    ? `<img src="${schoolLogo}" style="height:48px;width:48px;object-fit:cover;border-radius:8px;vertical-align:middle;margin-right:10px;" />`
    : "";
  const now = new Date().toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  });

  printPDF(`
    <div class="print-page">
      <div class="print-header">
        <div class="print-school">
          ${logoHtml}
          <div>
            <div class="print-school-name">${schoolName || "School Manager"}</div>
            ${subtitle ? `<div class="print-school-sub">${subtitle}</div>` : ""}
          </div>
        </div>
        <div class="print-title-block">
          <div class="print-doc-title">${title}</div>
          <div class="print-date">Printed: ${now}</div>
        </div>
      </div>
      <div class="print-body">
        ${bodyHtml}
      </div>
      <div class="print-footer">
        ${schoolName || "School Manager"} · Generated on ${now}
      </div>
    </div>
  `);
}

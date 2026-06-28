import React, { useRef } from "react";
import { haptic } from "../../utils/haptics.js";

let _photoUploadCount = 0;

/** Compress a dataURL to max 300×300 JPEG. */
export function compressDataUrl(dataUrl, callback) {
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
    callback(canvas.toDataURL("image/jpeg", 0.75));
  };
  img.onerror = () => {};
  img.src = dataUrl;
}

export function StudentPhotoUpload({ photo, onChange, showCamera = false }) {
  const idRef = useRef(null);
  if (idRef.current === null) idRef.current = ++_photoUploadCount;

  const processingRef = useRef(false);

  function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file || processingRef.current) return;
    processingRef.current = true;
    e.target.value = "";

    const reader = new FileReader();
    reader.onload = (ev) => {
      compressDataUrl(ev.target.result, (dataUrl) => {
        processingRef.current = false;
        onChange(dataUrl);
        haptic("light");
      });
    };
    reader.onerror = () => { processingRef.current = false; };
    reader.readAsDataURL(file);
  }

  const overlayInputStyle = {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    opacity: 0,
    cursor: "pointer",
    fontSize: 0,
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 18 }}>
      {/* Preview circle */}
      <div style={{
        position: "relative",
        width: 90, height: 90, borderRadius: "50%",
        border: "2px dashed var(--border)", background: "var(--bg)",
        overflow: "hidden", marginBottom: 10, cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        {photo
          ? <img src={photo} alt="photo" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          : <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" strokeWidth="1.5" strokeLinecap="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 7a4 4 0 100 8 4 4 0 000-8z"/></svg>
        }
        <input type="file" accept="image/*"
          style={{ ...overlayInputStyle, borderRadius: "50%" }}
          onChange={handleFile} />
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" className="btn btn-outline btn-sm"
          style={{ position: "relative", display: "flex", alignItems: "center", gap: 5, overflow: "hidden" }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>
          Gallery
          <input type="file" accept="image/*" style={overlayInputStyle} onChange={handleFile} />
        </button>
        {showCamera && (
          <button type="button" className="btn btn-outline btn-sm"
            style={{ position: "relative", display: "flex", alignItems: "center", gap: 5, overflow: "hidden" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>
            Camera
            <input type="file" accept="image/*" capture="environment" style={overlayInputStyle} onChange={handleFile} />
          </button>
        )}
      </div>
      {photo && (
        <div className="text-xs text-muted" style={{ marginTop: 6 }}>
          Tap photo or buttons above to replace
        </div>
      )}
    </div>
  );
}

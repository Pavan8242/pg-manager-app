import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon, SearchSvg, CameraIcon } from "./Icons.jsx";
import { haptic } from "../utils/haptics.js";

export function PrereqBanner({ message, action, onAction }) {
  return (
    <div className="prereq-banner">
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#E65100"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ flexShrink: 0 }}
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v4M12 16h.01" />
      </svg>
      <div style={{ flex: 1 }}>
        <div className="prereq-text">{message}</div>
        {action && onAction && (
          <button className="prereq-action" onClick={onAction}>
            {action} →
          </button>
        )}
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, message, onConfirm, onCancel, confirmLabel = "Delete" }) {
  return (
    <div className="confirm-overlay">
      <div className="confirm-box">
        {title && <div className="confirm-title">{title}</div>}
        <div className="confirm-message">{message}</div>
        <div className="confirm-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => { haptic("light"); onCancel(); }}>
            Cancel
          </button>
          <button className="btn btn-danger btn-sm" onClick={() => { haptic("medium"); onConfirm(); }}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Select({ value, onChange, options }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  const selected = options.find((o) => o.value === value) || options[0];
  return (
    <div className="react-select" ref={ref}>
      <button
        type="button"
        className="form-control react-select-btn"
        onClick={() => setOpen(!open)}
      >
        <span
          style={{
            flex: 1,
            textAlign: "left",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {selected?.label || "-- Select --"}
        </span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div className="react-select-menu">
          {options.map((o) => (
            <button
              type="button"
              key={o.value + "|" + o.label}
              className={`react-select-option ${o.value === value ? "active" : ""}`}
              onClick={() => {
                haptic("light");
                onChange(o.value);
                setOpen(false);
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Input({
  label,
  value,
  onChange,
  type = "text",
  placeholder = "",
  maxLength,
}) {
  return (
    <Field label={label}>
      <input
        className="form-control"
        type={type}
        value={value ?? ""}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

/* ── SUGGEST INPUT ── autocomplete with suggestion chips ── */
export function SuggestInput({ label, value, onChange, suggestions = [], placeholder = "" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  // Track touch start position to distinguish tap vs scroll
  const touchStartY = useRef(0);

  // Filter suggestions by current input — case-insensitive, exclude exact match
  const filtered = useMemo(() => {
    if (!value.trim()) return suggestions.slice(0, 8);
    const q = value.toLowerCase();
    return suggestions
      .filter((s) => s.toLowerCase().includes(q) && s.toLowerCase() !== q)
      .slice(0, 8);
  }, [value, suggestions]);

  // Close on outside click
  useEffect(() => {
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  return (
    <Field label={label}>
      <div className="suggest-wrap" ref={ref}>
        <input
          className="form-control"
          type="text"
          value={value ?? ""}
          placeholder={placeholder}
          onChange={(e) => { onChange(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
        />
        {open && filtered.length > 0 && (
          <div className="suggest-dropdown">
            {filtered.map((s) => (
              <button
                key={s}
                type="button"
                className="suggest-option"
                // Record Y on touch start
                onTouchStart={(e) => { touchStartY.current = e.touches[0].clientY; }}
                // Only select if finger didn't scroll (moved <8px vertically)
                onTouchEnd={(e) => {
                  const dy = Math.abs(e.changedTouches[0].clientY - touchStartY.current);
                  if (dy < 8) { onChange(s); setOpen(false); }
                }}
                // Mouse click fallback (desktop / dev mode)
                onMouseDown={(e) => {
                  e.preventDefault(); // prevent input blur
                  onChange(s);
                  setOpen(false);
                }}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
    </Field>
  );
}

export function Field({ label, children }) {
  return (
    <div className="form-group">
      <label>{label}</label>
      {children}
    </div>
  );
}

export function ImageUpload({ image, label, onChange, round = false }) {
  const id = useMemo(() => "file_" + Math.random().toString(36).slice(2), []);
  const triggerPick = useCallback(() => document.getElementById(id).click(), [id]);
  return (
    <>
      <div
        className={`photo-upload ${round ? "" : "school-logo-upload"}`}
        style={round ? {} : { borderRadius: 20 }}
        onClick={triggerPick}
      >
        {image ? (
          <img src={image} alt="" />
        ) : (
          <span className="photo-placeholder">
            <CameraIcon />
          </span>
        )}
      </div>
      <input
        id={id}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={onChange}
      />
    </>
  );
}

export function TwoSelects({
  aLabel,
  aValue,
  aSet,
  aOptions,
  bLabel,
  bValue,
  bSet,
  bOptions,
}) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
      <Field label={aLabel}>
        <Select
          value={aValue}
          onChange={aSet}
          options={aOptions.map((v) => ({
            value: v,
            label: v || "-- Select --",
          }))}
        />
      </Field>
      <Field label={bLabel}>
        <Select
          value={bValue}
          onChange={bSet}
          options={bOptions.map((v) => ({
            value: v,
            label: v || "-- Select --",
          }))}
        />
      </Field>
    </div>
  );
}

export function Section({ title, children }) {
  return (
    <div className="section-header">
      <div className="section-title">{title}</div>
      {children}
    </div>
  );
}

export function Search({ value, onChange, placeholder }) {
  return (
    <div className="search-wrap">
      <SearchSvg />
      <input
        className="search-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

export function StatCard({ label, value, cls = "" }) {
  return (
    <div className={`stat-card ${cls}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  );
}

export function ListItem({ avatar, title, sub, extra, actions, onClick }) {
  return (
    <div
      className="list-item fade-in"
      onClick={onClick}
      style={onClick ? { cursor: "pointer" } : undefined}
    >
      <div className="avatar">{avatar}</div>
      <div className="item-info">
        <div className="item-name">{title}</div>
        {sub && <div className="item-sub">{sub}</div>}
        {extra && <div className="item-sub">{extra}</div>}
      </div>
      <div className="item-actions" onClick={onClick ? (e) => e.stopPropagation() : undefined}>
        {actions}
      </div>
    </div>
  );
}

export function Empty({ title, sub, icon }) {
  return (
    <div className="empty">
      {icon && <Icon d={icon} size={52} stroke="var(--text-3)" sw={1.5} />}
      <div className="empty-title">{title}</div>
      {sub && <div className="empty-sub">{sub}</div>}
    </div>
  );
}

export function DetailCell({ label, value }) {
  const pretty = String(label)
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (s) => s.toUpperCase());
  return (
    <div>
      <div
        className="text-muted text-xs mb-8"
        style={{ textTransform: "uppercase", letterSpacing: "0.4px" }}
      >
        {pretty}
      </div>
      <div className="font-bold">{value || "—"}</div>
    </div>
  );
}

export function AttRow({ avatar, name, sub, status, setStatus }) {
  return (
    <div className="list-item fade-in">
      <div className="avatar">{avatar}</div>
      <div className="item-info">
        <div className="item-name">{name}</div>
        <div className="item-sub">{sub}</div>
      </div>
      <div className="flex gap-8">
        {["P", "A", "L"].map((s) => (
          <button
            key={s}
            className={`btn btn-xs att-btn ${status === s ? s : "none"}`}
            onClick={() => { haptic("light"); setStatus(s); }}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

export function RptTable({ headers, rows }) {
  if (!rows.length) return <Empty title="No records found" />;
  return (
    <div className="table-wrap">
      <table className="report-table">
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Toast({ message }) {
  return (
    <div id="toast" className={message ? "show" : ""}>
      {message}
    </div>
  );
}

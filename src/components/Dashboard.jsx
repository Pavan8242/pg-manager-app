import React, { useState, useRef, useEffect, useCallback } from "react";
import { DB } from "../db.js";
import { DrawerIcon } from "./SideDrawer.jsx";
import { haptic } from "../utils/haptics.js";
import appLogo from "../assets/logo.png";

const DEFAULT_ITEMS = [
  { id: "classes",    label: "Classes",    icon: "classes"    },
  { id: "staff",      label: "Staff",      icon: "staff"      },
  { id: "fees",       label: "Fees",       icon: "fees"       },
  { id: "expenses",   label: "Expenses",   icon: "expenses"   },
  { id: "attendance", label: "Attendance", icon: "attendance" },
  { id: "exams",      label: "Exams",      icon: "exams"      },
  { id: "reports",    label: "Reports",    icon: "reports"    },
  { id: "holidays",   label: "Holidays",   icon: "holidays"   },
  { id: "settings",   label: "Settings",   icon: "settings"   },
];

function getInitialItems() {
  const saved = DB.getDashboardOrder();
  if (!saved || !Array.isArray(saved)) return DEFAULT_ITEMS;
  const savedSet = new Set(saved);
  const merged = saved
    .map((id) => DEFAULT_ITEMS.find((d) => d.id === id))
    .filter(Boolean);
  DEFAULT_ITEMS.forEach((d) => {
    if (!savedSet.has(d.id)) merged.push(d);
  });
  return merged;
}

const LONG_PRESS_MS = 400;

const WHATSAPP_NUMBER = "917981673320";

function waLink(text) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export function Dashboard({ setPage, school, logo, licenseStatus, openSubscription }) {
  const [items, setItems] = useState(getInitialItems);
  const [draggingId, setDraggingId] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const [bannerVisible, setBannerVisible] = useState(false);
  const bannerTimer = useRef(null);

  const itemsRef       = useRef(items);
  itemsRef.current     = items;
  const draggingRef    = useRef(false);
  const dragIdxRef     = useRef(null);
  const longPressTimer = useRef(null);
  const touchStartXY   = useRef({ x: 0, y: 0 });
  const hintTimer      = useRef(null);
  const gridRef        = useRef(null);

  // ── FLIP helpers ──────────────────────────────────────────────────────────
  function snapshotRects() {
    const rects = {};
    if (!gridRef.current) return rects;
    gridRef.current.querySelectorAll("[data-id]").forEach((el) => {
      rects[el.dataset.id] = el.getBoundingClientRect();
    });
    return rects;
  }

  function playFlip(prevRects) {
    if (!gridRef.current) return;
    gridRef.current.querySelectorAll("[data-id]").forEach((el) => {
      const prev = prevRects[el.dataset.id];
      if (!prev) return;
      const next = el.getBoundingClientRect();
      const dx = prev.left - next.left;
      const dy = prev.top  - next.top;
      if (dx === 0 && dy === 0) return;
      // Instantly jump to old position, then transition to new
      el.style.transition = "none";
      el.style.transform  = `translate(${dx}px,${dy}px)`;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          el.style.transition = "transform 0.22s cubic-bezier(0.25,0.46,0.45,0.94)";
          el.style.transform  = "translate(0,0)";
        });
      });
    });
  }
  // ─────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    setItems(getInitialItems());
    setDraggingId(null);
    draggingRef.current = false;
    dragIdxRef.current  = null;
  }, [school?.id]);

  // Show banner for 60 s every time the Dashboard mounts (app open / navigation back).
  // Exception: when ≤5 days remain (trial_expiring / expiring) — always keep it visible.
  const needsBanner  = ["trial", "trial_expiring", "expiring"].includes(licenseStatus?.status);
  const isUrgent     = ["trial_expiring", "expiring"].includes(licenseStatus?.status);
  useEffect(() => {
    if (!needsBanner) return;
    setBannerVisible(true);
    if (isUrgent) return;                                          // stay visible forever
    bannerTimer.current = setTimeout(() => setBannerVisible(false), 60_000);
    return () => clearTimeout(bannerTimer.current);
  }, [needsBanner, isUrgent]);

  const persist = useCallback((list) => {
    DB.saveDashboardOrder(list.map((i) => i.id));
  }, []);

  const activeTouchMoveHandler = useRef(null);

  function addNativeTouchMove() {
    if (activeTouchMoveHandler.current) return;
    const handler = (e) => {
      if (!draggingRef.current) return;
      e.preventDefault();
      const touch = e.touches[0];
      const el    = document.elementFromPoint(touch.clientX, touch.clientY);
      const card  = el?.closest("[data-qi]");
      if (!card) return;
      const overIdx = parseInt(card.dataset.qi, 10);
      if (isNaN(overIdx) || overIdx === dragIdxRef.current) return;

      const prevRects = snapshotRects();
      const next    = [...itemsRef.current];
      const [moved] = next.splice(dragIdxRef.current, 1);
      next.splice(overIdx, 0, moved);
      dragIdxRef.current = overIdx;
      itemsRef.current   = next;
      setItems([...next]);
      requestAnimationFrame(() => playFlip(prevRects));
    };
    activeTouchMoveHandler.current = handler;
    const scrollEl = gridRef.current?.closest(".page-content") || window;
    scrollEl.addEventListener("touchmove", handler, { passive: false });
  }

  function removeNativeTouchMove() {
    if (!activeTouchMoveHandler.current) return;
    const scrollEl = gridRef.current?.closest(".page-content") || window;
    scrollEl.removeEventListener("touchmove", activeTouchMoveHandler.current);
    activeTouchMoveHandler.current = null;
  }

  useEffect(() => () => {
    removeNativeTouchMove();
    clearTimeout(longPressTimer.current);
    clearTimeout(hintTimer.current);
    clearTimeout(bannerTimer.current);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function handleTouchStart(e, idx) {
    const touch = e.touches[0];
    touchStartXY.current = { x: touch.clientX, y: touch.clientY };
    longPressTimer.current = setTimeout(() => {
      draggingRef.current = true;
      dragIdxRef.current  = idx;
      setDraggingId(itemsRef.current[idx].id);
      if (navigator.vibrate) haptic("medium");
      setShowHint(true);
      clearTimeout(hintTimer.current);
      hintTimer.current = setTimeout(() => setShowHint(false), 1800);
      addNativeTouchMove();
    }, LONG_PRESS_MS);
  }

  function handleTouchMove_React(e) {
    if (!draggingRef.current && longPressTimer.current) {
      const touch = e.touches[0];
      const dx = Math.abs(touch.clientX - touchStartXY.current.x);
      const dy = Math.abs(touch.clientY - touchStartXY.current.y);
      if (dx > 8 || dy > 8) {
        clearTimeout(longPressTimer.current);
        longPressTimer.current = null;
      }
    }
  }

  function handleTouchEnd() {
    clearTimeout(longPressTimer.current);
    longPressTimer.current = null;
    if (draggingRef.current) persist(itemsRef.current);
    draggingRef.current = false;
    dragIdxRef.current  = null;
    setDraggingId(null);
    removeNativeTouchMove();
  }

  function handleMouseDown(e, idx) {
    touchStartXY.current = { x: e.clientX, y: e.clientY };
    longPressTimer.current = setTimeout(() => {
      draggingRef.current = true;
      dragIdxRef.current  = idx;
      setDraggingId(itemsRef.current[idx].id);
      setShowHint(true);
      clearTimeout(hintTimer.current);
      hintTimer.current = setTimeout(() => setShowHint(false), 1800);
    }, LONG_PRESS_MS);
  }

  function handleMouseMove(e) {
    if (!draggingRef.current && longPressTimer.current) {
      const dx = Math.abs(e.clientX - touchStartXY.current.x);
      const dy = Math.abs(e.clientY - touchStartXY.current.y);
      if (dx > 8 || dy > 8) {
        clearTimeout(longPressTimer.current);
        longPressTimer.current = null;
      }
    }
  }

  function handleMouseEnter(idx) {
    if (!draggingRef.current || dragIdxRef.current === idx) return;
    const prevRects = snapshotRects();
    const next    = [...itemsRef.current];
    const [moved] = next.splice(dragIdxRef.current, 1);
    next.splice(idx, 0, moved);
    dragIdxRef.current = idx;
    itemsRef.current   = next;
    setItems([...next]);
    requestAnimationFrame(() => playFlip(prevRects));
  }

  function handleMouseUp() {
    clearTimeout(longPressTimer.current);
    longPressTimer.current = null;
    if (draggingRef.current) persist(itemsRef.current);
    draggingRef.current = false;
    dragIdxRef.current  = null;
    setDraggingId(null);
  }

  function handleClick(id) {
    if (!draggingRef.current && draggingId === null) {
      haptic("light");
      setPage(id);
    }
  }

  return (
    <>
      <div className="welcome-card">
        {/* Always keep the logo img mounted — conditionally hiding avoids
            the remount/GPU-texture-corruption issue in Chromium WebView */}
        <div
          className="welcome-logo"
          style={!logo ? { display: "none" } : undefined}
          aria-hidden={!logo}
        >
          <img
            src={logo || appLogo}
            alt="logo"
            decoding="async"
          />
        </div>
        <div className="welcome-name">{school.name}</div>
        <div className="welcome-date">
          {new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </div>
      </div>

      {licenseStatus?.status === "trial" && bannerVisible && (
        <div
          className="license-banner license-banner-trial"
          role="button"
          tabIndex={0}
          onClick={openSubscription}
          onKeyDown={(e) => e.key === "Enter" && openSubscription?.()}
          style={{ cursor: "pointer" }}
        >
          <span className="license-banner-icon">🎉</span>
          <span>
            Free trial — <strong>{licenseStatus.daysLeft} day{licenseStatus.daysLeft !== 1 ? "s" : ""} remaining</strong>.
            Tap to get a license key.
          </span>
          <button className="license-banner-close" onClick={(e) => { e.stopPropagation(); setBannerVisible(false); }} aria-label="Dismiss">✕</button>
        </div>
      )}
      {licenseStatus?.status === "trial_expiring" && bannerVisible && (
        <div
          className="license-banner license-banner-warn"
          role="button"
          tabIndex={0}
          onClick={openSubscription}
          onKeyDown={(e) => e.key === "Enter" && openSubscription?.()}
          style={{ cursor: "pointer" }}
        >
          <span className="license-banner-icon">⚠️</span>
          <span>
            Trial expires in <strong>{licenseStatus.daysLeft} day{licenseStatus.daysLeft !== 1 ? "s" : ""}</strong>.
            Tap to view plans.
          </span>
        </div>
      )}
      {licenseStatus?.status === "expiring" && bannerVisible && (
        <div
          className="license-banner license-banner-warn"
          role="button"
          tabIndex={0}
          onClick={openSubscription}
          onKeyDown={(e) => e.key === "Enter" && openSubscription?.()}
          style={{ cursor: "pointer" }}
        >
          <span className="license-banner-icon">⚠️</span>
          <span>
            License expires in <strong>{licenseStatus.daysLeft} day{licenseStatus.daysLeft !== 1 ? "s" : ""}</strong>.
            Tap to renew.
          </span>
        </div>
      )}

      <div className="section-header">
        <div className="section-title">Modules</div>
        <span style={{ fontSize: 11, color: "var(--text-3)", fontStyle: "italic" }}>
          Long Press to rearrange
        </span>
      </div>

      <div className={`arrange-hint-banner${showHint ? " visible" : ""}`}>
        Drag to rearrange • Release to save
      </div>

      <div
        ref={gridRef}
        className="qa-grid"
        onTouchMove={handleTouchMove_React}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {items.map(({ id, label, icon }, idx) => {
          const isLifted = draggingId === id;
          return (
            <button
              key={id}
              data-qi={idx}
              data-id={id}
              className={`qa-btn${isLifted ? " qa-btn-lifted" : ""}`}
              onTouchStart={(e) => handleTouchStart(e, idx)}
              onMouseDown={(e) => handleMouseDown(e, idx)}
              onMouseEnter={() => handleMouseEnter(idx)}
              onClick={() => handleClick(id)}
            >
              <div className="qa-icon-wrap">
                <DrawerIcon name={icon} size={48} />
              </div>
              <span className="qa-label">{label}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

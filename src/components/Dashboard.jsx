import React, { useState, useRef, useEffect, useCallback } from "react";
import { DB } from "../db.js";
import { DrawerIcon } from "./SideDrawer.jsx";

const DEFAULT_ITEMS = [
  { id: "classes",    label: "Classes",    icon: "classes",    color: "" },
  { id: "students",   label: "Students",   icon: "students",   color: "green" },
  { id: "staff",      label: "Staff",      icon: "staff",      color: "" },
  { id: "fees",       label: "Fees",       icon: "fees",       color: "green" },
  { id: "expenses",   label: "Expenses",   icon: "expenses",   color: "orange" },
  { id: "attendance", label: "Attendance", icon: "attendance", color: "" },
  { id: "exams",      label: "Exams",      icon: "exams",      color: "purple" },
  { id: "reports",    label: "Reports",    icon: "reports",    color: "blue" },
  { id: "holidays",   label: "Holidays",   icon: "holidays",   color: "teal" },
  { id: "settings",   label: "Settings",   icon: "settings",   color: "gray" },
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

export function Dashboard({ setPage, school }) {
  const [items, setItems] = useState(getInitialItems);
  const [draggingId, setDraggingId] = useState(null);
  const [showHint, setShowHint] = useState(false);

  // Mutable refs — no stale closures inside native event listeners
  const itemsRef      = useRef(items);
  itemsRef.current    = items;

  const draggingRef    = useRef(false);   // true once long-press confirmed
  const dragIdxRef     = useRef(null);    // current index of dragged tile
  const longPressTimer = useRef(null);
  const touchStartXY   = useRef({ x: 0, y: 0 });
  const hintTimer      = useRef(null);
  const gridRef        = useRef(null);    // ref to the grid DOM node

  // Re-load on school switch
  useEffect(() => {
    setItems(getInitialItems());
    setDraggingId(null);
    draggingRef.current = false;
    dragIdxRef.current  = null;
  }, [school?.id]);

  const persist = useCallback((list) => {
    DB.saveDashboardOrder(list.map((i) => i.id));
  }, []);

  // ─── Native touchmove listener (passive:false so preventDefault works) ───
  // We add it only after the long-press fires, remove it on touchend/cancel.
  const activeTouchMoveHandler = useRef(null);

  function addNativeTouchMove() {
    if (activeTouchMoveHandler.current) return; // already added

    const handler = (e) => {
      if (!draggingRef.current) return;
      // NOW we can prevent scroll
      e.preventDefault();

      const touch = e.touches[0];
      const el    = document.elementFromPoint(touch.clientX, touch.clientY);
      const card  = el?.closest("[data-qi]");
      if (!card) return;

      const overIdx = parseInt(card.dataset.qi, 10);
      if (isNaN(overIdx) || overIdx === dragIdxRef.current) return;

      const next    = [...itemsRef.current];
      const [moved] = next.splice(dragIdxRef.current, 1);
      next.splice(overIdx, 0, moved);
      dragIdxRef.current = overIdx;
      // Update state + ref together
      itemsRef.current = next;
      setItems([...next]);
    };

    activeTouchMoveHandler.current = handler;
    // Must be on the scrollable container, NOT the grid, so we can intercept
    const scrollEl = gridRef.current?.closest(".page-content") || window;
    scrollEl.addEventListener("touchmove", handler, { passive: false });
  }

  function removeNativeTouchMove() {
    if (!activeTouchMoveHandler.current) return;
    const scrollEl = gridRef.current?.closest(".page-content") || window;
    scrollEl.removeEventListener("touchmove", activeTouchMoveHandler.current);
    activeTouchMoveHandler.current = null;
  }

  // Clean up on unmount
  useEffect(() => () => {
    removeNativeTouchMove();
    clearTimeout(longPressTimer.current);
    clearTimeout(hintTimer.current);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Touch handlers (attached via React — passive is fine here) ───────────

  function handleTouchStart(e, idx) {
    const touch = e.touches[0];
    touchStartXY.current = { x: touch.clientX, y: touch.clientY };

    longPressTimer.current = setTimeout(() => {
      // Long-press confirmed — switch into drag mode
      draggingRef.current = true;
      dragIdxRef.current  = idx;
      setDraggingId(itemsRef.current[idx].id);

      if (navigator.vibrate) navigator.vibrate(20);

      setShowHint(true);
      clearTimeout(hintTimer.current);
      hintTimer.current = setTimeout(() => setShowHint(false), 1800);

      // Now register the passive:false native listener to block scroll
      addNativeTouchMove();
    }, LONG_PRESS_MS);
  }

  function handleTouchMove_React(e) {
    // Cancel long-press if finger moves too much before it fires
    if (!draggingRef.current && longPressTimer.current) {
      const touch = e.touches[0];
      const dx = Math.abs(touch.clientX - touchStartXY.current.x);
      const dy = Math.abs(touch.clientY - touchStartXY.current.y);
      if (dx > 8 || dy > 8) {
        clearTimeout(longPressTimer.current);
        longPressTimer.current = null;
      }
    }
    // Actual drag logic is handled by the native listener above
  }

  function handleTouchEnd() {
    clearTimeout(longPressTimer.current);
    longPressTimer.current = null;

    if (draggingRef.current) {
      persist(itemsRef.current);
    }

    draggingRef.current = false;
    dragIdxRef.current  = null;
    setDraggingId(null);
    removeNativeTouchMove();
  }

  // ─── Mouse long-press (desktop) ──────────────────────────────────────────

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
    const next    = [...itemsRef.current];
    const [moved] = next.splice(dragIdxRef.current, 1);
    next.splice(idx, 0, moved);
    dragIdxRef.current   = idx;
    itemsRef.current     = next;
    setItems([...next]);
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
    // Suppress navigation if we just finished a drag
    if (!draggingRef.current && draggingId === null) {
      setPage(id);
    }
  }

  return (
    <>
      <div className="welcome-card">
        {school.logo && (
          <div className="welcome-logo">
            <img src={school.logo} alt="logo" />
          </div>
        )}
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

      <div className="section-header">
        <div className="section-title">Modules</div>
        <span style={{ fontSize: 11, color: "var(--text-3)", fontStyle: "italic" }}>
          Long Press to rearrange
        </span>
      </div>

      {/* Transient "drag active" banner */}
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
        {items.map(({ id, label, icon, color }, idx) => {
          const isLifted = draggingId === id;
          return (
            <button
              key={id}
              data-qi={idx}
              className={`qa-btn${isLifted ? " qa-btn-lifted" : ""}`}
              onTouchStart={(e) => handleTouchStart(e, idx)}
              onMouseDown={(e) => handleMouseDown(e, idx)}
              onMouseEnter={() => handleMouseEnter(idx)}
              onClick={() => handleClick(id)}
            >
              <div className={`qa-icon-wrap ${color}`}>
                <DrawerIcon name={icon} />
              </div>
              <span className="qa-label">{label}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

import React, { useEffect, useMemo, useRef, useState } from "react";
import { DB } from "../db.js";
import { haptic } from "../utils/haptics.js";
import { Section, ListItem, Empty, Search } from "../components/UI.jsx";

/* ── Back arrow icon ── */
function BackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5M12 5l-7 7 7 7" />
    </svg>
  );
}

/* ─────────────────────────────────────────────
   SWIPEABLE CLASS TABS
   Pill tabs + horizontal swipe between classes
───────────────────────────────────────────── */
function ClassTabs({ classes, activeIdx, onChange }) {
  const tabsRef = useRef(null);

  // Auto-scroll the active tab into view
  useEffect(() => {
    const el = tabsRef.current?.querySelector(`[data-idx="${activeIdx}"]`);
    el?.scrollIntoView({ inline: "center", behavior: "smooth", block: "nearest" });
  }, [activeIdx]);

  return (
    <div className="class-tabs-wrap" ref={tabsRef}>
      {classes.map((cls, i) => (
        <button
          key={cls.id}
          data-idx={i}
          className={`class-tab-pill${i === activeIdx ? " active" : ""}`}
          onClick={() => { haptic("light"); onChange(i); }}
        >
          {cls.displayName}
        </button>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────
   CLASS LIST VIEW  — shows all class cards
───────────────────────────────────────────── */
function ClassListView({ tick, openSheet, onEnterClass }) {
  const classes = useMemo(() => DB.getClasses(), [tick]);

  return (
    <>
      <Section title="Classes">
        <button
          className="btn btn-primary btn-sm"
          onClick={() => { haptic("light"); openSheet({ type: "class" }); }}
        >
          + Add Class
        </button>
      </Section>

      {!classes.length ? (
        <Empty
          title="No classes yet"
          sub="Tap + Add Class to get started"
          icon="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2zM22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z"
        />
      ) : (
        classes.map((cls) => {
          const count = DB.getStudentsByClass(cls.id).length;
          return (
            <div
              key={cls.id}
              className="class-card"
              onClick={() => { haptic("light"); onEnterClass(cls); }}
            >
              <div className="class-card-left">
                <div className="class-card-avatar">
                  {cls.name.charAt(0).toUpperCase()}
                </div>
                <div className="class-card-info">
                  <div className="class-card-name">{cls.displayName}</div>
                  <div className="class-card-sub">{count} student{count !== 1 ? "s" : ""}</div>
                </div>
              </div>
              <div className="class-card-actions" onClick={(e) => e.stopPropagation()}>
                <button
                  className="icon-btn"
                  title="Edit class"
                  onClick={() => { haptic("light"); openSheet({ type: "class", item: cls }); }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                </button>
                <span className="class-card-arrow">›</span>
              </div>
            </div>
          );
        })
      )}
    </>
  );
}

/* ─────────────────────────────────────────────
   CLASS DETAIL VIEW  — students inside a class
   with swipe-left/right to switch classes
───────────────────────────────────────────── */
function ClassDetailView({ classes, initialIdx, tick, refresh, toast, openSheet, askConfirm, onBack }) {
  const [activeIdx, setActiveIdx] = useState(initialIdx);
  const [search, setSearch] = useState("");

  // swipe state
  const touchStartX  = useRef(0);
  const touchStartY  = useRef(0);
  const swiping      = useRef(false);
  const swipeBlocked = useRef(false);

  // Keep a ref to classes.length so the touch handler always sees the latest value
  const classesLengthRef = useRef(classes.length);
  useEffect(() => { classesLengthRef.current = classes.length; }, [classes.length]);

  // Reset search when class changes
  useEffect(() => { setSearch(""); }, [activeIdx]);

  const cls = classes[activeIdx];

  const allStudents = useMemo(
    () => (cls ? DB.getStudentsByClass(cls.id) : []),
    [tick, activeIdx, cls?.id],
  );

  const students = useMemo(() => {
    if (!search) return allStudents;
    const q = search.toLowerCase();
    return allStudents.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.rollNo || "").includes(q) ||
        (s.pen || "").includes(q),
    );
  }, [allStudents, search]);

  // Attach touch listeners at window level so they fire even when
  // the page-content scroll container consumes the touch first.
  // Only switch class when gesture is clearly horizontal.
  useEffect(() => {
    function handleTouchStart(e) {
      touchStartX.current  = e.touches[0].clientX;
      touchStartY.current  = e.touches[0].clientY;
      swiping.current      = false;
      swipeBlocked.current = false;
    }

    function handleTouchMove(e) {
      if (swipeBlocked.current) return;
      const dx = e.touches[0].clientX - touchStartX.current;
      const dy = e.touches[0].clientY - touchStartY.current;

      if (!swiping.current) {
        if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
          swipeBlocked.current = true;
          return;
        }
        if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10) {
          swiping.current = true;
        }
      }

      if (swiping.current) {
        e.preventDefault();
      }
    }

    function handleTouchEnd(e) {
      if (!swiping.current) return;
      const dx = e.changedTouches[0].clientX - touchStartX.current;
      if (Math.abs(dx) >= 40) {
        setActiveIdx(prev => {
          const next = prev + (dx < 0 ? 1 : -1);
          if (next >= 0 && next < classesLengthRef.current) {
            haptic("light");
            return next;
          }
          return prev;
        });
      }
      swiping.current      = false;
      swipeBlocked.current = false;
    }

    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove",  handleTouchMove,  { passive: false });
    window.addEventListener("touchend",   handleTouchEnd,   { passive: true });

    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove",  handleTouchMove);
      window.removeEventListener("touchend",   handleTouchEnd);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!cls) return null;

  return (
    <div>
      {/* Class name header */}
      <div className="class-detail-header">
        <div className="class-detail-title">
          <div className="class-detail-name">{cls.displayName}</div>
          <div className="class-detail-sub">
            {allStudents.length} student{allStudents.length !== 1 ? "s" : ""}
            {classes.length > 1 && (
              <span style={{ marginLeft: 6, color: "var(--text-3)", fontSize: 11 }}>
                {activeIdx + 1}/{classes.length}
              </span>
            )}
          </div>
        </div>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => { haptic("light"); openSheet({ type: "student", prefillClassId: cls.id }); }}
        >
          + Add Student
        </button>
      </div>

      {/* Swipeable class tabs — shown only when >1 class */}
      {classes.length > 1 && (
        <ClassTabs classes={classes} activeIdx={activeIdx} onChange={setActiveIdx} />
      )}

      {/* Swipe hint */}
      {classes.length > 1 && (
        <div className="swipe-hint">
          {activeIdx > 0 && <span>‹ {classes[activeIdx - 1].displayName}</span>}
          <span style={{ flex: 1 }} />
          {activeIdx < classes.length - 1 && <span>{classes[activeIdx + 1].displayName} ›</span>}
        </div>
      )}

      {/* Search */}
      {allStudents.length > 0 && (
        <Search
          value={search}
          onChange={setSearch}
          placeholder="Search name, roll or PEN..."
        />
      )}

      {/* Student list */}
      {allStudents.length === 0 ? (
        <Empty
          title="No students yet"
          sub="Tap + Add Student to enroll the first student"
          icon="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 7a4 4 0 100 8 4 4 0 000-8z"
        />
      ) : students.length === 0 ? (
        <Empty
          title="No students match"
          sub="Try a different search"
          icon="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 7a4 4 0 100 8 4 4 0 000-8z"
        />
      ) : (
        students.map((s) => (
          <ListItem
            key={s.id}
            onClick={() => openSheet({ type: "studentProfile", item: s })}
            avatar={
              s.photo ? <img src={s.photo} alt="" /> : s.name.charAt(0).toUpperCase()
            }
            title={s.name}
            sub={`${s.rollNo ? "Roll " + s.rollNo : "Roll: —"}${s.pen ? " · PEN " + s.pen : ""}`}
            extra={`📱 ${s.fatherMobile || s.motherMobile || s.guardianMobile || "—"}${s.fatherName ? " · " + s.fatherName : s.motherName ? " · " + s.motherName : s.guardianName ? " · " + s.guardianName : ""}`}
            actions={
              <button
                className="icon-btn"
                title="Edit student"
                onClick={() => openSheet({ type: "student", item: s })}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
              </button>
            }
          />
        ))
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   MAIN EXPORT — switches between list & detail
───────────────────────────────────────────── */
export function ClassesPage({ tick, refresh, toast, openSheet, askConfirm }) {
  const [activeClass, setActiveClass] = useState(null); // { id }

  const classes = useMemo(() => DB.getClasses(), [tick]);

  // Resolve the active index (handles class deletions gracefully)
  const activeIdx = useMemo(() => {
    if (!activeClass) return -1;
    const idx = classes.findIndex((c) => c.id === activeClass.id);
    return idx >= 0 ? idx : -1;
  }, [classes, activeClass]);

  // Wrap openSheet to pre-fill classId when opening a new student from inside a class
  function openSheetWithClassPrefill(sheetObj) {
    if (sheetObj.type === "student" && sheetObj.prefillClassId && !sheetObj.item) {
      openSheet({ type: "student", prefill: { classId: sheetObj.prefillClassId } });
    } else {
      openSheet(sheetObj);
    }
  }

  // If active class was deleted, pop back to list
  if (activeClass && activeIdx === -1) {
    setActiveClass(null);
    return null;
  }

  if (activeClass && activeIdx >= 0) {
    return (
      <ClassDetailView
        classes={classes}
        initialIdx={activeIdx}
        tick={tick}
        refresh={refresh}
        toast={toast}
        openSheet={openSheetWithClassPrefill}
        askConfirm={askConfirm}
        onBack={() => setActiveClass(null)}
      />
    );
  }

  return (
    <ClassListView
      tick={tick}
      openSheet={openSheet}
      onEnterClass={(cls) => setActiveClass(cls)}
    />
  );
}

import { useMemo, useRef, useState } from "react";
import { DB } from "../db.js";
import { haptic } from "../utils/haptics.js";
import {
  Section,
  ListItem,
  Empty,
  Search,
  PrereqBanner,
} from "../components/UI.jsx";

export function StudentsPage({ tick, openSheet }) {
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const classes = useMemo(() => DB.getClasses(), [tick]);
  const students = useMemo(
    () =>
      DB.getStudents().filter(
        (s) =>
          (!classFilter || s.classId === classFilter) &&
          (!search ||
            s.name.toLowerCase().includes(search.toLowerCase()) ||
            (s.rollNo || "").includes(search) ||
            (s.pen || "").includes(search)),
      ),
    [tick, search, classFilter],
  );

  // Swipe to switch class filter
  // tabs = ["", ...classIds]  where "" means "All"
  const filterTabs = useMemo(() => ["", ...classes.map((c) => c.id)], [classes]);
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const swipeDir = useRef(null);

  function onTouchStart(e) {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    swipeDir.current = null;
  }
  function onTouchMove(e) {
    if (swipeDir.current) return;
    const dx = Math.abs(e.touches[0].clientX - touchStartX.current);
    const dy = Math.abs(e.touches[0].clientY - touchStartY.current);
    if (dx > 6 || dy > 6) swipeDir.current = dx > dy ? "h" : "v";
  }
  function onTouchEnd(e) {
    if (swipeDir.current !== "h") return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) < 50) return;
    const idx = filterTabs.indexOf(classFilter);
    if (dx < 0 && idx < filterTabs.length - 1) setClassFilter(filterTabs[idx + 1]);
    else if (dx > 0 && idx > 0) setClassFilter(filterTabs[idx - 1]);
  }

  if (!classes.length) {
    return (
      <>
        <Section title="Students" />
        <PrereqBanner
          message="You need to create a class before adding students."
          action="Go to Classes"
          onAction={() => openSheet({ type: "class" })}
        />
      </>
    );
  }

  const filterIdx = filterTabs.indexOf(classFilter);
  const prevClass = filterIdx > 0
    ? (filterIdx === 1 ? "All" : classes.find((c) => c.id === filterTabs[filterIdx - 1])?.displayName)
    : null;
  const nextClass = filterIdx < filterTabs.length - 1
    ? (filterTabs[filterIdx + 1] === "" ? "All" : classes.find((c) => c.id === filterTabs[filterIdx + 1])?.displayName ?? "All")
    : null;

  return (
    <div onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
      <Section title={`Students (${students.length})`}>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => openSheet({ type: "student" })}
        >
          + Add
        </button>
      </Section>
      <Search
        value={search}
        onChange={setSearch}
        placeholder="Search name, roll or PEN..."
      />
      <div className="chip-row">
        <button
          className={`chip ${!classFilter ? "active" : ""}`}
          onClick={() => setClassFilter("")}
        >
          All
        </button>
        {classes.map((cls) => (
          <button
            key={cls.id}
            className={`chip ${classFilter === cls.id ? "active" : ""}`}
            onClick={() => setClassFilter(cls.id)}
          >
            {cls.displayName}
          </button>
        ))}
      </div>

      {/* Swipe hint */}
      {classes.length > 0 && (
        <div className="swipe-hint" style={{ justifyContent: "space-between", marginBottom: 4 }}>
          {prevClass != null && <span>‹ {prevClass}</span>}
          <span style={{ flex: 1 }} />
          {nextClass != null && <span>{nextClass} ›</span>}
        </div>
      )}

      {!students.length ? (
        <Empty
          title="No students found"
          sub="Tap + Add to begin"
          icon="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"
        />
      ) : (
        students.map((s) => {
          const cls = classes.find((c) => c.id === s.classId);
          return (
            <ListItem
              key={s.id}
              onClick={() => openSheet({ type: "studentProfile", item: s })}
              avatar={
                s.photo ? <img src={s.photo} /> : s.name.charAt(0).toUpperCase()
              }
              title={s.name}
              sub={`${cls?.displayName || "—"}${s.rollNo ? " · Roll " + s.rollNo : ""}`}
              extra={(() => {
                const contact = s.fatherMobile || s.motherMobile || s.guardianMobile;
                const guardian = s.fatherName || s.motherName || s.guardianName;
                if (!contact && !guardian) return null;
                return `${contact ? "📱 " + contact : ""}${contact && guardian ? " · " : ""}${guardian || ""}`;
              })()}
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
          );
        })
      )}
    </div>
  );
}

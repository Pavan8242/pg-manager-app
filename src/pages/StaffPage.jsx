import React, { useMemo, useState } from "react";
import { DB } from "../db.js";
import { money } from "../utils.js";
import {
  Section,
  ListItem,
  Empty,
  Search,
  StatCard,
} from "../components/UI.jsx";

export function StaffPage({ tick, openSheet }) {
  const [search, setSearch] = useState("");
  const staff = useMemo(
    () =>
      DB.getStaff().filter(
        (s) =>
          !search ||
          s.name.toLowerCase().includes(search.toLowerCase()) ||
          (s.designation || "").toLowerCase().includes(search.toLowerCase()),
      ),
    [tick, search],
  );
  const allStaff = useMemo(() => DB.getStaff(), [tick]);
  const payroll = useMemo(
    () => allStaff.reduce((s, i) => s + Number(i.salary || 0), 0),
    [allStaff],
  );
  const teachingCount = allStaff.filter((s) => s.staffType === "Teaching").length;
  const nonTeachingCount = allStaff.filter((s) => s.staffType === "Non-Teaching").length;

  return (
    <>
      <Section title="Staff">
        <button
          className="btn btn-primary btn-sm"
          onClick={() => openSheet({ type: "staff" })}
        >
          + Add Staff
        </button>
      </Section>

      {/* Primary stats */}
      <div className="stat-grid">
        <StatCard label="Total Staff" value={allStaff.length} />
        <StatCard label="Payroll / mo" value={money(payroll)} cls="orange" />
      </div>

      {/* Secondary mini stats */}
      <div className="stat-grid sm" style={{ marginTop: -4 }}>
        <StatCard label="Teaching" value={teachingCount} cls="green" />
        <StatCard label="Non-Teaching" value={nonTeachingCount} cls="" />
      </div>
      <Search
        value={search}
        onChange={setSearch}
        placeholder="Search staff..."
      />
      {!staff.length ? (
        <Empty
          title="No staff added"
          sub="Add teachers and school staff"
          icon="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"
        />
      ) : (
        staff.map((s) => (
          <ListItem
            key={s.id}
            onClick={() => openSheet({ type: "staffProfile", item: s })}
            avatar={
              s.photo ? <img src={s.photo} alt="" /> : s.name.charAt(0).toUpperCase()
            }
            title={s.name}
            sub={`${s.designation || "Staff"} · ${s.staffType}`}
            extra={s.mobile || ""}
            actions={
              <button
                className="icon-btn"
                title="Edit staff"
                onClick={() => openSheet({ type: "staff", item: s })}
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
    </>
  );
}

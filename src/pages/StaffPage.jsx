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

export function StaffPage({ tick, refresh, toast, openSheet, askConfirm }) {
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
  const payroll = useMemo(
    () => DB.getStaff().reduce((s, i) => s + Number(i.salary || 0), 0),
    [tick],
  );

  function remove(id) {
    const s = DB.getStaffById(id);
    askConfirm("Delete Staff", `Delete ${s.name}?`, () => {
      DB.deleteStaff(id);
      toast("Staff deleted");
      refresh();
    });
  }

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
      <div className="stat-grid">
        <StatCard label="Total Staff" value={DB.getStaff().length} />
        <StatCard
          label="Teachers"
          value={DB.getStaff().filter((s) => s.staffType === "Teaching").length}
          cls="green"
        />
        <StatCard label="Payroll/mo" value={money(payroll)} cls="orange" />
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
            avatar={s.name.charAt(0).toUpperCase()}
            title={s.name}
            sub={`${s.designation || "Staff"} · ${s.staffType}`}
            extra={s.mobile || ""}
            actions={
              <>
                <button
                  className="btn btn-outline btn-xs"
                  onClick={() => openSheet({ type: "staffProfile", item: s })}
                >
                  View
                </button>
                <button
                  className="btn btn-ghost   btn-xs"
                  onClick={() => openSheet({ type: "staff", item: s })}
                >
                  Edit
                </button>
                <button
                  className="btn btn-danger  btn-xs"
                  onClick={() => remove(s.id)}
                >
                  Delete
                </button>
              </>
            }
          />
        ))
      )}
    </>
  );
}

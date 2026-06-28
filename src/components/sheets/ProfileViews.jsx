import React, { useState } from "react";
import { DB } from "../../db.js";
import { money } from "../../utils.js";
import { StatCard, DetailCell } from "../UI.jsx";

/* ── STUDENT PROFILE ── */
export function StudentProfile({ student }) {
  const cls         = DB.getClassById(student.classId);
  const structure   = DB.getFeeStructureByClass(student.classId);
  const concessions = DB.getConcessionsByStudent(student.id);
  const { totalOwed: total, totalPaid: paid, pending } =
    DB.getStudentFeeSummary(student.id, structure, concessions);
  const [fullPhoto, setFullPhoto] = useState(false);

  const FIELDS = [
    "dob", "admissionDate", "gender", "bloodGroup", "aadhaar",
    "fatherName", "fatherMobile", "motherName", "motherMobile",
    "guardianName", "guardianMobile", "socialCategory", "minority",
    "disability", "bpl", "scholarship", "medium",
  ];

  return (
    <>
      {fullPhoto && student.photo && (
        <div
          onClick={() => setFullPhoto(false)}
          onTouchMove={(e) => e.preventDefault()}
          style={{
            position: "fixed", inset: 0, zIndex: 9999,
            background: "rgba(0,0,0,0.45)",
            backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)",
            display: "flex", alignItems: "center", justifyContent: "center",
            overscrollBehavior: "none", touchAction: "none",
          }}
        >
          <img src={student.photo} alt={student.name}
            style={{ maxWidth: "92vw", maxHeight: "82vh", borderRadius: 16, objectFit: "contain", boxShadow: "0 8px 40px rgba(0,0,0,0.6)" }} />
          <div style={{ position: "absolute", bottom: 32, color: "rgba(255,255,255,0.7)", fontSize: 13 }}>
            Tap anywhere to close
          </div>
        </div>
      )}

      <div className="text-center" style={{ marginBottom: 16 }}>
        <div className="avatar" onClick={() => student.photo && setFullPhoto(true)}
          style={{ width: 70, height: 70, fontSize: 26, margin: "0 auto 10px", cursor: student.photo ? "pointer" : "default" }}>
          {student.photo ? <img src={student.photo} /> : student.name.charAt(0)}
        </div>
        <div className="font-bold" style={{ fontSize: 19 }}>{student.name}</div>
        <span className="badge badge-blue">{cls?.displayName || "—"}</span>
        {student.rollNo && (
          <span className="badge badge-gray" style={{ marginLeft: 6 }}>Roll {student.rollNo}</span>
        )}
      </div>

      <div className="detail-grid">
        {FIELDS.map((k) => (
          <DetailCell key={k} label={k}
            value={k.includes("Date") || k === "dob" ? DB.fmtDate(student[k]) : student[k]} />
        ))}
      </div>

      {student.address && (
        <>
          <div className="divider" />
          <div className="text-muted text-xs mb-8">ADDRESS</div>
          <div className="font-bold mb-8">{student.address}</div>
        </>
      )}

      <div className="stat-grid">
        <StatCard label="Fees Paid" value={money(paid)} cls="green" />
        <StatCard label="Pending" value={money(pending)} cls={pending > 0 ? "orange" : ""} />
      </div>
    </>
  );
}

/* ── STAFF PROFILE ── */
export function StaffProfile({ staff }) {
  const [fullPhoto, setFullPhoto] = useState(false);
  const FIELDS = [
    "staffType", "designation", "salary", "mobile", "email",
    "qualification", "joinDate", "aadhaar", "bankAccount",
  ];

  return (
    <>
      {fullPhoto && staff.photo && (
        <div
          onClick={() => setFullPhoto(false)}
          onTouchMove={(e) => e.preventDefault()}
          style={{
            position: "fixed", inset: 0, zIndex: 9999,
            background: "rgba(0,0,0,0.45)",
            backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)",
            display: "flex", alignItems: "center", justifyContent: "center",
            overscrollBehavior: "none", touchAction: "none",
          }}
        >
          <img src={staff.photo} alt={staff.name}
            style={{ maxWidth: "92vw", maxHeight: "82vh", borderRadius: 16, objectFit: "contain", boxShadow: "0 8px 40px rgba(0,0,0,0.6)" }} />
          <div style={{ position: "absolute", bottom: 32, color: "rgba(255,255,255,0.7)", fontSize: 13 }}>
            Tap anywhere to close
          </div>
        </div>
      )}

      <div className="text-center" style={{ marginBottom: 16 }}>
        <div className="avatar" onClick={() => staff.photo && setFullPhoto(true)}
          style={{ width: 70, height: 70, fontSize: 26, margin: "0 auto 10px", cursor: staff.photo ? "pointer" : "default", overflow: "hidden" }}>
          {staff.photo
            ? <img src={staff.photo} alt={staff.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            : staff.name.charAt(0).toUpperCase()}
        </div>
        <div className="font-bold" style={{ fontSize: 19 }}>{staff.name}</div>
        <span className="badge badge-blue">{staff.designation}</span>
      </div>

      <div className="detail-grid">
        {FIELDS.map((k) => (
          <DetailCell key={k} label={k}
            value={k === "salary" ? money(staff[k]) : k === "joinDate" ? DB.fmtDate(staff[k]) : staff[k]} />
        ))}
      </div>

      {staff.address && (
        <>
          <div className="divider" />
          <div className="text-muted text-xs mb-8">ADDRESS</div>
          <div className="font-bold mb-8">{staff.address}</div>
        </>
      )}
    </>
  );
}

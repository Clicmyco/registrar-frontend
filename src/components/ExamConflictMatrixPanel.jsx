// src/components/ExamConflictMatrixPanel.jsx
import { useState, useEffect } from "react";
import { getExamConflictMatrix, exportMasterExamTimetableCsv } from "../services/api";

export default function ExamConflictMatrixPanel({
  selectedTermId = "",
  courses = [],
  refreshTrigger = 0,
  canEdit = false,
  onEditExam = null,
}) {
  const [matrix, setMatrix] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState("");

  const loadMatrix = async () => {
    setIsLoading(true);
    setError("");
    try {
      const data = await getExamConflictMatrix(selectedTermId || null);
      setMatrix(data);
    } catch (err) {
      setError(err.message || "Failed to load final exam conflict matrix.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMatrix();
  }, [selectedTermId, refreshTrigger]);

  const handleExportMasterCsv = async () => {
    setIsExporting(true);
    setError("");
    try {
      await exportMasterExamTimetableCsv(selectedTermId || null);
    } catch (err) {
      setError(err.message || "Failed to export master exam timetable CSV.");
    } finally {
      setIsExporting(false);
    }
  };

  const openCourseEditor = (courseId) => {
    if (typeof onEditExam !== "function") return;
    const match = courses.find((c) => c.id === courseId);
    if (match) onEditExam(match);
  };

  const studentConflicts = matrix?.studentConflicts || [];
  const roomConflicts = matrix?.roomConflicts || [];
  const roomOccupancies = matrix?.roomOccupancies || [];
  const totalClashes = studentConflicts.length + roomConflicts.length;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
            Examination Timetable Audit
          </div>
          <h3 className="text-base font-bold text-slate-900">
            Final Exam Schedule, Hall Occupancy &amp; Conflict Matrix
          </h3>
          <p className="text-xs text-slate-500">
            Monitors date-by-hall seat occupancy, student exam clashes, and double-bookings
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadMatrix}
            disabled={isLoading}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-teal-700 hover:bg-teal-50 disabled:opacity-50 transition"
          >
            <i className="fa-solid fa-rotate mr-1.5"></i>
            {isLoading ? "Scanning..." : "Scan Conflicts"}
          </button>

          <button
            type="button"
            onClick={handleExportMasterCsv}
            disabled={isLoading || isExporting}
            className="px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 disabled:opacity-50 transition"
          >
            <i className="fa-solid fa-file-csv mr-1.5"></i>
            {isExporting ? "Exporting..." : "Export Master Exam CSV"}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-[11px] font-semibold uppercase text-slate-500">
            Scheduled Exams
          </div>
          <div className="text-xl font-extrabold text-slate-900 mt-0.5">
            {matrix?.scheduledCoursesCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Courses with assigned date &amp; time
          </div>
        </div>

        <div
          className={`p-3.5 rounded-xl border ${
            studentConflicts.length > 0
              ? "bg-rose-50 border-rose-200"
              : "bg-emerald-50/60 border-emerald-200"
          }`}
        >
          <div className="text-[11px] font-semibold uppercase text-slate-600">
            Student Exam Clashes
          </div>
          <div
            className={`text-xl font-extrabold mt-0.5 ${
              studentConflicts.length > 0 ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            {studentConflicts.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Enrolled student double-bookings
          </div>
        </div>

        <div
          className={`p-3.5 rounded-xl border ${
            roomConflicts.length > 0
              ? "bg-amber-50 border-amber-200"
              : "bg-emerald-50/60 border-emerald-200"
          }`}
        >
          <div className="text-[11px] font-semibold uppercase text-slate-600">
            Exam Hall Collisions
          </div>
          <div
            className={`text-xl font-extrabold mt-0.5 ${
              roomConflicts.length > 0 ? "text-amber-800" : "text-emerald-700"
            }`}
          >
            {roomConflicts.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Overlapping room assignments
          </div>
        </div>
      </div>

      {!isLoading && matrix && totalClashes === 0 && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <i className="fa-solid fa-circle-check text-emerald-600"></i>
          <span>
            Zero student exam clashes or room double-bookings detected across{" "}
            <strong>{matrix.scheduledCoursesCount}</strong> scheduled exam(s).
          </span>
        </div>
      )}

      {/* Exam Hall Collisions */}
      {roomConflicts.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wide text-amber-800">
            <i className="fa-solid fa-building-circle-exclamation mr-1.5"></i>
            Exam Hall Double-Bookings ({roomConflicts.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase">
                  <th className="py-2 px-2">Exam Hall</th>
                  <th className="py-2 px-2">Date</th>
                  <th className="py-2 px-2">Course A</th>
                  <th className="py-2 px-2">Course B</th>
                  {canEdit && <th className="py-2 px-2 text-right">Resolve</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {roomConflicts.map((rc, idx) => (
                  <tr key={idx} className="bg-amber-50/40">
                    <td className="py-2 px-2 font-semibold text-slate-900">{rc.examRoom}</td>
                    <td className="py-2 px-2 font-mono">{rc.examDate}</td>
                    <td className="py-2 px-2">
                      <span className="font-mono font-bold text-indigo-700">{rc.courseACode}</span>{" "}
                      ({rc.courseAStartTime?.slice(0, 5)}–{rc.courseAEndTime?.slice(0, 5)})
                    </td>
                    <td className="py-2 px-2">
                      <span className="font-mono font-bold text-indigo-700">{rc.courseBCode}</span>{" "}
                      ({rc.courseBStartTime?.slice(0, 5)}–{rc.courseBEndTime?.slice(0, 5)})
                    </td>
                    {canEdit && (
                      <td className="py-2 px-2 text-right space-x-1.5">
                        <button
                          type="button"
                          onClick={() => openCourseEditor(rc.courseAId)}
                          className="px-2 py-1 rounded bg-white border border-slate-300 hover:bg-slate-50 font-semibold text-slate-700"
                        >
                          Edit {rc.courseACode}
                        </button>
                        <button
                          type="button"
                          onClick={() => openCourseEditor(rc.courseBId)}
                          className="px-2 py-1 rounded bg-white border border-slate-300 hover:bg-slate-50 font-semibold text-slate-700"
                        >
                          Edit {rc.courseBCode}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Student Exam Clashes */}
      {studentConflicts.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wide text-rose-800">
            <i className="fa-solid fa-triangle-exclamation mr-1.5"></i>
            Student Exam Time Clashes ({studentConflicts.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase">
                  <th className="py-2 px-2">Student</th>
                  <th className="py-2 px-2">Exam Date</th>
                  <th className="py-2 px-2">Conflicting Exam 1</th>
                  <th className="py-2 px-2">Conflicting Exam 2</th>
                  {canEdit && <th className="py-2 px-2 text-right">Resolve</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {studentConflicts.map((sc, idx) => (
                  <tr key={idx} className="bg-rose-50/40">
                    <td className="py-2 px-2">
                      <div className="font-semibold text-slate-900">{sc.studentName}</div>
                      <div className="text-[11px] text-slate-500">{sc.studentEmail}</div>
                    </td>
                    <td className="py-2 px-2 font-mono font-semibold">{sc.examDate}</td>
                    <td className="py-2 px-2">
                      <span className="font-mono font-bold text-rose-800">{sc.courseACode}</span>{" "}
                      ({sc.courseAStartTime?.slice(0, 5)}–{sc.courseAEndTime?.slice(0, 5)})
                      {sc.courseARoom ? ` • ${sc.courseARoom}` : ""}
                    </td>
                    <td className="py-2 px-2">
                      <span className="font-mono font-bold text-rose-800">{sc.courseBCode}</span>{" "}
                      ({sc.courseBStartTime?.slice(0, 5)}–{sc.courseBEndTime?.slice(0, 5)})
                      {sc.courseBRoom ? ` • ${sc.courseBRoom}` : ""}
                    </td>
                    {canEdit && (
                      <td className="py-2 px-2 text-right space-x-1.5">
                        <button
                          type="button"
                          onClick={() => openCourseEditor(sc.courseAId)}
                          className="px-2 py-1 rounded bg-white border border-slate-300 hover:bg-slate-50 font-semibold text-slate-700"
                        >
                          Edit {sc.courseACode}
                        </button>
                        <button
                          type="button"
                          onClick={() => openCourseEditor(sc.courseBId)}
                          className="px-2 py-1 rounded bg-white border border-slate-300 hover:bg-slate-50 font-semibold text-slate-700"
                        >
                          Edit {sc.courseBCode}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Hall & Date Seat Occupancy Matrix */}
      {roomOccupancies.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-wide text-slate-700">
              <i className="fa-solid fa-door-open mr-1.5 text-teal-700"></i>
              Hall &amp; Date Seat Occupancy Matrix ({roomOccupancies.length} slot{roomOccupancies.length === 1 ? "" : "s"})
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                <tr>
                  <th className="py-2.5 px-3">Exam Date</th>
                  <th className="py-2.5 px-3">Exam Hall / Room</th>
                  <th className="py-2.5 px-3">Time Slot</th>
                  <th className="py-2.5 px-3">Scheduled Courses</th>
                  <th className="py-2.5 px-3">Candidates / Cap.</th>
                  <th className="py-2.5 px-3">Occupancy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {roomOccupancies.map((occ, idx) => {
                  const pct = occ.occupancyPercent ?? 0;
                  const barColor = occ.hasRoomConflict
                    ? "bg-amber-500"
                    : pct >= 90
                    ? "bg-rose-500"
                    : pct >= 65
                    ? "bg-teal-600"
                    : "bg-indigo-600";

                  return (
                    <tr
                      key={`${occ.examDate}-${occ.examRoom}-${occ.examStartTime}-${idx}`}
                      className={occ.hasRoomConflict ? "bg-amber-50/40" : "hover:bg-slate-50/70"}
                    >
                      <td className="py-2.5 px-3 font-mono font-semibold text-slate-800 whitespace-nowrap">
                        {occ.examDate}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        <div className="flex items-center gap-1.5">
                          <span>{occ.examRoom}</span>
                          {occ.hasRoomConflict && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold">
                              COLLISION
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">
                        {occ.examStartTime?.slice(0, 5)}–{occ.examEndTime?.slice(0, 5)}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-mono font-bold text-indigo-700">
                          {(occ.courseCodes || []).join(", ")}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-xs">
                          {(occ.courseTitles || []).join(" • ")}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-800 whitespace-nowrap">
                        <strong>{occ.enrolledCandidates}</strong> / {occ.totalSectionCapacity}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-2 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${barColor}`}
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                          <span className="font-mono font-semibold text-slate-700">{pct}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
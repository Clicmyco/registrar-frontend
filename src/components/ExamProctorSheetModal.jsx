// src/components/ExamProctorSheetModal.jsx
import { useState, useEffect } from "react";
import { getCourseProctorSheet } from "../services/api";

export default function ExamProctorSheetModal({
  isOpen,
  onClose,
  courseId,
}) {
  const [sheet, setSheet] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !courseId) return;
    let active = true;
    setIsLoading(true);
    setError("");

    getCourseProctorSheet(courseId)
      .then((data) => {
        if (active) setSheet(data);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load exam proctor sheet.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, courseId]);

  if (!isOpen || !courseId) return null;

  const students = sheet?.students || [];

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs overflow-y-auto p-4 sm:p-6"
    >
      <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full mx-auto my-4 p-6 shadow-xl space-y-5">
        {/* Header Bar */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
              HSIS University • Examination Invigilation Record
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">
              Final Exam Attendance &amp; Proctor Sign-In Sheet
            </h3>
            {sheet && (
              <p className="text-xs text-slate-500 mt-0.5">
                {sheet.courseCode} — {sheet.courseTitle}
                {sheet.termName ? ` • ${sheet.termName} (${sheet.termCode})` : ""}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
            >
              <i className="fa-solid fa-arrow-left mr-1.5"></i>
              Back
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              disabled={isLoading || !sheet}
              className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold transition shadow-2xs"
            >
              <i className="fa-solid fa-print mr-1.5"></i>
              Print Proctor Sheet
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="py-10 text-center text-xs text-slate-500">
            Generating proctor attendance sheet...
          </div>
        ) : error ? (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
            {error}
          </div>
        ) : sheet ? (
          <>
            {/* Exam Session & Clearance Metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <div className="text-[11px] text-slate-500 uppercase font-semibold">
                  Instructor / Invigilator
                </div>
                <div className="font-bold text-slate-900 mt-0.5">{sheet.instructorName}</div>
                <div className="text-slate-500 truncate">{sheet.instructorEmail || "—"}</div>
              </div>

              <div>
                <div className="text-[11px] text-slate-500 uppercase font-semibold">
                  Exam Date &amp; Time
                </div>
                {sheet.scheduled ? (
                  <>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {sheet.examDate}
                    </div>
                    <div className="font-mono text-slate-600">
                      {sheet.examStartTime?.slice(0, 5)}–{sheet.examEndTime?.slice(0, 5)}
                    </div>
                  </>
                ) : (
                  <div className="font-semibold text-amber-700 mt-0.5">Not Scheduled Yet</div>
                )}
              </div>

              <div>
                <div className="text-[11px] text-slate-500 uppercase font-semibold">
                  Exam Hall / Room
                </div>
                <div className="font-bold text-slate-900 mt-0.5">
                  {sheet.scheduled ? sheet.examRoom || "TBA" : "—"}
                </div>
                <div className="text-slate-500">{sheet.credits} Credit Hours</div>
              </div>

              <div>
                <div className="text-[11px] text-slate-500 uppercase font-semibold">
                  Candidate Clearance
                </div>
                <div className="font-bold text-slate-900 mt-0.5">
                  {sheet.clearedCount} / {sheet.enrolledCount} Cleared
                </div>
                {sheet.holdFlaggedCount > 0 ? (
                  <div className="text-rose-700 font-semibold">
                    {sheet.holdFlaggedCount} Hold Flagged
                  </div>
                ) : (
                  <div className="text-emerald-700 font-medium">All Candidates Cleared</div>
                )}
              </div>
            </div>

            {!sheet.scheduled && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
                <i className="fa-solid fa-circle-info mr-1.5"></i>
                Final exam date and hall have not been published by the Registrar yet. Roster clearance status is shown below for advance verification.
              </div>
            )}

            {sheet.holdFlaggedCount > 0 && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                <i className="fa-solid fa-triangle-exclamation mr-1.5"></i>
                {sheet.holdFlaggedCount} enrolled candidate(s) have an active Registrar hold. Verify temporary exam clearance authorization before issuing an exam booklet.
              </div>
            )}

            {/* Attendance & Signature Table */}
            {students.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No actively enrolled students in this section.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b-2 border-slate-300 text-slate-600 uppercase bg-slate-50">
                      <th className="py-2.5 px-2 w-10">#</th>
                      <th className="py-2.5 px-2">Student ID</th>
                      <th className="py-2.5 px-2">Candidate Name &amp; Email</th>
                      <th className="py-2.5 px-2">Clearance</th>
                      <th className="py-2.5 px-2 w-24">Desk #</th>
                      <th className="py-2.5 px-2 w-28">Booklet ID</th>
                      <th className="py-2.5 px-2 w-40">Candidate Signature</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {students.map((s, idx) => (
                      <tr
                        key={s.enrollmentId || s.studentId}
                        className={s.hasActiveHold ? "bg-rose-50/50" : ""}
                      >
                        <td className="py-3 px-2 font-mono text-slate-500">{idx + 1}</td>
                        <td className="py-3 px-2 font-mono font-bold text-slate-800">
                          #{s.studentId}
                        </td>
                        <td className="py-3 px-2">
                          <div className="font-semibold text-slate-900">{s.studentName}</div>
                          <div className="text-[11px] text-slate-500">{s.studentEmail}</div>
                        </td>
                        <td className="py-3 px-2">
                          {s.hasActiveHold ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                              <i className="fa-solid fa-ban mr-1"></i>
                              Hold Flagged
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              <i className="fa-solid fa-check mr-1"></i>
                              Cleared
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-2">
                          <div className="h-5 border-b border-dashed border-slate-400"></div>
                        </td>
                        <td className="py-3 px-2">
                          <div className="h-5 border-b border-dashed border-slate-400"></div>
                        </td>
                        <td className="py-3 px-2">
                          <div className="h-5 border-b border-slate-400"></div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Proctor Sign-Off Footer */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200 text-xs text-slate-600">
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-500">
                  Lead Proctor / Invigilator Name
                </div>
                <div className="h-6 border-b border-slate-400 mt-1"></div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-500">
                  Proctor Signature
                </div>
                <div className="h-6 border-b border-slate-400 mt-1"></div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-500">
                  Scripts Collected / Verified At
                </div>
                <div className="h-6 border-b border-slate-400 mt-1"></div>
              </div>
            </div>
          </>
        ) : null}

        {/* Bottom Back / Print Footer */}
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition"
          >
            <i className="fa-solid fa-arrow-left mr-1.5"></i>
            Back to Gradebook
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={isLoading || !sheet}
            className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold transition shadow-2xs"
          >
            <i className="fa-solid fa-print mr-1.5"></i>
            Print Proctor Sheet
          </button>
        </div>
      </div>
    </div>
  );
}
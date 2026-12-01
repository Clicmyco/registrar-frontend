// src/components/StudentExamAdmissionSlipModal.jsx
import { useState, useEffect } from "react";
import { getMyExamSchedule } from "../services/api";

export default function StudentExamAdmissionSlipModal({
  isOpen,
  onClose,
  selectedTermId = "",
}) {
  const [slip, setSlip] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setIsLoading(true);
    setError("");

    getMyExamSchedule(selectedTermId || null)
      .then((data) => {
        if (active) setSlip(data);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load exam admission slip.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, selectedTermId]);

  if (!isOpen) return null;

  const exams = slip?.exams || [];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full p-6 shadow-xl space-y-5 my-8">
        {/* Top Bar */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
              HSIS University • Office of the Registrar
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">
              Official Final Examination Admission Slip
            </h3>
            {slip && (
              <p className="text-xs text-slate-500 mt-0.5">
                {slip.termLabel} • Issued{" "}
                {slip.generatedAt ? new Date(slip.generatedAt).toLocaleString() : "Now"}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              disabled={isLoading || !slip}
              className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold transition shadow-2xs"
            >
              <i className="fa-solid fa-print mr-1.5"></i>
              Print Admission Slip
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="py-10 text-center text-xs text-slate-500">
            Generating examination schedule...
          </div>
        ) : error ? (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
            {error}
          </div>
        ) : slip ? (
          <>
            {/* Student Identity & Clearance Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <div className="text-[11px] text-slate-500 uppercase font-semibold">Student</div>
                <div className="font-bold text-slate-900 text-sm mt-0.5">{slip.studentName}</div>
                <div className="text-slate-500">{slip.studentEmail}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 uppercase font-semibold">
                  Exam Coverage
                </div>
                <div className="font-bold text-slate-900 text-sm mt-0.5">
                  {slip.scheduledExamCount} / {slip.enrolledCourseCount} Scheduled
                </div>
                <div className="text-slate-500">Actively enrolled courses</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 uppercase font-semibold">
                  Clearance Status
                </div>
                <div className="mt-1">
                  {slip.hasActiveHold ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
                      <i className="fa-solid fa-ban mr-1"></i>
                      Hold Active — Clearance Required
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      <i className="fa-solid fa-circle-check mr-1"></i>
                      Cleared for Exam Entry
                    </span>
                  )}
                </div>
              </div>
            </div>

            {slip.conflictCount > 0 && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                <i className="fa-solid fa-triangle-exclamation mr-1.5"></i>
                Notice: {slip.conflictCount} overlapping exam time conflict(s) detected on your schedule. Contact the Office of the Registrar immediately.
              </div>
            )}

            {exams.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No actively enrolled courses found for this semester.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase">
                      <th className="py-2.5 px-2">Course</th>
                      <th className="py-2.5 px-2">Title</th>
                      <th className="py-2.5 px-2 text-center">Cr.</th>
                      <th className="py-2.5 px-2">Exam Date</th>
                      <th className="py-2.5 px-2">Time Slot</th>
                      <th className="py-2.5 px-2">Exam Hall</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {exams.map((item) => (
                      <tr
                        key={item.courseId}
                        className={item.hasConflict ? "bg-rose-50/60" : ""}
                      >
                        <td className="py-2.5 px-2 font-mono font-bold text-indigo-700">
                          {item.courseCode}
                          {item.hasConflict && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px]">
                              CLASH
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 font-medium text-slate-900">
                          <div>{item.courseTitle}</div>
                          <div className="text-[11px] text-slate-500">
                            Instructor: {item.instructorName || "TBA"}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-center font-semibold text-slate-600">
                          {item.credits}
                        </td>
                        <td className="py-2.5 px-2 font-mono font-semibold text-slate-800">
                          {item.scheduled ? item.examDate : "TBA"}
                        </td>
                        <td className="py-2.5 px-2 font-mono text-slate-700">
                          {item.scheduled
                            ? `${item.examStartTime?.slice(0, 5)}–${item.examEndTime?.slice(0, 5)}`
                            : "Not Scheduled"}
                        </td>
                        <td className="py-2.5 px-2 font-semibold text-slate-800">
                          {item.scheduled ? item.examRoom || "TBA" : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="text-[11px] text-slate-500 border-t border-slate-100 pt-3 flex flex-wrap justify-between gap-2">
              <span>Present your University Photo ID alongside this slip at the exam hall.</span>
              <span>Student ID: #{slip.studentId}</span>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
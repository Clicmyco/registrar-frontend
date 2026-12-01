// src/components/AcademicStandingPanel.jsx
import { useState, useEffect } from "react";
import {
  previewTermAcademicStanding,
  evaluateTermAcademicStanding,
  exportTermStandingCsv,
} from "../services/api";

const standingBadgeStyles = {
  "Dean's List": "bg-indigo-50 text-indigo-800 border-indigo-200",
  "Good Standing": "bg-emerald-50 text-emerald-800 border-emerald-200",
  "Academic Probation": "bg-rose-50 text-rose-800 border-rose-200",
  "In Progress (No Graded Credits)": "bg-slate-100 text-slate-600 border-slate-200",
};

export default function AcademicStandingPanel({ terms = [], onEvaluated = null }) {
  const [selectedTermId, setSelectedTermId] = useState("");
  const [placeProbationHolds, setPlaceProbationHolds] = useState(true);
  const [standingFilter, setStandingFilter] = useState("ALL");

  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!selectedTermId && Array.isArray(terms) && terms.length > 0) {
      const active = terms.find((t) => t.active) || terms[0];
      if (active) {
        setSelectedTermId(String(active.id));
      }
    }
  }, [terms]);

  const loadPreview = async (targetTermId = selectedTermId) => {
    if (!targetTermId) return;
    setIsLoading(true);
    setFeedback(null);
    try {
      const data = await previewTermAcademicStanding(targetTermId);
      setSummary(data);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Failed to preview term academic standing.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedTermId) {
      loadPreview(selectedTermId);
    }
  }, [selectedTermId]);

  const handleCommitEvaluation = async () => {
    if (!selectedTermId) return;
    setIsCommitting(true);
    setFeedback(null);

    try {
      const committed = await evaluateTermAcademicStanding(
        selectedTermId,
        placeProbationHolds
      );
      setSummary(committed);
      setFeedback({
        type: "success",
        text: `Official academic standing committed for ${committed.termName} (${committed.totalStudentsEvaluated} student(s) evaluated; ${committed.newProbationHoldsPlaced} new probation hold(s) placed).`,
      });
      if (typeof onEvaluated === "function") {
        onEvaluated(committed);
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Failed to commit academic standing evaluation.",
      });
    } finally {
      setIsCommitting(false);
    }
  };

  const [isExporting, setIsExporting] = useState(false);

const handleExportCsv = async () => {
  if (!selectedTermId) return;
  setIsExporting(true);
  setFeedback(null);
  try {
    await exportTermStandingCsv(selectedTermId);
  } catch (err) {
    setFeedback({
      type: "error",
      text: err.message || "Failed to export academic standing CSV.",
    });
  } finally {
    setIsExporting(false);
  }
};

  const students = summary?.students || [];
  const filteredStudents = students.filter((st) => {
    if (standingFilter === "ALL") return true;
    if (standingFilter === "IN_PROGRESS") {
      return st.academicStanding.startsWith("In Progress");
    }
    return st.academicStanding === standingFilter;
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
            End-of-Term Academic Standing Engine
          </div>
          <h3 className="text-base font-bold text-slate-900">
            Term Standing &amp; Probation Automation
          </h3>
          <p className="text-xs text-slate-500">
            Preview term/cumulative GPAs, award Dean&apos;s List honors (≥ 3.50 GPA &amp; 12+ Cr), and flag Academic Probation (&lt; 2.00 Cumul. GPA)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedTermId}
            onChange={(e) => setSelectedTermId(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Select Academic Term...</option>
            {terms.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.code}) {t.active ? "• Active" : ""}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={!selectedTermId || isLoading || isCommitting}
            onClick={() => loadPreview(selectedTermId)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 disabled:opacity-50 transition"
          >
            <i className="fa-solid fa-rotate mr-1"></i>
            {isLoading ? "Calculating..." : "Refresh Preview"}
          </button>
          <button
            type="button"
            disabled={!selectedTermId || isLoading || isCommitting || isExporting || students.length === 0}
            onClick={handleExportCsv}
            className="px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold disabled:opacity-50 transition"
          >
           <i className="fa-solid fa-file-csv mr-1.5"></i>
           {isExporting ? "Exporting..." : "Export CSV"}
          </button>

          <button
            type="button"
            disabled={!selectedTermId || isLoading || isCommitting || students.length === 0}
            onClick={handleCommitEvaluation}
            className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-semibold transition shadow-2xs"
          >
            <i className="fa-solid fa-scale-balanced mr-1.5"></i>
            {isCommitting ? "Committing..." : "Post Official Standings"}
          </button>
        </div>
      </div>

      {/* Hold Automation Option Bar */}
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none font-medium text-slate-800">
          <input
            type="checkbox"
            checked={placeProbationHolds}
            onChange={(e) => setPlaceProbationHolds(e.target.checked)}
            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span>
            Automatically place <code className="font-mono font-bold text-rose-700">ACADEMIC_PROBATION</code> advising holds when Cumulative GPA &lt; 2.00
          </span>
        </label>

        {summary && (
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
              summary.previewOnly
                ? "bg-amber-50 text-amber-800 border-amber-200"
                : "bg-emerald-50 text-emerald-800 border-emerald-200"
            }`}
          >
            {summary.previewOnly ? "Dry-Run Preview (Uncommitted)" : "Official Standings Committed"}
          </span>
        )}
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-medium flex items-center justify-between ${
            feedback.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          <span>
            <i
              className={`fa-solid ${
                feedback.type === "error" ? "fa-circle-exclamation" : "fa-circle-check"
              } mr-1.5`}
            ></i>
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="font-bold ml-3 opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* Summary KPI Cards */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[11px] text-slate-500">Evaluated</div>
            <div className="text-base font-extrabold text-slate-900">
              {summary.totalStudentsEvaluated}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200">
            <div className="text-[11px] text-indigo-700 font-medium">Dean&apos;s List</div>
            <div className="text-base font-extrabold text-indigo-900">
              {summary.deansListCount}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <div className="text-[11px] text-emerald-700 font-medium">Good Standing</div>
            <div className="text-base font-extrabold text-emerald-900">
              {summary.goodStandingCount}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200">
            <div className="text-[11px] text-rose-700 font-medium">Academic Probation</div>
            <div className="text-base font-extrabold text-rose-900">
              {summary.probationCount}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200">
            <div className="text-[11px] text-amber-800 font-medium">New Holds Placed</div>
            <div className="text-base font-extrabold text-amber-900">
              {summary.newProbationHoldsPlaced}
            </div>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      {summary && students.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "ALL", label: `All (${students.length})` },
            { id: "Dean's List", label: `Dean's List (${summary.deansListCount})` },
            { id: "Good Standing", label: `Good Standing (${summary.goodStandingCount})` },
            { id: "Academic Probation", label: `Probation (${summary.probationCount})` },
            { id: "IN_PROGRESS", label: `In Progress (${summary.inProgressCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStandingFilter(tab.id)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold border transition ${
                standingFilter === tab.id
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Evaluated Students Table */}
      {isLoading && !summary ? (
        <div className="py-8 text-center text-xs text-slate-500">
          Evaluating student GPAs for selected term...
        </div>
      ) : !summary || students.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
          No actively enrolled students found for the selected academic term.
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <th className="py-2.5 px-3">Student</th>
                <th className="py-2.5 px-3 text-center">Term GPA (Cr.)</th>
                <th className="py-2.5 px-3 text-center">Cumul. GPA (Cr.)</th>
                <th className="py-2.5 px-3 text-center">Academic Standing</th>
                <th className="py-2.5 px-3 text-right">Probation Hold</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map((st) => (
                <tr key={st.studentId} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-slate-900">{st.studentName}</div>
                    <div className="text-[11px] text-slate-500">{st.studentEmail}</div>
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono">
                    <span className="font-bold text-slate-800">
                      {st.termAttemptedCredits > 0 ? st.termGpa.toFixed(2) : "—"}
                    </span>{" "}
                    <span className="text-slate-400">
                      ({st.termEarnedCredits}/{st.termAttemptedCredits})
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono">
                    <span className="font-bold text-indigo-800">
                      {st.cumulativeAttemptedCredits > 0 ? st.cumulativeGpa.toFixed(2) : "—"}
                    </span>{" "}
                    <span className="text-slate-400">
                      ({st.cumulativeEarnedCredits}/{st.cumulativeAttemptedCredits})
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        standingBadgeStyles[st.academicStanding] ||
                        "bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {st.academicStanding}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    {st.probationHoldNewlyPlaced ? (
                      <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold">
                        Newly Placed
                      </span>
                    ) : st.probationHoldActive ? (
                      <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                        Active Hold
                      </span>
                    ) : (
                      <span className="text-slate-400">None</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
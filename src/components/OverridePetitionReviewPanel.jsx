// src/components/OverridePetitionReviewPanel.jsx
import { useState, useEffect } from "react";
import {
  getAllOverridePetitions,
  resolveOverridePetition,
} from "../services/api";

const statusStyles = {
  PENDING: "bg-amber-50 text-amber-800 border-amber-200",
  APPROVED: "bg-emerald-50 text-emerald-800 border-emerald-200",
  REJECTED: "bg-rose-50 text-rose-800 border-rose-200",
};

export default function OverridePetitionReviewPanel({ onResolved }) {
  const [petitions, setPetitions] = useState([]);
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [isLoading, setIsLoading] = useState(false);
  const [reviewerNotes, setReviewerNotes] = useState({});
  const [creditOverrides, setCreditOverrides] = useState({});
  const [processingId, setProcessingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const loadPetitions = async (filter = statusFilter) => {
    setIsLoading(true);
    try {
      const data = await getAllOverridePetitions(filter);
      setPetitions(Array.isArray(data) ? data : []);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Failed to load course override petitions.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPetitions(statusFilter);
  }, [statusFilter]);

  const handleDecision = async (petition, approved) => {
    setProcessingId(petition.id);
    setFeedback(null);

    try {
      const note = (reviewerNotes[petition.id] || "").trim();
      const customMax = creditOverrides[petition.id]
        ? Number(creditOverrides[petition.id])
        : petition.requestedMaxCredits;

      await resolveOverridePetition(petition.id, {
        approved,
        approvedMaxCredits:
          approved && petition.petitionType === "CREDIT_OVERLOAD" ? customMax : null,
        reviewerNote: note || null,
      });

      setFeedback({
        type: "success",
        text: approved
          ? `Approved ${
              petition.petitionType === "PREREQUISITE_WAIVER"
                ? `${petition.courseCode} prerequisite waiver`
                : `${customMax}-credit overload`
            } for ${petition.studentName}.`
          : `Declined override petition from ${petition.studentName}.`,
      });

      await loadPetitions(statusFilter);
      if (typeof onResolved === "function") {
        onResolved();
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Failed to process override petition.",
      });
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
            Academic Exceptions &amp; Waivers
          </div>
          <h3 className="text-base font-bold text-slate-900">
            Course Override Petitions Queue
          </h3>
          <p className="text-xs text-slate-500">
            Review student prerequisite waivers and credit overload petitions above 19 credits
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-slate-50">
            {[
              { value: "PENDING", label: "Pending" },
              { value: "APPROVED", label: "Approved" },
              { value: "REJECTED", label: "Rejected" },
              { value: "", label: "All" },
            ].map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                  statusFilter === tab.value
                    ? "bg-white text-indigo-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => loadPetitions(statusFilter)}
            disabled={isLoading}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-indigo-600 hover:bg-indigo-50 transition"
          >
            <i className="fa-solid fa-rotate mr-1"></i>Refresh
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-medium flex items-center justify-between ${
            feedback.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="font-bold ml-3 opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="py-8 text-center text-xs text-slate-500">
          Loading override petitions...
        </div>
      ) : petitions.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
          No {statusFilter ? statusFilter.toLowerCase() : ""} course override petitions found.
        </div>
      ) : (
        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
          {petitions.map((p) => {
            const isPending = p.status === "PENDING";
            const isBusy = processingId === p.id;
            const isWaiver = p.petitionType === "PREREQUISITE_WAIVER";

            return (
              <div
                key={p.id}
                className="p-4 bg-white hover:bg-slate-50/60 transition flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {p.studentName}
                    </span>
                    <span className="text-xs text-slate-500">({p.studentEmail})</span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                        isWaiver
                          ? "bg-indigo-100 text-indigo-800"
                          : "bg-purple-100 text-purple-800"
                      }`}
                    >
                      {isWaiver ? "PREREQUISITE WAIVER" : "CREDIT OVERLOAD"}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                        statusStyles[p.status] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>

                  <div className="text-xs text-slate-700 font-medium">
                    {isWaiver ? (
                      <>
                        Target Course:{" "}
                        <span className="font-mono font-bold text-indigo-700">
                          {p.courseCode}
                        </span>{" "}
                        ({p.courseTitle})
                        {p.prerequisiteCourseCode && (
                          <span className="ml-2 px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[11px]">
                            Waives Prereq: {p.prerequisiteCourseCode}
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        Requested Credit Cap:{" "}
                        <span className="font-bold text-purple-700">
                          {p.requestedMaxCredits} Credits
                        </span>
                        {p.termName ? ` • Term: ${p.termName}` : ""}
                      </>
                    )}
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800">
                    <div className="font-semibold text-[11px] text-slate-500 mb-0.5">
                      Student Justification • Submitted{" "}
                      {new Date(p.submittedAt).toLocaleString()}
                    </div>
                    <p>{p.studentJustification}</p>
                  </div>

                  {!isPending && (
                    <div className="text-[11px] text-slate-500">
                      Reviewed by <strong className="text-slate-700">{p.reviewedByEmail}</strong>
                      {p.reviewedAt ? ` on ${new Date(p.reviewedAt).toLocaleString()}` : ""}
                      {p.reviewerNote ? ` — "${p.reviewerNote}"` : ""}
                    </div>
                  )}
                </div>

                {isPending && (
                  <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2 shrink-0 lg:w-72">
                    {!isWaiver && (
                      <div className="flex items-center justify-between gap-2 w-full">
                        <label className="text-[11px] font-semibold text-slate-600">
                          Approved Cap:
                        </label>
                        <select
                          value={creditOverrides[p.id] || p.requestedMaxCredits || 21}
                          onChange={(e) =>
                            setCreditOverrides((prev) => ({
                              ...prev,
                              [p.id]: e.target.value,
                            }))
                          }
                          className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                        >
                          {[20, 21, 22, 23, 24, 25, 26, 27].map((cr) => (
                            <option key={cr} value={cr}>
                              {cr} Credits
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <input
                      type="text"
                      maxLength={400}
                      value={reviewerNotes[p.id] || ""}
                      onChange={(e) =>
                        setReviewerNotes((prev) => ({
                          ...prev,
                          [p.id]: e.target.value,
                        }))
                      }
                      placeholder="Reviewer note (optional)..."
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />

                    <div className="flex items-center gap-2 w-full">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDecision(p, true)}
                        className="flex-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold transition"
                      >
                        <i className="fa-solid fa-check mr-1"></i>
                        {isBusy ? "..." : "Approve"}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDecision(p, false)}
                        className="flex-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 disabled:opacity-50 text-xs font-semibold transition"
                      >
                        <i className="fa-solid fa-xmark mr-1"></i>
                        Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
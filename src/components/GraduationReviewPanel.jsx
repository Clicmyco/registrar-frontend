// src/components/GraduationReviewPanel.jsx
import { useState, useEffect } from "react";
import {
  getAllGraduationPetitions,
  reviewGraduationPetition,
} from "../services/api";

const statusStyles = {
  PENDING: "bg-amber-50 text-amber-800 border-amber-200",
  APPROVED: "bg-indigo-50 text-indigo-800 border-indigo-200",
  CONFERRED: "bg-emerald-50 text-emerald-800 border-emerald-200",
  REJECTED: "bg-rose-50 text-rose-800 border-rose-200",
};

export default function GraduationReviewPanel({ canConfer = false, onUpdated }) {
  const [petitions, setPetitions] = useState([]);
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [isLoading, setIsLoading] = useState(false);
  const [reviewerNotes, setReviewerNotes] = useState({});
  const [processingId, setProcessingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const loadPetitions = async (filter = statusFilter) => {
    setIsLoading(true);
    try {
      const data = await getAllGraduationPetitions(filter);
      setPetitions(Array.isArray(data) ? data : []);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Failed to load graduation clearance petitions.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPetitions(statusFilter);
  }, [statusFilter]);

  const handleAction = async (petition, action) => {
    setProcessingId(petition.id);
    setFeedback(null);

    try {
      const note = (reviewerNotes[petition.id] || "").trim();
      await reviewGraduationPetition(petition.id, {
        action,
        reviewerNote: note,
      });

      const actionLabel =
        action === "CONFER"
          ? `Officially conferred ${petition.programName} upon ${petition.diplomaName}.`
          : action === "APPROVE"
          ? `Cleared graduation petition for ${petition.studentName}.`
          : `Declined graduation petition from ${petition.studentName}.`;

      setFeedback({ type: "success", text: actionLabel });
      await loadPetitions(statusFilter);
      if (typeof onUpdated === "function") {
        onUpdated();
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Failed to process graduation decision.",
      });
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            Commencement &amp; Degree Conferral
          </div>
          <h3 className="text-base font-bold text-slate-900">
            Graduation Clearance &amp; Conferral Queue
          </h3>
          <p className="text-xs text-slate-500">
            Verify graduating candidates and issue official Registrar degree conferral
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-slate-50">
            {[
              { value: "PENDING", label: "Pending" },
              { value: "APPROVED", label: "Cleared" },
              { value: "CONFERRED", label: "Conferred" },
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
          Loading graduation petitions...
        </div>
      ) : petitions.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
          No {statusFilter ? statusFilter.toLowerCase() : ""} graduation clearance petitions found.
        </div>
      ) : (
        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
          {petitions.map((p) => {
            const isPending = p.status === "PENDING";
            const isApproved = p.status === "APPROVED";
            const isActionable = isPending || (isApproved && canConfer);
            const isBusy = processingId === p.id;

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
                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono font-bold text-[10px]">
                      {p.programCode}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                        statusStyles[p.status] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>

                  <div className="text-xs text-slate-700 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>
                      <strong>Diploma Name:</strong> {p.diplomaName}
                    </span>
                    <span>
                      <strong>Credits:</strong> {p.completedCreditsSnapshot}/
                      {p.requiredCreditsSnapshot} Cr
                    </span>
                    <span>
                      <strong>GPA:</strong> {Number(p.cumulativeGpaSnapshot).toFixed(2)}
                    </span>
                    {p.targetTermName && (
                      <span>
                        <strong>Term:</strong> {p.targetTermName}
                      </span>
                    )}
                  </div>

                  {p.studentNote && (
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800">
                      <span className="font-semibold text-[11px] text-slate-500 mr-1.5">
                        Candidate Note:
                      </span>
                      {p.studentNote}
                    </div>
                  )}

                  <div className="text-[11px] text-slate-400">
                    Submitted {new Date(p.submittedAt).toLocaleString()}
                    {p.reviewedByEmail && (
                      <span>
                        {" "}
                        • Cleared by <strong className="text-slate-600">{p.reviewedByEmail}</strong>
                      </span>
                    )}
                    {p.conferredByEmail && (
                      <span>
                        {" "}
                        • Conferred by{" "}
                        <strong className="text-emerald-700">{p.conferredByEmail}</strong>
                      </span>
                    )}
                    {p.reviewerNote ? ` — "${p.reviewerNote}"` : ""}
                  </div>
                </div>

                {isActionable && (
                  <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2 shrink-0 lg:w-72">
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
                      placeholder="Clearance / conferral note (optional)..."
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />

                    <div className="flex items-center gap-2 w-full">
                      {isPending && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAction(p, "APPROVE")}
                          className="flex-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition"
                        >
                          <i className="fa-solid fa-check mr-1"></i>
                          {isBusy ? "..." : "Clear"}
                        </button>
                      )}

                      {canConfer && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAction(p, "CONFER")}
                          className="flex-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold transition"
                        >
                          <i className="fa-solid fa-graduation-cap mr-1"></i>
                          {isBusy ? "..." : "Confer"}
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAction(p, "REJECT")}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 disabled:opacity-50 text-xs font-semibold transition"
                      >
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
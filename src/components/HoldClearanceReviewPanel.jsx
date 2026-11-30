// src/components/HoldClearanceReviewPanel.jsx
import { useState, useEffect } from "react";
import {
  getAllHoldClearanceRequests,
  resolveHoldClearanceRequest,
} from "../services/api";

const statusStyles = {
  PENDING: "bg-amber-50 text-amber-800 border-amber-200",
  APPROVED: "bg-emerald-50 text-emerald-800 border-emerald-200",
  REJECTED: "bg-rose-50 text-rose-800 border-rose-200",
};

export default function HoldClearanceReviewPanel({ onResolved }) {
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [isLoading, setIsLoading] = useState(false);
  const [reviewerNotes, setReviewerNotes] = useState({});
  const [processingId, setProcessingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const loadRequests = async (filter = statusFilter) => {
    setIsLoading(true);
    try {
      const data = await getAllHoldClearanceRequests(filter);
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Failed to load hold clearance requests.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRequests(statusFilter);
  }, [statusFilter]);

  const handleDecision = async (req, approved) => {
    setProcessingId(req.id);
    setFeedback(null);

    try {
      const note = (reviewerNotes[req.id] || "").trim();
      await resolveHoldClearanceRequest(req.id, {
        approved,
        reviewerNote: note || null,
      });

      setFeedback({
        type: "success",
        text: approved
          ? `Approved clearance for ${req.studentName} and lifted ${req.holdType} hold.`
          : `Declined clearance request from ${req.studentName}.`,
      });

      await loadRequests(statusFilter);
      if (typeof onResolved === "function") {
        onResolved();
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Failed to process clearance decision.",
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
            Student Appeals &amp; Petitions
          </div>
          <h3 className="text-base font-bold text-slate-900">
            Hold Clearance Review Queue
          </h3>
          <p className="text-xs text-slate-500">
            Verify student clearance submissions; approving automatically lifts the linked registration hold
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
            onClick={() => loadRequests(statusFilter)}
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
          Loading hold clearance requests...
        </div>
      ) : requests.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
          No {statusFilter ? statusFilter.toLowerCase() : ""} hold clearance requests found.
        </div>
      ) : (
        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
          {requests.map((req) => {
            const isPending = req.status === "PENDING";
            const isBusy = processingId === req.id;

            return (
              <div
                key={req.id}
                className="p-4 bg-white hover:bg-slate-50/60 transition flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {req.studentName}
                    </span>
                    <span className="text-xs text-slate-500">({req.studentEmail})</span>
                    <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold uppercase text-[10px]">
                      {req.holdType} HOLD
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                        statusStyles[req.status] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-700">Hold Reason:</span>{" "}
                    {req.holdReason}
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800">
                    <div className="font-semibold text-[11px] text-slate-500 mb-0.5">
                      Student Statement • Submitted{" "}
                      {new Date(req.submittedAt).toLocaleString()}
                      {req.referenceNumber && (
                        <span className="ml-2 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono font-semibold">
                          Ref: {req.referenceNumber}
                        </span>
                      )}
                    </div>
                    <p>{req.studentStatement}</p>
                  </div>

                  {!isPending && (
                    <div className="text-[11px] text-slate-500">
                      Reviewed by <strong className="text-slate-700">{req.reviewedByEmail}</strong>
                      {req.reviewedAt ? ` on ${new Date(req.reviewedAt).toLocaleString()}` : ""}
                      {req.reviewerNote ? ` — "${req.reviewerNote}"` : ""}
                    </div>
                  )}
                </div>

                {isPending && (
                  <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2 shrink-0 lg:w-72">
                    <input
                      type="text"
                      maxLength={400}
                      value={reviewerNotes[req.id] || ""}
                      onChange={(e) =>
                        setReviewerNotes((prev) => ({
                          ...prev,
                          [req.id]: e.target.value,
                        }))
                      }
                      placeholder="Reviewer note (optional)..."
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <div className="flex items-center gap-2 w-full">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDecision(req, true)}
                        className="flex-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold transition"
                      >
                        <i className="fa-solid fa-check mr-1"></i>
                        {isBusy ? "..." : "Approve & Lift"}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDecision(req, false)}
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
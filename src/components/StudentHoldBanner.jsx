// src/components/StudentHoldBanner.jsx
import { useState, useEffect } from "react";
import {
  getMyActiveHolds,
  getMyHoldClearanceRequests,
  submitHoldClearanceRequest,
} from "../services/api";

export default function StudentHoldBanner() {
  const [holds, setHolds] = useState([]);
  const [requests, setRequests] = useState([]);
  const [bannerSuccess, setBannerSuccess] = useState("");

  // Modal State
  const [selectedHold, setSelectedHold] = useState(null);
  const [studentStatement, setStudentStatement] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");

  const loadHoldData = async () => {
    try {
      const [activeHolds, myRequests] = await Promise.all([
        getMyActiveHolds(),
        getMyHoldClearanceRequests().catch(() => []),
      ]);
      setHolds(Array.isArray(activeHolds) ? activeHolds : []);
      setRequests(Array.isArray(myRequests) ? myRequests : []);
    } catch {
      // Silently ignore for non-student roles
    }
  };

  useEffect(() => {
    loadHoldData();
  }, []);

  const openClearanceModal = (hold) => {
    setSelectedHold(hold);
    setStudentStatement("");
    setReferenceNumber("");
    setModalError("");
  };

  const closeClearanceModal = () => {
    if (isSubmitting) return;
    setSelectedHold(null);
    setModalError("");
  };

  const handleSubmitClearance = async (e) => {
    e.preventDefault();
    if (!selectedHold) return;

    if (!studentStatement.trim()) {
      setModalError("Please explain how you resolved the requirement for this hold.");
      return;
    }

    setIsSubmitting(true);
    setModalError("");

    try {
      await submitHoldClearanceRequest({
        holdId: selectedHold.id,
        studentStatement: studentStatement.trim(),
        referenceNumber: referenceNumber.trim() || null,
      });

      setBannerSuccess(
        `Clearance request submitted for your ${selectedHold.holdType} hold. Advising/Registrar staff will review it shortly.`
      );
      setSelectedHold(null);
      await loadHoldData();
    } catch (err) {
      setModalError(err.message || "Failed to submit hold clearance request.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (holds.length === 0) return null;

  return (
    <>
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-rose-600 text-white flex items-center justify-center text-sm font-bold shrink-0">
              !
            </span>
            <div>
              <h3 className="text-sm font-bold text-rose-900">
                Active Registration Hold{holds.length > 1 ? "s" : ""} on Your Account ({holds.length})
              </h3>
              <p className="text-xs text-rose-700">
                New course enrollment requests are blocked until the hold{holds.length > 1 ? "s" : ""} below{" "}
                {holds.length > 1 ? "are" : "is"} cleared by Advising or the Registrar.
              </p>
            </div>
          </div>
        </div>

        {bannerSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center justify-between">
            <span>
              <i className="fa-solid fa-circle-check mr-1.5"></i>
              {bannerSuccess}
            </span>
            <button
              type="button"
              onClick={() => setBannerSuccess("")}
              className="text-emerald-700 hover:text-emerald-950 font-bold ml-3"
            >
              ✕
            </button>
          </div>
        )}

        <div className="divide-y divide-rose-200/70 bg-white/90 rounded-xl border border-rose-200 px-4">
          {holds.map((hold) => {
            const holdRequests = requests.filter((r) => r.holdId === hold.id);
            const pendingRequest = holdRequests.find((r) => r.status === "PENDING");
            const latestRejected = holdRequests.find((r) => r.status === "REJECTED");

            return (
              <div
                key={hold.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold uppercase text-[11px]">
                      {hold.holdType} HOLD
                    </span>
                    <span className="font-semibold text-slate-900">{hold.reason}</span>
                  </div>

                  <div className="text-[11px] text-slate-500">
                    Placed by {hold.placedByEmail}
                    {hold.placedAt ? ` on ${new Date(hold.placedAt).toLocaleDateString()}` : ""}
                  </div>

                  {pendingRequest && (
                    <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1 inline-block mt-1">
                      <i className="fa-solid fa-hourglass-half mr-1.5"></i>
                      Submitted {new Date(pendingRequest.submittedAt).toLocaleDateString()}
                      {pendingRequest.referenceNumber
                        ? ` • Ref: ${pendingRequest.referenceNumber}`
                        : ""}
                    </div>
                  )}

                  {!pendingRequest && latestRejected && (
                    <div className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1 mt-1">
                      <span className="font-semibold">Previous request declined:</span>{" "}
                      {latestRejected.reviewerNote || "Additional documentation required."}
                    </div>
                  )}
                </div>

                <div className="shrink-0">
                  {pendingRequest ? (
                    <span className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 border border-amber-300 text-xs font-semibold inline-flex items-center gap-1.5">
                      <i className="fa-solid fa-clock"></i>
                      Clearance Pending Review
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openClearanceModal(hold)}
                      className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition shadow-xs inline-flex items-center gap-1.5"
                    >
                      <i className="fa-solid fa-paper-plane"></i>
                      {latestRejected ? "Resubmit Clearance" : "Request Clearance"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Clearance Submission Modal */}
      {selectedHold && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold uppercase text-[10px]">
                  {selectedHold.holdType} HOLD
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  Request Hold Clearance
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{selectedHold.reason}</p>
              </div>
              <button
                type="button"
                onClick={closeClearanceModal}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {modalError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                {modalError}
              </div>
            )}

            <form onSubmit={handleSubmitClearance} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reference / Receipt Number{" "}
                  <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder="e.g. BURSAR-2026-8841 or Advisor Meeting ID"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Resolution Explanation <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  maxLength={600}
                  value={studentStatement}
                  onChange={(e) => setStudentStatement(e.target.value)}
                  placeholder="Describe the payment completed, advising session attended, or documents submitted to resolve this hold..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <div className="text-[11px] text-slate-400 text-right mt-0.5">
                  {studentStatement.length} / 600
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={closeClearanceModal}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition shadow-xs"
                >
                  {isSubmitting ? "Submitting..." : "Submit Clearance Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
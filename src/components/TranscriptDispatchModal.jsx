// src/components/TranscriptDispatchModal.jsx
import { useState, useEffect } from "react";
import {
  dispatchMyTranscript,
  dispatchStudentTranscript,
} from "../services/api";

export default function TranscriptDispatchModal({
  isOpen,
  onClose,
  studentId = null,
  studentName = "",
  verificationCode = "",
  onDispatched = null,
}) {
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [purposeNote, setPurposeNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setRecipientName("");
      setRecipientEmail("");
      setOrganizationName("");
      setPurposeNote("");
      setError("");
      setReceipt(null);
    }
  }, [isOpen, studentId]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (isSubmitting) return;
    setError("");
    setReceipt(null);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!recipientName.trim() || !recipientEmail.trim()) {
      setError("Please enter both the recipient's name and email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        recipientName: recipientName.trim(),
        recipientEmail: recipientEmail.trim(),
        organizationName: organizationName.trim(),
        purposeNote: purposeNote.trim(),
      };

      const result = studentId
        ? await dispatchStudentTranscript(studentId, payload)
        : await dispatchMyTranscript(payload);

      setReceipt(result);
      if (typeof onDispatched === "function") {
        onDispatched(result);
      }
    } catch (err) {
      setError(err.message || "Failed to dispatch official transcript.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
              Official Registrar Dispatch
            </div>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">
              Email Official PDF Transcript
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {studentName
                ? `Sending official academic record for ${studentName}`
                : "Send a stamped, publicly verifiable PDF copy directly to an institution or employer"}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="text-slate-400 hover:text-slate-700 text-sm font-bold"
          >
            ✕
          </button>
        </div>

        {receipt ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-bold text-sm text-emerald-800">
                <i className="fa-solid fa-circle-check"></i>
                Official Transcript Dispatched
              </div>
              <p>
                A stamped PDF transcript was sent to{" "}
                <strong>{receipt.recipientName}</strong> ({receipt.recipientEmail})
                {receipt.organizationName ? ` at ${receipt.organizationName}` : ""}.
              </p>
              <div className="pt-2 border-t border-emerald-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span>
                  Verification Code:{" "}
                  <strong className="font-mono bg-white px-2 py-0.5 rounded border border-emerald-200">
                    {receipt.verificationCode}
                  </strong>
                </span>
                <span className="text-emerald-700">
                  Channel: <strong>{receipt.deliveryMode}</strong>
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Send to Another Recipient
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <>
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                {error}
              </div>
            )}

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2.5">
              <i className="fa-solid fa-shield-halved text-indigo-600 mt-0.5"></i>
              <div>
                The attached PDF is stamped with an official SHA-256 verification ID
                {verificationCode ? (
                  <>
                    {" "}
                    (<span className="font-mono font-bold text-slate-800">{verificationCode}</span>)
                  </>
                ) : null}{" "}
                and logged in the Registrar audit trail.
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Recipient Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="e.g. Graduate Admissions"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Recipient Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    maxLength={150}
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder="e.g. admissions@university.edu"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Institution / Organization{" "}
                  <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  maxLength={150}
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="e.g. Addis Ababa Institute of Technology or Acme Corp"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Purpose / Application Note{" "}
                  <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <textarea
                  rows={3}
                  maxLength={400}
                  value={purposeNote}
                  onChange={(e) => setPurposeNote(e.target.value)}
                  placeholder="e.g. Application ID #2027-4491 — M.Sc. Software Engineering"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleClose}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold transition shadow-2xs inline-flex items-center gap-1.5"
                >
                  <i className="fa-solid fa-paper-plane"></i>
                  {isSubmitting ? "Dispatching PDF..." : "Send Official Transcript"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
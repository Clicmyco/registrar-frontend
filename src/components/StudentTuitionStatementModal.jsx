// src/components/StudentTuitionStatementModal.jsx
import { useState, useEffect } from "react";
import { getMyTuitionStatement } from "../services/api";

function formatMoney(val) {
  const num = Number(val ?? 0);
  if (Number.isNaN(num)) return "$0.00";
  const abs = Math.abs(num).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `-$${abs}` : `$${abs}`;
}

function formatDateTime(raw) {
  if (!raw) return "—";
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return String(raw);
  return parsed.toLocaleString(undefined, {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function StudentTuitionStatementModal({ isOpen, onClose }) {
  const [statement, setStatement] = useState(null);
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
    if (!isOpen) return;
    let active = true;
    setIsLoading(true);
    setError("");

    getMyTuitionStatement()
      .then((data) => {
        if (active) setStatement(data);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load tuition statement.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const charges = statement?.charges || [];
  const payments = statement?.payments || [];
  const balance = Number(statement?.currentBalance ?? 0);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs overflow-y-auto p-4 sm:p-6"
    >
      <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full mx-auto my-4 p-6 shadow-xl space-y-5">
        {/* Top Bar */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
              HSIS University • Office of the Bursar
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">
              Official Student Tuition &amp; Fees Statement
            </h3>
            {statement && (
              <p className="text-xs text-slate-500 mt-0.5">
                {statement.studentName} ({statement.studentEmail}) • Student ID #{statement.studentId}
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
              disabled={isLoading || !statement}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition shadow-2xs"
            >
              <i className="fa-solid fa-print mr-1.5"></i>
              Print Statement
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="py-10 text-center text-xs text-slate-500">
            Loading tuition account statement...
          </div>
        ) : error ? (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
            {error}
          </div>
        ) : statement ? (
          <>
            {/* Financial Hold Banner */}
            {statement.hasFinancialHold ? (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-medium flex items-start gap-2.5">
                <i className="fa-solid fa-ban text-rose-600 mt-0.5"></i>
                <div>
                  <div className="font-bold">Active Financial Hold — Registration Restricted</div>
                  <div className="mt-0.5">
                    {statement.activeFinancialHoldReason ||
                      "Submit payment at the Bursar's Office to clear your financial hold."}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium flex items-center gap-2">
                <i className="fa-solid fa-circle-check text-emerald-600"></i>
                <span>
                  Account in good financial standing • Tuition rate:{" "}
                  <strong>{formatMoney(statement.tuitionRatePerCredit)}/credit</strong> +{" "}
                  <strong>{formatMoney(statement.termRegistrationFee)}</strong> term fee (auto-hold threshold:{" "}
                  <strong>{formatMoney(statement.autoHoldThreshold)}</strong>).
                </span>
              </div>
            )}

            {/* Account Summary KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-semibold uppercase text-slate-500">
                  Net Assessed
                </div>
                <div className="text-lg font-extrabold text-slate-900 mt-0.5 font-mono">
                  {formatMoney(statement.netAssessed)}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {statement.activeEnrolledCredits} active credit(s)
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                <div className="text-[11px] font-semibold uppercase text-emerald-700">
                  Total Paid
                </div>
                <div className="text-lg font-extrabold text-emerald-800 mt-0.5 font-mono">
                  {formatMoney(statement.totalPaid)}
                </div>
                <div className="text-[11px] text-emerald-700 mt-0.5">
                  {payments.length} receipt(s)
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200">
                <div className="text-[11px] font-semibold uppercase text-sky-700">
                  Credits &amp; Waivers
                </div>
                <div className="text-lg font-extrabold text-sky-800 mt-0.5 font-mono">
                  {formatMoney(statement.totalCreditsAndWaivers)}
                </div>
                <div className="text-[11px] text-sky-700 mt-0.5">
                  Drop credits &amp; waivers
                </div>
              </div>

              <div
                className={`p-3.5 rounded-xl border ${
                  balance > 0
                    ? "bg-amber-50 border-amber-200"
                    : "bg-emerald-50/70 border-emerald-200"
                }`}
              >
                <div className="text-[11px] font-semibold uppercase text-slate-600">
                  Balance Due
                </div>
                <div
                  className={`text-lg font-extrabold mt-0.5 font-mono ${
                    balance > 0 ? "text-amber-900" : "text-emerald-800"
                  }`}
                >
                  {formatMoney(balance)}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {balance > 0 ? "Outstanding balance" : "Paid in full"}
                </div>
              </div>
            </div>

            {/* Itemized Charges & Adjustments */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Itemized Tuition &amp; Fee Assessments ({charges.length})
              </div>
              {charges.length === 0 ? (
                <div className="py-6 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                  No tuition or fee assessments recorded yet.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                      <tr>
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">Type</th>
                        <th className="py-2 px-3">Description</th>
                        <th className="py-2 px-3">Term</th>
                        <th className="py-2 px-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {charges.map((c) => {
                        const isCredit = Number(c.amount) < 0;
                        return (
                          <tr key={c.id} className="hover:bg-slate-50/70">
                            <td className="py-2 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                              {formatDateTime(c.createdAt)}
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap">
                              <span
                                className={`px-2 py-0.5 rounded-md border font-mono text-[10px] font-bold ${
                                  isCredit
                                    ? "bg-sky-50 text-sky-700 border-sky-200"
                                    : "bg-slate-100 text-slate-700 border-slate-200"
                                }`}
                              >
                                {c.chargeType}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-slate-800">{c.description}</td>
                            <td className="py-2 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                              {c.termCode || "—"}
                            </td>
                            <td
                              className={`py-2 px-3 text-right font-mono font-bold whitespace-nowrap ${
                                isCredit ? "text-emerald-700" : "text-slate-900"
                              }`}
                            >
                              {formatMoney(c.amount)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Payment Receipts */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Payment Receipts ({payments.length})
              </div>
              {payments.length === 0 ? (
                <div className="py-6 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                  No payment receipts recorded on this account yet.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                      <tr>
                        <th className="py-2 px-3">Receipt #</th>
                        <th className="py-2 px-3">Paid At</th>
                        <th className="py-2 px-3">Method</th>
                        <th className="py-2 px-3">Reference / Note</th>
                        <th className="py-2 px-3 text-right">Amount Paid</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {payments.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="py-2 px-3 font-mono font-bold text-indigo-700 whitespace-nowrap">
                            {p.receiptNumber}
                          </td>
                          <td className="py-2 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                            {formatDateTime(p.paidAt)}
                          </td>
                          <td className="py-2 px-3 font-semibold text-slate-700 whitespace-nowrap">
                            {p.paymentMethod}
                          </td>
                          <td className="py-2 px-3 text-slate-600">
                            {[p.referenceNumber, p.note].filter(Boolean).join(" — ") || "—"}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                            {formatMoney(p.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        ) : null}

        {/* Bottom Footer */}
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition"
          >
            <i className="fa-solid fa-arrow-left mr-1.5"></i>
            Back to Dashboard
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={isLoading || !statement}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition shadow-2xs"
          >
            <i className="fa-solid fa-print mr-1.5"></i>
            Print Statement
          </button>
        </div>
      </div>
    </div>
  );
}
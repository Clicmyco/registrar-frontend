// src/components/BursarTuitionLedgerPanel.jsx
import { useState, useEffect } from "react";
import {
  getBursarLedger,
  exportBursarLedgerCsv,
  getStudentTuitionStatement,
  recordTuitionPayment,
  assessTuitionCharge,
  syncStudentFinancialHold,
} from "../services/api";

function formatMoney(val) {
  const num = Number(val ?? 0);
  if (Number.isNaN(num)) return "$0.00";
  const abs = Math.abs(num).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `-$${abs}` : `$${abs}`;
}

export default function BursarTuitionLedgerPanel({
  refreshTrigger = 0,
  onLedgerChanged = null,
}) {
  const [accounts, setAccounts] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState("");

  // Selected student account inspector state
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [statement, setStatement] = useState(null);
  const [isLoadingStatement, setIsLoadingStatement] = useState(false);
  const [modalFeedback, setModalFeedback] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Record Payment form
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("BANK_TRANSFER");
  const [payRef, setPayRef] = useState("");
  const [payNote, setPayNote] = useState("");

  // Assess Fee / Waiver form
  const [chargeType, setChargeType] = useState("LAB_FEE");
  const [chargeDesc, setChargeDesc] = useState("");
  const [chargeAmount, setChargeAmount] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchInput), 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadLedger = async () => {
    setIsLoading(true);
    setError("");
    try {
      const data = await getBursarLedger(debouncedQuery);
      setAccounts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Failed to load bursar tuition ledger.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLedger();
  }, [debouncedQuery, refreshTrigger]);

  useEffect(() => {
    if (!selectedStudentId) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isSubmitting) {
        setSelectedStudentId(null);
        setStatement(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedStudentId, isSubmitting]);

  const openStudentAccount = async (studentId) => {
    setSelectedStudentId(studentId);
    setStatement(null);
    setModalFeedback(null);
    setPayAmount("");
    setPayRef("");
    setPayNote("");
    setChargeDesc("");
    setChargeAmount("");
    setIsLoadingStatement(true);
    try {
      const data = await getStudentTuitionStatement(studentId);
      setStatement(data);
    } catch (err) {
      setModalFeedback({ type: "error", text: err.message || "Failed to load student statement." });
    } finally {
      setIsLoadingStatement(false);
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!selectedStudentId) return;
    setIsSubmitting(true);
    setModalFeedback(null);
    try {
      const updated = await recordTuitionPayment({
        studentId: selectedStudentId,
        amount: Number(payAmount),
        paymentMethod: payMethod,
        referenceNumber: payRef,
        note: payNote,
      });
      setStatement(updated);
      setPayAmount("");
      setPayRef("");
      setPayNote("");
      setModalFeedback({
        type: "success",
        text: "Payment receipt recorded and financial hold status synchronized.",
      });
      await loadLedger();
      if (typeof onLedgerChanged === "function") onLedgerChanged();
    } catch (err) {
      setModalFeedback({ type: "error", text: err.message || "Failed to record payment." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAssessCharge = async (e) => {
    e.preventDefault();
    if (!selectedStudentId) return;
    setIsSubmitting(true);
    setModalFeedback(null);
    try {
      const updated = await assessTuitionCharge({
        studentId: selectedStudentId,
        chargeType,
        description: chargeDesc,
        amount: Number(chargeAmount),
      });
      setStatement(updated);
      setChargeDesc("");
      setChargeAmount("");
      setModalFeedback({
        type: "success",
        text: `${chargeType} applied to student ledger.`,
      });
      await loadLedger();
      if (typeof onLedgerChanged === "function") onLedgerChanged();
    } catch (err) {
      setModalFeedback({ type: "error", text: err.message || "Failed to assess charge/waiver." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSyncHold = async () => {
    if (!selectedStudentId) return;
    setIsSubmitting(true);
    setModalFeedback(null);
    try {
      const updated = await syncStudentFinancialHold(selectedStudentId);
      setStatement(updated);
      setModalFeedback({
        type: "success",
        text: updated.hasFinancialHold
          ? "Financial hold placed due to unpaid balance."
          : "Financial hold cleared — balance is settled.",
      });
      await loadLedger();
      if (typeof onLedgerChanged === "function") onLedgerChanged();
    } catch (err) {
      setModalFeedback({ type: "error", text: err.message || "Failed to sync financial hold." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExportCsv = async () => {
    setIsExporting(true);
    setError("");
    try {
      await exportBursarLedgerCsv();
    } catch (err) {
      setError(err.message || "Failed to export bursar ledger CSV.");
    } finally {
      setIsExporting(false);
    }
  };

  const totalOutstanding = accounts.reduce(
    (sum, a) => sum + Math.max(0, Number(a.currentBalance || 0)),
    0
  );
  const totalCollected = accounts.reduce(
    (sum, a) => sum + Number(a.totalPaid || 0),
    0
  );
  const activeHoldCount = accounts.filter((a) => a.hasFinancialHold).length;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center text-sm">
            <i className="fa-solid fa-file-invoice-dollar"></i>
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Bursar Tuition Ledger &amp; Automated Financial Holds
            </h3>
            <p className="text-xs text-slate-500">
              Assesses $150.00/cr tuition on enrollment approval, issues payment receipts &amp; auto-manages FINANCIAL holds
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isLoading}
            onClick={loadLedger}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 disabled:opacity-50 transition"
          >
            <i className="fa-solid fa-rotate mr-1"></i>
            {isLoading ? "Loading..." : "Refresh"}
          </button>
          <button
            type="button"
            disabled={isLoading || isExporting || accounts.length === 0}
            onClick={handleExportCsv}
            className="px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 disabled:opacity-50 transition"
          >
            <i className="fa-solid fa-file-csv mr-1"></i>
            {isExporting ? "Exporting..." : "Export Ledger CSV"}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-[11px] font-semibold uppercase text-slate-500">
            Total Collected
          </div>
          <div className="text-xl font-extrabold text-emerald-700 mt-0.5 font-mono">
            {formatMoney(totalCollected)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Recorded student payments
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
          <div className="text-[11px] font-semibold uppercase text-amber-800">
            Outstanding Receivables
          </div>
          <div className="text-xl font-extrabold text-amber-900 mt-0.5 font-mono">
            {formatMoney(totalOutstanding)}
          </div>
          <div className="text-[11px] text-amber-700 mt-0.5">
            Across {accounts.length} student account(s)
          </div>
        </div>

        <div
          className={`p-3.5 rounded-xl border ${
            activeHoldCount > 0
              ? "bg-rose-50 border-rose-200"
              : "bg-emerald-50/60 border-emerald-200"
          }`}
        >
          <div className="text-[11px] font-semibold uppercase text-slate-600">
            Active Financial Holds
          </div>
          <div
            className={`text-xl font-extrabold mt-0.5 ${
              activeHoldCount > 0 ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            {activeHoldCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Auto-triggered above $3,000.00
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-sm">
        <i className="fa-solid fa-magnifying-glass text-slate-400 text-xs absolute left-3 top-1/2 -translate-y-1/2"></i>
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search student name or email..."
          className="w-full pl-8 pr-8 py-1.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
        {searchInput && (
          <button
            type="button"
            onClick={() => setSearchInput("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs font-bold"
          >
            ✕
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {error}
        </div>
      )}

      {/* Student Accounts Table */}
      {isLoading && accounts.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-500">
          Loading student tuition accounts...
        </div>
      ) : accounts.length === 0 ? (
        <div className="py-8 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
          No student accounts match the current search.
        </div>
      ) : (
        <div className="overflow-x-auto max-h-80 overflow-y-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 text-slate-500 uppercase">
              <tr>
                <th className="py-2.5 px-3">Student</th>
                <th className="py-2.5 px-3 text-center">Credits</th>
                <th className="py-2.5 px-3 text-right">Net Assessed</th>
                <th className="py-2.5 px-3 text-right">Total Paid</th>
                <th className="py-2.5 px-3 text-right">Balance Due</th>
                <th className="py-2.5 px-3">Hold Status</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {accounts.map((acc) => {
                const bal = Number(acc.currentBalance ?? 0);
                return (
                  <tr key={acc.studentId} className="hover:bg-slate-50/80 transition">
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">{acc.studentName}</div>
                      <div className="text-[11px] text-slate-500">{acc.studentEmail}</div>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-700">
                      {acc.activeEnrolledCredits}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-800">
                      {formatMoney(acc.netAssessed)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-emerald-700">
                      {formatMoney(acc.totalPaid)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono font-bold ${
                        bal > 0 ? "text-amber-800" : "text-emerald-700"
                      }`}
                    >
                      {formatMoney(bal)}
                    </td>
                    <td className="py-2.5 px-3">
                      {acc.hasFinancialHold ? (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-bold">
                          FINANCIAL HOLD
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                          CLEARED
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => openStudentAccount(acc.studentId)}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
                      >
                        Manage Account
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Student Account Management Modal */}
      {selectedStudentId && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSubmitting) {
              setSelectedStudentId(null);
              setStatement(null);
            }
          }}
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs overflow-y-auto p-4 sm:p-6"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full mx-auto my-4 p-6 shadow-xl space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Bursar Student Account Console
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">
                  {statement ? statement.studentName : "Loading Account..."}
                </h3>
                {statement && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    {statement.studentEmail} • Balance Due:{" "}
                    <strong className="font-mono text-slate-900">
                      {formatMoney(statement.currentBalance)}
                    </strong>
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                {statement && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleSyncHold}
                    className="px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-xs font-semibold text-amber-900 disabled:opacity-50 transition"
                  >
                    <i className="fa-solid fa-scale-balanced mr-1.5"></i>
                    Sync Financial Hold
                  </button>
                )}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setSelectedStudentId(null);
                    setStatement(null);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
                >
                  <i className="fa-solid fa-arrow-left mr-1.5"></i>
                  Back
                </button>
              </div>
            </div>

            {modalFeedback && (
              <div
                className={`p-3 rounded-xl border text-xs font-medium ${
                  modalFeedback.type === "error"
                    ? "bg-rose-50 border-rose-200 text-rose-800"
                    : "bg-emerald-50 border-emerald-200 text-emerald-800"
                }`}
              >
                {modalFeedback.text}
              </div>
            )}

            {isLoadingStatement ? (
              <div className="py-10 text-center text-xs text-slate-500">
                Loading ledger details...
              </div>
            ) : statement ? (
              <>
                {/* Two-Column Action Forms: Record Payment & Assess Fee/Waiver */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <form
                    onSubmit={handleRecordPayment}
                    className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-3"
                  >
                    <div className="text-xs font-bold uppercase tracking-wide text-emerald-900">
                      <i className="fa-solid fa-receipt mr-1.5"></i>
                      Record Payment Receipt
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Amount ($)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          value={payAmount}
                          onChange={(e) => setPayAmount(e.target.value)}
                          placeholder="525.00"
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Method
                        </label>
                        <select
                          value={payMethod}
                          onChange={(e) => setPayMethod(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs"
                        >
                          <option value="BANK_TRANSFER">Bank Transfer</option>
                          <option value="CARD">Card</option>
                          <option value="MOBILE_MONEY">Mobile Money</option>
                          <option value="CASH">Cash</option>
                          <option value="SCHOLARSHIP">Scholarship</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={payRef}
                        onChange={(e) => setPayRef(e.target.value)}
                        placeholder="Bank / Txn Reference"
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={payNote}
                        onChange={(e) => setPayNote(e.target.value)}
                        placeholder="Optional note"
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold transition"
                    >
                      {isSubmitting ? "Processing..." : "Issue Payment Receipt"}
                    </button>
                  </form>

                  <form
                    onSubmit={handleAssessCharge}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                  >
                    <div className="text-xs font-bold uppercase tracking-wide text-slate-800">
                      <i className="fa-solid fa-plus-minus mr-1.5"></i>
                      Assess Fee or Scholarship Waiver
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Entry Type
                        </label>
                        <select
                          value={chargeType}
                          onChange={(e) => setChargeType(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs"
                        >
                          <option value="LAB_FEE">Lab / Studio Fee (+)</option>
                          <option value="ADJUSTMENT">Account Adjustment (+/-)</option>
                          <option value="WAIVER">Scholarship / Waiver (-)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Amount ($)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={chargeAmount}
                          onChange={(e) => setChargeAmount(e.target.value)}
                          placeholder="100.00"
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-mono"
                        />
                      </div>
                    </div>
                    <input
                      type="text"
                      required
                      value={chargeDesc}
                      onChange={(e) => setChargeDesc(e.target.value)}
                      placeholder="Description (e.g. Computer Lab Fee or Merit Waiver)"
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs"
                    />
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold transition"
                    >
                      {isSubmitting ? "Applying..." : "Post Ledger Entry"}
                    </button>
                  </form>
                </div>

                {/* Recent Ledger Items & Receipts */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="bg-slate-50 px-3 py-2 font-bold text-slate-700 border-b border-slate-200">
                      Charges &amp; Credits ({statement.charges?.length || 0})
                    </div>
                    <div className="max-h-52 overflow-y-auto divide-y divide-slate-100">
                      {(statement.charges || []).length === 0 ? (
                        <div className="p-4 text-slate-500 text-center">No charges recorded.</div>
                      ) : (
                        statement.charges.map((c) => (
                          <div key={c.id} className="p-2.5 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-800 truncate">
                                {c.description}
                              </div>
                              <div className="text-[11px] text-slate-500">{c.chargeType}</div>
                            </div>
                            <span
                              className={`font-mono font-bold shrink-0 ${
                                Number(c.amount) < 0 ? "text-emerald-700" : "text-slate-900"
                              }`}
                            >
                              {formatMoney(c.amount)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="bg-slate-50 px-3 py-2 font-bold text-slate-700 border-b border-slate-200">
                      Payment Receipts ({statement.payments?.length || 0})
                    </div>
                    <div className="max-h-52 overflow-y-auto divide-y divide-slate-100">
                      {(statement.payments || []).length === 0 ? (
                        <div className="p-4 text-slate-500 text-center">No payments recorded.</div>
                      ) : (
                        statement.payments.map((p) => (
                          <div key={p.id} className="p-2.5 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-mono font-bold text-indigo-700">
                                {p.receiptNumber}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {p.paymentMethod}
                                {p.referenceNumber ? ` • ${p.referenceNumber}` : ""}
                              </div>
                            </div>
                            <span className="font-mono font-bold text-emerald-700 shrink-0">
                              {formatMoney(p.amount)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </>
            ) : null}

            <div className="flex justify-start pt-3 border-t border-slate-200">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setSelectedStudentId(null);
                  setStatement(null);
                }}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition"
              >
                <i className="fa-solid fa-arrow-left mr-1.5"></i>
                Back to Bursar Ledger
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
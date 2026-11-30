// src/pages/TranscriptVerificationPage.jsx
import { useState, useEffect } from "react";
import { verifyOfficialTranscript } from "../services/api";

export default function TranscriptVerificationPage({ navigate }) {
  const [codeInput, setCodeInput] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const normalizeVerificationCode = (raw) => {
    const upper = (raw || "").trim().toUpperCase();
    const compact = upper.replace(/[^A-Z0-9]/g, "");
    if (/^HSIS\d{4}[A-Z0-9]{8}$/.test(compact)) {
      return `${compact.slice(0, 4)}-${compact.slice(4, 8)}-${compact.slice(8)}`;
    }
    return upper;
  };

  const runVerification = async (rawCode) => {
    const cleaned = normalizeVerificationCode(rawCode);
    if (!cleaned) {
      setError("Please enter a transcript verification code (e.g. HSIS-2026-XXXXXXXX).");
      setResult(null);
      return;
    }

    setCodeInput(cleaned);
    setIsVerifying(true);
    setError("");
    setResult(null);

    try {
      const data = await verifyOfficialTranscript(cleaned);
      setResult(data);
    } catch (err) {
      setError(err.message || "No official transcript record matches that verification code.");
    } finally {
      setIsVerifying(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const queryCode = params.get("code");
    if (queryCode) {
      const upper = queryCode.trim().toUpperCase();
      setCodeInput(upper);
      runVerification(upper);
    }
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    runVerification(codeInput);
  };

  const formatIssuedDate = (isoString) => {
    if (!isoString) return "—";
    const parsed = new Date(isoString);
    if (Number.isNaN(parsed.getTime())) return String(isoString);
    return parsed.toLocaleString(undefined, {
      month: "long",
      day: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="space-y-6">
        {/* Header Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-lg shadow-xs">
                <i className="fa-solid fa-certificate"></i>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                  HSIS University • Office of the Registrar
                </div>
                <h1 className="text-xl font-extrabold text-slate-900">
                  Official Transcript Verification
                </h1>
              </div>
            </div>

            {typeof navigate === "function" && (
              <button
                type="button"
                onClick={() => navigate("home")}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                <i className="fa-solid fa-arrow-left mr-1.5"></i>
                Back to Portal
              </button>
            )}
          </div>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Employers, admissions offices, and credentialing agencies can validate the authenticity of an electronic HSIS University academic transcript by entering the verification code printed at the top and bottom of the document.
          </p>

          {/* Search Form */}
          <form onSubmit={handleSubmit} className="pt-2 flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <i className="fa-solid fa-key text-slate-400 text-xs absolute left-3.5 top-1/2 -translate-y-1/2"></i>
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="Enter verification code (e.g. HSIS-2026-A9K4M2P7)"
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-300 font-mono text-sm uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={isVerifying || !codeInput.trim()}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold transition shadow-xs flex items-center justify-center gap-2"
            >
              <i className="fa-solid fa-shield-check"></i>
              <span>{isVerifying ? "Verifying..." : "Verify Credential"}</span>
            </button>
          </form>
        </div>

        {/* Invalid / Not Found Alert */}
        {error && (
          <div className="bg-white rounded-2xl border-2 border-rose-200 p-6 shadow-sm space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <i className="fa-solid fa-triangle-exclamation"></i>
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-bold text-rose-900">
                  Credential Could Not Be Verified
                </h2>
                <p className="text-xs sm:text-sm text-rose-700">{error}</p>
              </div>
            </div>
            <div className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3 border border-slate-200">
              Confirm that all characters match the <code className="font-mono font-semibold text-slate-700">HSIS-YYYY-XXXXXXXX</code> code on the official PDF transcript, or request a newly issued transcript from the student.
            </div>
          </div>
        )}

        {/* Verified Authentic Certificate */}
        {result && result.valid && (
          <div className="bg-white rounded-2xl border-2 border-emerald-300 shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-emerald-50 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center text-sm">
                  <i className="fa-solid fa-check"></i>
                </span>
                <div>
                  <div className="text-sm font-extrabold text-emerald-950">
                    Authentic Registrar Record Verified
                  </div>
                  <div className="text-xs text-emerald-800">
                    {result.institutionName || "HSIS University Office of the Registrar"}
                  </div>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-white border border-emerald-300 font-mono text-xs font-bold text-emerald-800">
                {result.verificationCode}
              </span>
            </div>

            <div className="p-6 space-y-5">
              {/* Conferred Degree Credential Banner */}
              {result.conferredProgramName && (
                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-300 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 text-sm">
                    <i className="fa-solid fa-graduation-cap"></i>
                  </div>
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">
                      Official Degree Conferral Verified
                    </div>
                    <div className="text-sm font-extrabold text-slate-900 mt-0.5">
                      {result.conferredProgramName} ({result.conferredProgramCode})
                    </div>
                    <div className="text-xs text-slate-700 mt-0.5">
                      Diploma Holder:{" "}
                      <strong>{result.conferredDiplomaName || result.studentName}</strong>
                      {result.conferredAt
                        ? ` • Conferred ${formatIssuedDate(result.conferredAt)}`
                        : ""}
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-bold uppercase text-slate-500">
                    Student Name
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {result.studentName}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-bold uppercase text-slate-500">
                    Student Registrar ID
                  </div>
                  <div className="text-sm font-mono font-bold text-slate-900 mt-0.5">
                    #{result.studentId}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-bold uppercase text-slate-500">
                    Cumulative GPA
                  </div>
                  <div className="text-base font-extrabold text-indigo-700 mt-0.5">
                    {Number(result.cumulativeGpa ?? 0).toFixed(2)} / 4.00
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-bold uppercase text-slate-500">
                    Academic Standing
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {result.academicStanding}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-bold uppercase text-slate-500">
                    Credit Hours (Earned / Attempted)
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {result.earnedCredits} Earned / {result.attemptedCredits} Attempted ({result.courseCount} courses)
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-bold uppercase text-slate-500">
                    Official Snapshot Issued
                  </div>
                  <div className="text-sm font-semibold text-slate-800 mt-0.5">
                    {formatIssuedDate(result.issuedAt)}
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-500 border-t border-slate-100 pt-3">
                This cryptographic snapshot matches the official academic record stored in the HSIS Registrar database at the time of issuance.
              </p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
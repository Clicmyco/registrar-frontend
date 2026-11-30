// src/components/OfficialTranscript.jsx
import { useState, useEffect } from "react";
import { getMyTranscript, downloadMyDiplomaPdf } from "../services/api";

const standingStyles = {
  "Dean's List": "bg-indigo-50 text-indigo-800 border-indigo-200",
  "Good Standing": "bg-emerald-50 text-emerald-800 border-emerald-200",
  "Academic Probation": "bg-rose-50 text-rose-800 border-rose-200",
};

const gradePointsMap = {
  A: 4.0,
  "A-": 3.75,
  "B+": 3.5,
  B: 3.0,
  "C+": 2.5,
  C: 2.0,
  D: 1.0,
  F: 0.0,
};

function groupRecordsByTerm(records) {
  const groups = new Map();

  records.forEach((rec) => {
    const key = rec.termName
      ? `${rec.termName}${rec.termCode ? ` (${rec.termCode})` : ""}`
      : "General / Unassigned Term";

    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(rec);
  });

  return Array.from(groups.entries()).map(([termLabel, items]) => {
    let attempted = 0;
    let earned = 0;
    let points = 0;

    items.forEach((item) => {
      if (item.grade && gradePointsMap[item.grade] !== undefined) {
        attempted += item.credits;
        points += gradePointsMap[item.grade] * item.credits;
        if (item.grade !== "F") {
          earned += item.credits;
        }
      }
    });

    const termGpa = attempted > 0 ? (points / attempted).toFixed(2) : "—";
    return { termLabel, items, earned, termGpa };
  });
}

export default function OfficialTranscript({ onBack }) {
  const [transcript, setTranscript] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copiedType, setCopiedType] = useState(null);
  const [isDownloadingDiploma, setIsDownloadingDiploma] = useState(false);
  const [diplomaError, setDiplomaError] = useState("");

  useEffect(() => {
    const loadTranscript = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getMyTranscript();
        setTranscript(data);
      } catch (err) {
        setError(err.message || "Failed to load official transcript.");
      } finally {
        setLoading(false);
      }
    };
    loadTranscript();
  }, []);

  const copyText = async (text, type) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleDownloadDiploma = async () => {
    setDiplomaError("");
    setIsDownloadingDiploma(true);
    try {
      await downloadMyDiplomaPdf();
    } catch (err) {
      setDiplomaError(err.message || "Failed to download diploma certificate.");
    } finally {
      setIsDownloadingDiploma(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
        Generating official academic transcript...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-2xl text-xs">
        {error}
      </div>
    );
  }

  if (!transcript) return null;

  const badgeClass =
    standingStyles[transcript.academicStanding] ||
    "bg-slate-100 text-slate-700 border-slate-200";

  const termSections = groupRecordsByTerm(transcript.records || []);
  const verificationCode = transcript.verificationCode || "";
  const verificationLink = verificationCode
    ? `${window.location.origin}/?code=${encodeURIComponent(verificationCode)}`
    : "";

  const isConferred = Boolean(transcript.conferredProgramName);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden print:shadow-none print:border-slate-400">
      {/* Action Bar */}
      <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <button
          onClick={onBack}
          className="text-xs font-semibold text-slate-600 hover:text-indigo-600 transition"
        >
          ← Back to Course Registration
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {isConferred && (
            <button
              type="button"
              disabled={isDownloadingDiploma}
              onClick={handleDownloadDiploma}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold transition shadow-sm"
            >
              <i className="fa-solid fa-graduation-cap mr-1.5"></i>
              {isDownloadingDiploma
                ? "Generating Diploma..."
                : "Download Diploma Certificate (PDF)"}
            </button>
          )}
          <button
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shadow-sm"
          >
            <i className="fa-solid fa-print mr-1.5"></i>Print / Save as PDF
          </button>
        </div>
      </div>

      {/* Transcript Body */}
      <div className="p-6 sm:p-8 space-y-6">
        {diplomaError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium print:hidden">
            {diplomaError}
          </div>
        )}

        <div className="border-b-2 border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-indigo-700">
              Office of the University Registrar
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
              Official Academic Transcript
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Student: <strong className="text-slate-800">{transcript.studentName}</strong> ({transcript.studentEmail})
            </p>
          </div>
          <div className="text-left sm:text-right text-xs text-slate-500 space-y-0.5">
            <div>
              Student ID:{" "}
              <span className="font-mono font-semibold text-slate-800">
                HSIS-{String(transcript.studentId).padStart(5, "0")}
              </span>
            </div>
            {verificationCode && (
              <div>
                Verification ID:{" "}
                <span className="font-mono font-bold text-indigo-700">
                  {verificationCode}
                </span>
              </div>
            )}
            <div>Issued: {new Date(transcript.generatedAt).toLocaleDateString()}</div>
          </div>
        </div>

        {/* Official Conferred Degree Seal */}
        {isConferred && (
          <div className="p-4 rounded-xl bg-emerald-50/80 border-2 border-emerald-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 text-base">
                <i className="fa-solid fa-graduation-cap"></i>
              </div>
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">
                  Official Degree Conferred
                </div>
                <div className="text-sm font-extrabold text-slate-900 mt-0.5">
                  {transcript.conferredProgramName} ({transcript.conferredProgramCode})
                </div>
                <p className="text-xs text-slate-700 mt-0.5">
                  Awarded to{" "}
                  <strong>
                    {transcript.conferredDiplomaName || transcript.studentName}
                  </strong>
                  {transcript.conferredAt
                    ? ` on ${new Date(transcript.conferredAt).toLocaleDateString(undefined, {
                        month: "long",
                        day: "2-digit",
                        year: "numeric",
                      })}`
                    : ""}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={isDownloadingDiploma}
              onClick={handleDownloadDiploma}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold transition shrink-0 print:hidden"
            >
              <i className="fa-solid fa-award mr-1.5"></i>
              {isDownloadingDiploma ? "Generating..." : "Download Diploma"}
            </button>
          </div>
        )}

        {/* Official Credential Verification Seal */}
        {verificationCode && (
          <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 text-sm">
                <i className="fa-solid fa-certificate"></i>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-900">
                    Official Verification Code:
                  </span>
                  <code className="px-2.5 py-0.5 rounded-lg bg-white border border-indigo-200 font-mono text-xs font-extrabold text-indigo-800 select-all">
                    {verificationCode}
                  </code>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Employers and admissions offices can verify this record publicly via the Registrar Transcript Verifier.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
              <button
                type="button"
                onClick={() => copyText(verificationCode, "code")}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold transition"
              >
                <i
                  className={`fa-solid ${
                    copiedType === "code" ? "fa-check text-emerald-600" : "fa-copy"
                  } mr-1.5`}
                ></i>
                {copiedType === "code" ? "Copied!" : "Copy Code"}
              </button>
              <button
                type="button"
                onClick={() => copyText(verificationLink, "link")}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition"
              >
                <i
                  className={`fa-solid ${
                    copiedType === "link" ? "fa-check" : "fa-link"
                  } mr-1.5`}
                ></i>
                {copiedType === "link" ? "Link Copied!" : "Copy Verify Link"}
              </button>
            </div>
          </div>
        )}

        {/* Cumulative Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Cumulative GPA</div>
            <div className="text-xl font-extrabold text-indigo-900 mt-0.5">
              {transcript.attemptedCredits > 0 ? transcript.cumulativeGpa.toFixed(2) : "—"}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Total Earned Credits</div>
            <div className="text-xl font-extrabold text-slate-900 mt-0.5">
              {transcript.earnedCredits} Cr
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Attempted Credits</div>
            <div className="text-xl font-extrabold text-slate-900 mt-0.5">
              {transcript.attemptedCredits} Cr
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
            <div className="text-xs text-slate-500">Academic Standing</div>
            <span className={`mt-1 inline-block w-fit px-2.5 py-0.5 rounded-full text-xs font-bold border ${badgeClass}`}>
              {transcript.academicStanding}
            </span>
          </div>
        </div>

        {/* Semester-by-Semester Coursework */}
        {termSections.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            No enrolled coursework on record yet.
          </div>
        ) : (
          <div className="space-y-5">
            {termSections.map((section) => (
              <div
                key={section.termLabel}
                className="rounded-xl border border-slate-200 overflow-hidden"
              >
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-800">{section.termLabel}</span>
                  <div className="flex items-center gap-4 text-slate-600">
                    <span>
                      Term Earned: <strong className="text-slate-900">{section.earned} Cr</strong>
                    </span>
                    <span>
                      Term GPA: <strong className="text-indigo-800">{section.termGpa}</strong>
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <th className="py-2 px-4">Course Code</th>
                        <th className="py-2 px-4">Course Title</th>
                        <th className="py-2 px-4 text-center">Credits</th>
                        <th className="py-2 px-4 text-center">Final Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {section.items.map((rec) => (
                        <tr key={rec.enrollmentId}>
                          <td className="py-2.5 px-4 font-mono text-xs font-semibold text-slate-800">
                            {rec.courseCode}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-900">
                            {rec.courseTitle}
                          </td>
                          <td className="py-2.5 px-4 text-center text-slate-700">
                            {rec.credits}
                          </td>
                          <td className="py-2.5 px-4 text-center font-bold">
                            {rec.grade ? (
                              <span className="px-2.5 py-0.5 rounded bg-indigo-50 text-indigo-800 text-xs">
                                {rec.grade}
                              </span>
                            ) : (
                              <span className="text-xs font-normal text-slate-400 italic">
                                In Progress
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer Verification Line */}
        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>
            HSIS Academic Registrar Management System
            {verificationCode ? ` • Verification ID: ${verificationCode}` : ""}
          </span>
          <span>Total Quality Points: {transcript.totalQualityPoints.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
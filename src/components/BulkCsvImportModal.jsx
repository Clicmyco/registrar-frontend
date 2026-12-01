// src/components/BulkCsvImportModal.jsx
import { useState, useEffect, useRef } from "react";
import {
  downloadBulkImportTemplate,
  importCoursesCsv,
  importStudentsCsv,
} from "../services/api";

const ROW_STATUS_BADGE = {
  VALID: "bg-sky-100 text-sky-800 border-sky-200",
  IMPORTED: "bg-emerald-100 text-emerald-800 border-emerald-200",
  SKIPPED_DUPLICATE: "bg-amber-100 text-amber-800 border-amber-200",
  ERROR: "bg-rose-100 text-rose-800 border-rose-200",
};

export default function BulkCsvImportModal({
  isOpen,
  onClose,
  onImported = null,
}) {
  const [mode, setMode] = useState("COURSES"); // "COURSES" | "STUDENTS"
  const [selectedFile, setSelectedFile] = useState(null);
  const [summary, setSummary] = useState(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isValidating && !isCommitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isValidating, isCommitting, onClose]);

  if (!isOpen) return null;

  const isBusy = isValidating || isCommitting;

  const handleSwitchMode = (nextMode) => {
    if (isBusy || nextMode === mode) return;
    setMode(nextMode);
    setSelectedFile(null);
    setSummary(null);
    setError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setSelectedFile(file);
    setSummary(null);
    setError("");
  };

  const handleDownloadTemplate = async () => {
    setError("");
    setIsDownloadingTemplate(true);
    try {
      await downloadBulkImportTemplate(mode === "COURSES" ? "courses" : "students");
    } catch (err) {
      setError(err.message || "Failed to download sample CSV template.");
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  const handleDryRun = async () => {
    if (!selectedFile) {
      setError("Please select a .csv file first.");
      return;
    }
    setError("");
    setIsValidating(true);
    try {
      const result =
        mode === "COURSES"
          ? await importCoursesCsv(selectedFile, true)
          : await importStudentsCsv(selectedFile, true);
      setSummary(result);
    } catch (err) {
      setSummary(null);
      setError(err.message || "CSV validation failed.");
    } finally {
      setIsValidating(false);
    }
  };

  const handleCommit = async () => {
    if (!selectedFile) return;
    setError("");
    setIsCommitting(true);
    try {
      const result =
        mode === "COURSES"
          ? await importCoursesCsv(selectedFile, false)
          : await importStudentsCsv(selectedFile, false);
      setSummary(result);
      if (typeof onImported === "function" && (result?.validOrImportedCount ?? 0) > 0) {
        onImported(result);
      }
    } catch (err) {
      setError(err.message || "Failed to commit bulk CSV import.");
    } finally {
      setIsCommitting(false);
    }
  };

  const rows = summary?.rows || [];
  const canCommit =
    Boolean(summary) &&
    summary.dryRun === true &&
    (summary.validOrImportedCount ?? 0) > 0 &&
    !isBusy;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs overflow-y-auto p-4 sm:p-6"
    >
      <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full mx-auto my-4 p-6 shadow-xl space-y-5">
        {/* Top Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
              Registrar Batch Onboarding &amp; Catalog Ingestion
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">
              Bulk CSV Importer &amp; Dry-Run Validator
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Validate RFC-4180 CSV files row-by-row before committing changes to PostgreSQL
            </p>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-50 transition"
          >
            <i className="fa-solid fa-arrow-left mr-1.5"></i>
            Back
          </button>
        </div>

        {/* Mode Switcher + Template Download */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleSwitchMode("COURSES")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                mode === "COURSES"
                  ? "bg-white text-indigo-700 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <i className="fa-solid fa-book mr-1.5"></i>
              Course Catalog CSV
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleSwitchMode("STUDENTS")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                mode === "STUDENTS"
                  ? "bg-white text-indigo-700 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <i className="fa-solid fa-user-graduate mr-1.5"></i>
              Student Onboarding CSV
            </button>
          </div>

          <button
            type="button"
            disabled={isDownloadingTemplate || isBusy}
            onClick={handleDownloadTemplate}
            className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold disabled:opacity-50 transition"
          >
            <i className="fa-solid fa-file-csv mr-1.5"></i>
            {isDownloadingTemplate
              ? "Downloading..."
              : `Download ${mode === "COURSES" ? "Courses" : "Students"} Template`}
          </button>
        </div>

        {/* Schema Guide */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
          {mode === "COURSES" ? (
            <>
              <div className="font-semibold text-slate-800">
                Course Catalog CSV Schema:
              </div>
              <div>
                Required columns:{" "}
                <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[11px] text-indigo-700">
                  courseCode, title, credits
                </code>
              </div>
              <div>
                Optional columns:{" "}
                <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[11px] text-slate-700">
                  maxCapacity, termCode, prerequisiteCourseCode, instructorEmail, meetingDays, startTime, endTime, room
                </code>
              </div>
            </>
          ) : (
            <>
              <div className="font-semibold text-slate-800">
                Student Onboarding CSV Schema:
              </div>
              <div>
                Required columns:{" "}
                <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[11px] text-indigo-700">
                  email, firstName
                </code>{" "}
                (or{" "}
                <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[11px] text-indigo-700">
                  fullName
                </code>
                )
              </div>
              <div>
                Optional columns:{" "}
                <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[11px] text-slate-700">
                  middleName, lastName, password
                </code>{" "}
                (defaults to <span className="font-mono font-semibold">ChangeMe123!</span> when blank; assigns{" "}
                <span className="font-mono font-semibold">ROLE_STUDENT</span>)
              </div>
            </>
          )}
        </div>

        {/* File Picker & Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-dashed border-slate-300 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              disabled={isBusy}
              onChange={handleFileChange}
              className="text-xs text-slate-700 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
            />
            {selectedFile && (
              <span className="text-xs text-slate-500 truncate">
                ({Math.max(1, Math.round(selectedFile.size / 1024))} KB)
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!selectedFile || isBusy}
              onClick={handleDryRun}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-semibold transition shadow-2xs"
            >
              <i className="fa-solid fa-magnifying-glass-chart mr-1.5"></i>
              {isValidating ? "Validating..." : "1. Validate (Dry Run)"}
            </button>

            <button
              type="button"
              disabled={!canCommit}
              onClick={handleCommit}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold transition shadow-2xs"
              title={
                canCommit
                  ? "Commit validated rows to the database"
                  : "Run dry-run validation first with at least 1 valid row"
              }
            >
              <i className="fa-solid fa-cloud-arrow-up mr-1.5"></i>
              {isCommitting
                ? "Importing..."
                : `2. Commit ${summary?.dryRun ? `(${summary.validOrImportedCount})` : "Valid Rows"}`}
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
            <i className="fa-solid fa-circle-exclamation mr-1.5"></i>
            {error}
          </div>
        )}

        {/* Validation / Commit Summary */}
        {summary && (
          <div className="space-y-4">
            <div
              className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between ${
                summary.dryRun
                  ? "bg-sky-50 border-sky-200 text-sky-900"
                  : "bg-emerald-50 border-emerald-200 text-emerald-900"
              }`}
            >
              <span>
                <i
                  className={`fa-solid ${
                    summary.dryRun ? "fa-flask" : "fa-circle-check"
                  } mr-1.5`}
                ></i>
                {summary.dryRun
                  ? "Dry-Run Preview Complete — No records have been written yet."
                  : `Batch Commit Complete — ${summary.validOrImportedCount} record(s) persisted to PostgreSQL.`}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-semibold uppercase text-slate-500">Total Rows</div>
                <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                  {summary.totalRows}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                <div className="text-[11px] font-semibold uppercase text-emerald-700">
                  {summary.dryRun ? "Valid Rows" : "Imported"}
                </div>
                <div className="text-lg font-extrabold text-emerald-800 mt-0.5">
                  {summary.validOrImportedCount}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200">
                <div className="text-[11px] font-semibold uppercase text-amber-700">
                  Duplicates Skipped
                </div>
                <div className="text-lg font-extrabold text-amber-800 mt-0.5">
                  {summary.skippedDuplicateCount}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200">
                <div className="text-[11px] font-semibold uppercase text-rose-700">
                  Errors
                </div>
                <div className="text-lg font-extrabold text-rose-800 mt-0.5">
                  {summary.errorCount}
                </div>
              </div>
            </div>

            {rows.length > 0 && (
              <div className="overflow-x-auto max-h-72 border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                    <tr>
                      <th className="py-2 px-3 w-16">Row</th>
                      <th className="py-2 px-3">Identifier</th>
                      <th className="py-2 px-3">Name / Title</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3">Diagnostics</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((r) => (
                      <tr
                        key={`${r.rowNumber}-${r.identifier}`}
                        className={r.status === "ERROR" ? "bg-rose-50/40" : ""}
                      >
                        <td className="py-2 px-3 font-mono text-slate-500">#{r.rowNumber}</td>
                        <td className="py-2 px-3 font-mono font-semibold text-slate-800">
                          {r.identifier}
                        </td>
                        <td className="py-2 px-3 text-slate-800">{r.label || "—"}</td>
                        <td className="py-2 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              ROW_STATUS_BADGE[r.status] || "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {r.status.replace("_", " ")}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-slate-600">{r.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Bottom Back Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-200">
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 disabled:opacity-50 transition"
          >
            <i className="fa-solid fa-arrow-left mr-1.5"></i>
            Back to Admin Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
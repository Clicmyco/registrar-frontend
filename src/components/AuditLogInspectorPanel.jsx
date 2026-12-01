// src/components/AuditLogInspectorPanel.jsx
import { useState, useEffect } from "react";
import { getAuditLogs, exportAuditLogsCsv } from "../services/api";

const CATEGORIES = [
  { id: "ALL", label: "All Events" },
  { id: "HOLD", label: "Academic Holds" },
  { id: "GRADE", label: "Grades & Batch" },
  { id: "ENROLLMENT", label: "Enrollments" },
  { id: "COURSE", label: "Courses & Terms" },
  { id: "EXAM", label: "Exams & Proctors" },
  { id: "IMPORT", label: "Bulk Imports" },
  { id: "USER", label: "Users & Security" },
];

function getActionBadgeStyle(action = "") {
  const upper = action.toUpperCase();
  if (upper.includes("HOLD_PLACED") || upper.includes("REJECT") || upper.includes("DROP")) {
    return "bg-rose-50 text-rose-700 border-rose-200";
  }
  if (upper.includes("HOLD_LIFTED") || upper.includes("APPROV") || upper.includes("ENROLL")) {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  if (upper.includes("GRADE") || upper.includes("BATCH")) {
    return "bg-indigo-50 text-indigo-700 border-indigo-200";
  }
  if (upper.includes("EXAM") || upper.includes("PROCTOR")) {
    return "bg-teal-50 text-teal-800 border-teal-200";
  }
  if (upper.includes("IMPORT")) {
    return "bg-amber-50 text-amber-800 border-amber-200";
  }
  if (upper.includes("ROLE") || upper.includes("USER") || upper.includes("PASSWORD") || upper.includes("PROFILE")) {
    return "bg-sky-50 text-sky-700 border-sky-200";
  }
  if (upper.includes("COURSE") || upper.includes("TERM") || upper.includes("INSTRUCTOR")) {
    return "bg-purple-50 text-purple-700 border-purple-200";
  }
  return "bg-slate-100 text-slate-700 border-slate-200";
}

function formatTimestamp(rawTimestamp) {
  if (!rawTimestamp) return "—";
  const parsed = new Date(rawTimestamp);
  if (Number.isNaN(parsed.getTime())) return String(rawTimestamp);
  return parsed.toLocaleString(undefined, {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function AuditLogInspectorPanel({ refreshTrigger = 0 }) {
  const [logs, setLogs] = useState([]);
  const [category, setCategory] = useState("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [actorInput, setActorInput] = useState("");
  const [debouncedActor, setDebouncedActor] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState("");
  const [manualRefresh, setManualRefresh] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput);
      setDebouncedActor(actorInput);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput, actorInput]);

  useEffect(() => {
    if (fromDate && toDate && fromDate > toDate) {
      setError("From date cannot be after To date.");
      setLogs([]);
      return;
    }

    let cancelled = false;
    const fetchLogs = async () => {
      setIsLoading(true);
      setError("");
      try {
        const data = await getAuditLogs(category, debouncedQuery, {
          actorEmail: debouncedActor,
          fromDate,
          toDate,
        });
        if (!cancelled) {
          setLogs(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Failed to load system audit logs.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchLogs();
    return () => {
      cancelled = true;
    };
  }, [category, debouncedQuery, debouncedActor, fromDate, toDate, refreshTrigger, manualRefresh]);

  const hasActiveFilters = Boolean(
    category !== "ALL" || searchInput.trim() || actorInput.trim() || fromDate || toDate
  );

  const handleResetFilters = () => {
    setCategory("ALL");
    setSearchInput("");
    setDebouncedQuery("");
    setActorInput("");
    setDebouncedActor("");
    setFromDate("");
    setToDate("");
    setError("");
  };

  const handleExportCsv = async () => {
    if (fromDate && toDate && fromDate > toDate) {
      setError("From date cannot be after To date.");
      return;
    }
    setIsExporting(true);
    setError("");
    try {
      await exportAuditLogsCsv({
        category,
        query: debouncedQuery,
        actorEmail: debouncedActor,
        fromDate,
        toDate,
      });
      setManualRefresh((n) => n + 1);
    } catch (err) {
      setError(err.message || "Failed to export compliance audit CSV.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center text-sm">
            <i className="fa-solid fa-shield-halved"></i>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900">
                System Audit Log Inspector
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold">
                {logs.length} {logs.length === 1 ? "entry" : "entries"}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Immutable compliance trail of holds, grades, exams, bulk imports &amp; account changes
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-600 transition"
            >
              Reset Filters
            </button>
          )}
          <button
            type="button"
            disabled={isLoading}
            onClick={() => setManualRefresh((n) => n + 1)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-indigo-600 hover:bg-indigo-50 disabled:opacity-50 transition"
          >
            <i className="fa-solid fa-rotate mr-1"></i>
            {isLoading ? "Loading..." : "Refresh"}
          </button>
          <button
            type="button"
            disabled={isLoading || isExporting || logs.length === 0}
            onClick={handleExportCsv}
            className="px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 disabled:opacity-50 transition"
          >
            <i className="fa-solid fa-file-csv mr-1"></i>
            {isExporting ? "Exporting..." : "Export CSV"}
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                active
                  ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Compliance Filter Bar: Actor Email, Date Range & Keyword Search */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
        <div className="lg:col-span-4 relative">
          <i className="fa-solid fa-user-check text-slate-400 text-xs absolute left-3 top-1/2 -translate-y-1/2"></i>
          <input
            type="text"
            value={actorInput}
            onChange={(e) => setActorInput(e.target.value)}
            placeholder="Filter by actor email..."
            className="w-full pl-8 pr-7 py-1.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {actorInput && (
            <button
              type="button"
              onClick={() => setActorInput("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs font-bold"
              title="Clear actor filter"
            >
              ✕
            </button>
          )}
        </div>

        <div className="lg:col-span-2 flex items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-500 shrink-0">From</span>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="lg:col-span-2 flex items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-500 shrink-0">To</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="lg:col-span-4 relative">
          <i className="fa-solid fa-magnifying-glass text-slate-400 text-xs absolute left-3 top-1/2 -translate-y-1/2"></i>
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search action, entity, or details..."
            className="w-full pl-8 pr-7 py-1.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs font-bold"
              title="Clear keyword search"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {error}
        </div>
      )}

      {/* Audit Table */}
      {isLoading && logs.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500">
          Loading compliance audit trail...
        </div>
      ) : logs.length === 0 ? (
        <div className="py-10 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
          No audit log records match the current filter.
        </div>
      ) : (
        <div className="overflow-x-auto max-h-96 overflow-y-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Action</th>
                <th className="py-2.5 px-3">Entity</th>
                <th className="py-2.5 px-3">Actor</th>
                <th className="py-2.5 px-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {logs.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                    {formatTimestamp(entry.timestamp)}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 rounded-md border font-mono text-[11px] font-bold ${getActionBadgeStyle(
                        entry.action
                      )}`}
                    >
                      {entry.action}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                    {entry.targetEntity}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-800 whitespace-nowrap">
                    {entry.actorEmail}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 max-w-md">
                    {entry.details || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
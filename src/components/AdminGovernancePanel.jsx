import { useState, useEffect } from "react";
import {
  getAdminUsers,
  updateUserRoles,
  updateUserStatus,
  updateAdminUserBatch,
  updateAdminUserDepartment,
  getAuditLogs,
} from "../services/api";

const ALL_ROLES = [
  "ROLE_STUDENT",
  "ROLE_ADVISOR",
  "ROLE_REGISTRAR",
  "ROLE_ADMIN",
  "ROLE_INSTRUCTOR",
];

const PROGRAM_OPTIONS = [
  { key: "UG-SE", level: "UG", dept: "SE", label: "UG • Software Engineering (SE)" },
  { key: "UG-CS", level: "UG", dept: "CS", label: "UG • Computer Science (CS)" },
  { key: "PG-CYS", level: "PG", dept: "CYS", label: "PG • Cyber Security (CYS)" },
  { key: "PG-IS", level: "PG", dept: "IS", label: "PG • Information Systems (IS)" },
  { key: "PG-CS", level: "PG", dept: "CS", label: "PG • Computer Science (CS)" },
];

export default function AdminGovernancePanel() {
  const [activeTab, setActiveTab] = useState("users");
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  // Compressed-by-default filter states (empty string = unselected / collapsed)
  const [roleFilter, setRoleFilter] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [batchFilter, setBatchFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [manualExpand, setManualExpand] = useState(false);

  // Exception Reassignment State
  const [reassigningUserId, setReassigningUserId] = useState(null);
  const [batchDraft, setBatchDraft] = useState("");

  const loadData = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const [usersData, logsData] = await Promise.all([
        getAdminUsers(),
        getAuditLogs(),
      ]);
      setUsers(Array.isArray(usersData) ? usersData : []);
      setLogs(Array.isArray(logsData) ? logsData : []);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Failed to load admin governance data.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const getUserProgramKey = (u) => {
    if (u.degreeLevel && u.departmentCode) {
      return `${u.degreeLevel}-${u.departmentCode}`;
    }
    if (u.batch) {
      const parts = u.batch.split("-");
      if (parts.length >= 2 && (parts[0] === "UG" || parts[0] === "PG")) {
        return `${parts[0]}-${parts[1]}`;
      }
    }
    return "";
  };

  const handleCollapseList = () => {
    setRoleFilter("");
    setDeptFilter("");
    setBatchFilter("");
    setSearchQuery("");
    setManualExpand(false);
    setReassigningUserId(null);
  };

  const handleToggleRole = async (user, roleName) => {
    const hasRole = user.roles.includes(roleName);
    const nextRoles = hasRole
      ? user.roles.filter((r) => r !== roleName)
      : [...user.roles, roleName];

    if (nextRoles.length === 0) {
      setFeedback({ type: "error", text: "A user must have at least one assigned role." });
      return;
    }

    setBusyId(user.id);
    setFeedback(null);
    try {
      const updated = await updateUserRoles(user.id, nextRoles);
      setUsers((prev) => prev.map((u) => (u.id === user.id ? updated : u)));
      setFeedback({ type: "success", text: `Updated roles for ${updated.email}.` });
      const freshLogs = await getAuditLogs();
      setLogs(Array.isArray(freshLogs) ? freshLogs : []);
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Could not update user roles." });
    } finally {
      setBusyId(null);
    }
  };

  const handleDepartmentChange = async (user, programKey) => {
    const selected = PROGRAM_OPTIONS.find((p) => p.key === programKey);
    setBusyId(user.id);
    setFeedback(null);
    try {
      const updated = await updateAdminUserDepartment(user.id, {
        degreeLevel: selected ? selected.level : null,
        departmentCode: selected ? selected.dept : null,
      });
      setUsers((prev) => prev.map((u) => (u.id === user.id ? updated : u)));
      setFeedback({
        type: "success",
        text: selected
          ? `Assigned ${updated.email} to ${selected.label}.`
          : `Cleared department assignment for ${updated.email}.`,
      });
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Could not update department." });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveReassign = async (user, explicitValue = null) => {
    const rawValue = explicitValue !== null ? explicitValue : batchDraft;
    const normalized = rawValue.trim().toUpperCase();

    setBusyId(user.id);
    setFeedback(null);
    try {
      const updated = await updateAdminUserBatch(user.id, normalized || null);
      setUsers((prev) => prev.map((u) => (u.id === user.id ? updated : u)));
      setReassigningUserId(null);
      setBatchDraft("");
      setFeedback({
        type: "success",
        text: updated.batch
          ? `Reassigned ${updated.email} to Batch ${updated.batch}.`
          : `Cleared cohort batch for ${updated.email} (individual track).`,
      });
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Could not reassign cohort batch." });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (user) => {
    setBusyId(user.id);
    setFeedback(null);
    try {
      const updated = await updateUserStatus(user.id, !user.active);
      setUsers((prev) => prev.map((u) => (u.id === user.id ? updated : u)));
      setFeedback({
        type: "success",
        text: `${updated.email} is now ${updated.active ? "Active" : "Inactive"}.`,
      });
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Could not update account status." });
    } finally {
      setBusyId(null);
    }
  };

  const isListUnfolded = Boolean(
    roleFilter || deptFilter || batchFilter || searchQuery.trim() || manualExpand
  );

  const effectiveRole = roleFilter || "ALL";
  const effectiveDept = deptFilter || "ALL";
  const effectiveBatch = batchFilter || "ALL";

  // Cascading batches scoped to the selected department
  const departmentScopedUsers = users.filter((u) => {
    const progKey = getUserProgramKey(u);
    if (effectiveDept === "ALL") return true;
    if (effectiveDept === "UNASSIGNED") return !progKey;
    return progKey === effectiveDept;
  });

  const cascadingBatches = Array.from(
    new Set(departmentScopedUsers.map((u) => u.batch).filter(Boolean))
  ).sort();

  const filteredUsers = departmentScopedUsers.filter((u) => {
    const isStud = u.roles?.includes("ROLE_STUDENT");
    const isInst = u.roles?.includes("ROLE_INSTRUCTOR");
    if (effectiveRole === "STUDENTS" && !isStud) return false;
    if (effectiveRole === "INSTRUCTORS" && !isInst) return false;
    if (effectiveRole === "STAFF" && (isStud || isInst)) return false;

    if (effectiveRole !== "INSTRUCTORS" && effectiveRole !== "STAFF") {
      if (effectiveBatch === "UNASSIGNED" && u.batch) return false;
      if (
        effectiveBatch !== "ALL" &&
        effectiveBatch !== "UNASSIGNED" &&
        u.batch !== effectiveBatch
      ) {
        return false;
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const nameMatch = (u.fullName || "").toLowerCase().includes(q);
      const emailMatch = (u.email || "").toLowerCase().includes(q);
      const batchMatch = (u.batch || "").toLowerCase().includes(q);
      if (!nameMatch && !emailMatch && !batchMatch) return false;
    }

    return true;
  });

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header & Tabs */}
      <div className="p-5 border-b border-slate-200 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              System Governance &amp; Security
            </h2>
            <p className="text-xs text-slate-500">
              Select a role, department, or batch filter below to unfold matching accounts
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("users")}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === "users"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Users &amp; Departments ({isListUnfolded ? filteredUsers.length : users.length})
            </button>
            <button
              onClick={() => setActiveTab("logs")}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === "logs"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Audit Logs ({logs.length})
            </button>
            <button
              onClick={loadData}
              className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
            >
              Refresh
            </button>
          </div>
        </div>

        {/* Cascading Filter Bar (Always visible; selecting any option unfolds the user list) */}
        {activeTab === "users" && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setBatchFilter("");
              }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                roleFilter
                  ? "border-indigo-300 bg-indigo-50/70 text-indigo-900"
                  : "border-slate-200 bg-slate-50 text-slate-700"
              }`}
            >
              <option value="">Filter by Role...</option>
              <option value="ALL">All Accounts ({users.length})</option>
              <option value="STUDENTS">
                Students ({users.filter((u) => u.roles?.includes("ROLE_STUDENT")).length})
              </option>
              <option value="INSTRUCTORS">
                Instructors ({users.filter((u) => u.roles?.includes("ROLE_INSTRUCTOR")).length})
              </option>
              <option value="STAFF">Advisors &amp; Admins</option>
            </select>

            <select
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setBatchFilter("");
              }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                deptFilter
                  ? "border-indigo-300 bg-indigo-50/70 text-indigo-900"
                  : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              <option value="">Filter by Department...</option>
              <option value="ALL">All Departments</option>
              {PROGRAM_OPTIONS.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
              <option value="UNASSIGNED">Unassigned Department</option>
            </select>

            {roleFilter !== "INSTRUCTORS" && roleFilter !== "STAFF" && (
              <select
                value={batchFilter}
                onChange={(e) => setBatchFilter(e.target.value)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                  batchFilter
                    ? "border-violet-400 bg-violet-100/70 text-violet-950"
                    : "border-violet-200 bg-violet-50/50 text-violet-900"
                }`}
              >
                <option value="">
                  {deptFilter && deptFilter !== "ALL"
                    ? `Filter ${deptFilter} Batch (${cascadingBatches.length})...`
                    : `Filter by Batch (${cascadingBatches.length})...`}
                </option>
                <option value="ALL">
                  {deptFilter && deptFilter !== "ALL"
                    ? `All ${deptFilter} Batches`
                    : "All Batches"}
                </option>
                <option value="UNASSIGNED">Individual / No Batch</option>
                {cascadingBatches.map((b) => (
                  <option key={b} value={b}>
                    Batch {b}
                  </option>
                ))}
              </select>
            )}

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, or batch..."
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 min-w-[190px]"
            />

            {isListUnfolded ? (
              <button
                type="button"
                onClick={handleCollapseList}
                className="ml-auto px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition"
              >
                <i className="fa-solid fa-chevron-up mr-1.5"></i>
                Collapse List
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setManualExpand(true)}
                className="ml-auto px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-xs font-semibold text-indigo-700 transition"
              >
                <i className="fa-solid fa-chevron-down mr-1.5"></i>
                Unfold All ({users.length})
              </button>
            )}
          </div>
        )}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`mx-5 mt-4 p-3 rounded-xl text-xs font-medium border flex items-center justify-between ${
            feedback.type === "error"
              ? "bg-rose-50 text-rose-800 border-rose-200"
              : "bg-emerald-50 text-emerald-800 border-emerald-200"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="font-bold ml-4 opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* Body */}
      {activeTab === "users" ? (
        loading ? (
          <div className="p-5 py-8 text-center text-sm text-slate-500">
            Loading governance records...
          </div>
        ) : !isListUnfolded ? (
          <div className="px-5 py-4 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              <i className="fa-solid fa-filter mr-1.5 text-indigo-500"></i>
              List compressed — pick a role, department, or batch dropdown above to unfold matching records.
            </span>
            <span className="font-mono font-semibold text-slate-600">
              {users.length} total accounts
            </span>
          </div>
        ) : (
          <div className="p-5 overflow-x-auto">
            {filteredUsers.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No user accounts match the active filter selection.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-4">User</th>
                    <th className="py-3 pr-4">Department</th>
                    <th className="py-3 pr-4">Cohort Batch</th>
                    <th className="py-3 pr-4">Assigned Roles (Click to Toggle)</th>
                    <th className="py-3 text-right">Status / Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => {
                    const isStudentAccount = u.roles?.includes("ROLE_STUDENT");
                    const isReassigning = reassigningUserId === u.id;
                    const currentProgKey = getUserProgramKey(u);

                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-4">
                          <div className="font-semibold text-slate-900">
                            {u.fullName || "Unnamed User"}
                          </div>
                          <div className="text-xs text-slate-500">{u.email}</div>
                        </td>

                        <td className="py-3 pr-4">
                          <select
                            value={currentProgKey}
                            disabled={busyId === u.id}
                            onChange={(e) => handleDepartmentChange(u, e.target.value)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                          >
                            <option value="">Unassigned</option>
                            {PROGRAM_OPTIONS.map((p) => (
                              <option key={p.key} value={p.key}>
                                {p.label}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-3 pr-4">
                          {!isStudentAccount ? (
                            <span className="text-xs text-slate-400 italic">Faculty / Staff</span>
                          ) : isReassigning ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <input
                                type="text"
                                value={batchDraft}
                                disabled={busyId === u.id}
                                onChange={(e) => setBatchDraft(e.target.value)}
                                placeholder="e.g. UG-SE-2026-A"
                                className="w-36 px-2.5 py-1 rounded-lg border border-violet-300 text-xs font-mono uppercase text-slate-800 bg-white"
                              />
                              <button
                                type="button"
                                disabled={busyId === u.id}
                                onClick={() => handleSaveReassign(u)}
                                className="px-2 py-1 rounded-lg bg-violet-600 text-white text-[11px] font-semibold"
                              >
                                Save
                              </button>
                              {u.batch && (
                                <button
                                  type="button"
                                  disabled={busyId === u.id}
                                  onClick={() => handleSaveReassign(u, "")}
                                  className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-semibold"
                                >
                                  Unassign
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setReassigningUserId(null)}
                                className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2.5 py-0.5 rounded-md text-xs font-mono font-semibold border ${
                                  u.batch
                                    ? "bg-violet-50 text-violet-800 border-violet-200"
                                    : "bg-slate-100 text-slate-500 border-slate-200 font-sans font-normal"
                                }`}
                              >
                                {u.batch ? u.batch : "Individual"}
                              </span>
                              <button
                                type="button"
                                disabled={busyId === u.id}
                                onClick={() => {
                                  setReassigningUserId(u.id);
                                  setBatchDraft(u.batch || "");
                                }}
                                className="px-2 py-0.5 rounded-lg text-[11px] font-semibold text-slate-600 hover:text-violet-700 hover:bg-violet-50 border border-slate-200 transition"
                              >
                                Reassign
                              </button>
                            </div>
                          )}
                        </td>

                        <td className="py-3 pr-4">
                          <div className="flex flex-wrap gap-1.5">
                            {ALL_ROLES.map((role) => {
                              const assigned = u.roles.includes(role);
                              return (
                                <button
                                  key={role}
                                  disabled={busyId === u.id}
                                  onClick={() => handleToggleRole(u, role)}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition disabled:opacity-50 ${
                                    assigned
                                      ? "bg-indigo-600 text-white border-indigo-600"
                                      : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300"
                                  }`}
                                >
                                  {role.replace("ROLE_", "")}
                                </button>
                              );
                            })}
                          </div>
                        </td>

                        <td className="py-3 text-right">
                          <button
                            disabled={busyId === u.id}
                            onClick={() => handleToggleStatus(u)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-50 ${
                              u.active
                                ? "bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200"
                                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                            }`}
                          >
                            {u.active ? "Deactivate" : "Activate"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )
      ) : (
        <div className="p-5 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 uppercase text-slate-500">
                <th className="py-3 pr-4">Timestamp</th>
                <th className="py-3 pr-4">Actor</th>
                <th className="py-3 pr-4">Action</th>
                <th className="py-3 pr-4">Target</th>
                <th className="py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-4 font-mono text-slate-500 whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-4 font-medium text-slate-800">{log.actorEmail}</td>
                  <td className="py-2.5 pr-4">
                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono font-semibold">
                      {log.action}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 text-slate-600">{log.targetEntity}</td>
                  <td className="py-2.5 text-slate-700">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
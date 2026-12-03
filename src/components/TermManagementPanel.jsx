import { useState, useEffect } from "react";
import { getAllTerms, createAcademicTerm, updateAcademicTerm } from "../services/api";

export default function TermManagementPanel({ onTermUpdated = null }) {
  const [terms, setTerms] = useState([]);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [addDropDeadline, setAddDropDeadline] = useState("");
  const [newIntakeOpen, setNewIntakeOpen] = useState(true);
  const [setActive, setSetActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Inline Edit State
  const [editingTermId, setEditingTermId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editDeadline, setEditDeadline] = useState("");

  const loadTerms = async () => {
    setLoading(true);
    try {
      const data = await getAllTerms();
      setTerms(Array.isArray(data) ? data : []);
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Failed to load academic terms." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTerms();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      setFeedback({ type: "error", text: "Term code and name are required." });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await createAcademicTerm({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        registrationOpen: true,
        newIntakeOpen,
        addDropDeadline: addDropDeadline || null,
        setActive,
      });
      setCode("");
      setName("");
      setAddDropDeadline("");
      setNewIntakeOpen(true);
      setFeedback({ type: "success", text: "Academic term created." });
      await loadTerms();
      if (typeof onTermUpdated === "function") onTermUpdated();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleToggle = async (term, updates) => {
    setBusy(true);
    setFeedback(null);
    try {
      await updateAcademicTerm(term.id, updates);
      setFeedback({ type: "success", text: `Updated ${term.name}.` });
      await loadTerms();
      if (typeof onTermUpdated === "function") onTermUpdated();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const startEditing = (term) => {
    setEditingTermId(term.id);
    setEditName(term.name || "");
    setEditDeadline(term.addDropDeadline || "");
    setFeedback(null);
  };

  const cancelEditing = () => {
    setEditingTermId(null);
    setEditName("");
    setEditDeadline("");
  };

  const handleSaveEdit = async (term) => {
    if (!editName.trim()) {
      setFeedback({ type: "error", text: "Academic term name cannot be blank." });
      return;
    }

    setBusy(true);
    setFeedback(null);
    try {
      await updateAcademicTerm(term.id, {
        name: editName.trim(),
        addDropDeadline: editDeadline || null,
        clearAddDropDeadline: !editDeadline,
      });
      setEditingTermId(null);
      setFeedback({
        type: "success",
        text: `Saved changes to ${term.code} (${editName.trim()}).`,
      });
      await loadTerms();
      if (typeof onTermUpdated === "function") onTermUpdated();
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Failed to update term." });
    } finally {
      setBusy(false);
    }
  };

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-5 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Academic Terms &amp; Registration Windows
          </h2>
          <p className="text-xs text-slate-500">
            Control active semesters, Cycle 1 new-student intake vs. Cycle 2 returning-only windows, and add/drop deadlines
          </p>
        </div>
        <button
          onClick={loadTerms}
          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
        >
          Refresh
        </button>
      </div>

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
            className="font-bold ml-3 opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Create Term Form */}
        <form onSubmit={handleCreate} className="lg:col-span-4 space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
            New Academic Term
          </div>
          <input
            type="text"
            placeholder="Code (e.g. 2027-SEM1)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono uppercase"
          />
          <input
            type="text"
            placeholder="Name (e.g. Semester I 2027)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
          />
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Registration Cycle Eligibility
            </label>
            <select
              value={newIntakeOpen ? "INTAKE_AND_RETURNING" : "RETURNING_ONLY"}
              onChange={(e) => setNewIntakeOpen(e.target.value === "INTAKE_AND_RETURNING")}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-800"
            >
              <option value="INTAKE_AND_RETURNING">
                Cycle 1: New Incoming + Returning Students
              </option>
              <option value="RETURNING_ONLY">
                Cycle 2: Returning Students Only (No New Intake)
              </option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Add / Drop Deadline
            </label>
            <input
              type="date"
              value={addDropDeadline}
              onChange={(e) => setAddDropDeadline(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={setActive}
              onChange={(e) => setSetActive(e.target.checked)}
            />
            Set as active semester immediately
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition disabled:opacity-50"
          >
            Create Term
          </button>
        </form>

        {/* Terms Table */}
        <div className="lg:col-span-8 overflow-x-auto">
          {loading ? (
            <div className="py-8 text-center text-xs text-slate-500">Loading terms...</div>
          ) : (
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 px-2">Term</th>
                  <th className="py-2 px-2">Add/Drop Deadline</th>
                  <th className="py-2 px-2">Cycle Intake</th>
                  <th className="py-2 px-2">Registration</th>
                  <th className="py-2 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {terms.map((t) => {
                  const isEditing = editingTermId === t.id;
                  const isDeadlinePassed = Boolean(
                    t.addDropDeadline && todayIso > t.addDropDeadline
                  );
                  const allowsNewIntake = t.newIntakeOpen !== false;

                  return (
                    <tr key={t.id} className={isEditing ? "bg-indigo-50/40" : ""}>
                      <td className="py-3 px-2">
                        {isEditing ? (
                          <div className="space-y-1">
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="w-full max-w-[220px] px-2.5 py-1 rounded-lg border border-indigo-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                            <div className="font-mono text-[11px] text-slate-500 flex items-center gap-1.5">
                              <span>{t.code}</span>
                              {t.active && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800">
                                  Active
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="font-semibold text-slate-900 flex items-center gap-2">
                              {t.name}
                              {t.active && (
                                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800">
                                  Active
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-[11px] text-slate-500">{t.code}</div>
                          </>
                        )}
                      </td>

                      <td className="py-3 px-2 text-xs text-slate-600">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="date"
                              value={editDeadline}
                              onChange={(e) => setEditDeadline(e.target.value)}
                              className="px-2.5 py-1 rounded-lg border border-indigo-300 bg-white text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                            {editDeadline && (
                              <button
                                type="button"
                                onClick={() => setEditDeadline("")}
                                className="px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-500 hover:bg-slate-200 transition"
                                title="Clear deadline"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                        ) : t.addDropDeadline ? (
                          <span
                            className={`inline-flex items-center gap-1 font-mono ${
                              isDeadlinePassed ? "text-amber-700 font-semibold" : "text-slate-700"
                            }`}
                          >
                            {t.addDropDeadline}
                            {isDeadlinePassed && (
                              <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 text-[10px] font-sans font-bold">
                                Passed
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">No deadline</span>
                        )}
                      </td>

                      <td className="py-3 px-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
                            allowsNewIntake
                              ? "bg-violet-50 text-violet-700 border-violet-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          {allowsNewIntake ? "New + Returning" : "Returning Only"}
                        </span>
                      </td>

                      <td className="py-3 px-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            t.registrationOpen
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}
                        >
                          {t.registrationOpen ? "Open" : "Closed"}
                        </span>
                      </td>

                      <td className="py-3 px-2 text-right">
                        {isEditing ? (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleSaveEdit(t)}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 transition"
                            >
                              {busy ? "Saving..." : "Save"}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={cancelEditing}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-600 transition"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => startEditing(t)}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition"
                              title="Edit term name or add/drop deadline"
                            >
                              <i className="fa-solid fa-pen-to-square mr-1"></i>
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleToggle(t, { newIntakeOpen: !allowsNewIntake })
                              }
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 transition"
                              title="Switch between Cycle 1 (New + Returning) and Cycle 2 (Returning Students Only)"
                            >
                              {allowsNewIntake ? "Set Returning-Only" : "Allow New Intake"}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleToggle(t, { registrationOpen: !t.registrationOpen })
                              }
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                            >
                              {t.registrationOpen ? "Close Reg." : "Open Reg."}
                            </button>
                            {!t.active && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleToggle(t, { active: true })}
                                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition"
                              >
                                Set Active
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}
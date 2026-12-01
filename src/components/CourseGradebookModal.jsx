// src/components/CourseGradebookModal.jsx
import { useState, useEffect } from "react";
import {
  getCourseGradebook,
  addGradebookComponent,
  deleteGradebookComponent,
  saveGradebookScores,
  publishGradebookFinalGrades,
} from "../services/api";

export default function CourseGradebookModal({
  isOpen,
  onClose,
  courseId,
  onPublished = null,
}) {
  const [gradebook, setGradebook] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // New component form
  const [compName, setCompName] = useState("");
  const [compWeight, setCompWeight] = useState("");
  const [compMaxScore, setCompMaxScore] = useState("100");
  const [isAddingComp, setIsAddingComp] = useState(false);

  // Score edits keyed by `${enrollmentId}_${componentId}`
  const [draftScores, setDraftScores] = useState({});
  const [isSavingScores, setIsSavingScores] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  const hydrateDraftScores = (data) => {
    const map = {};
    (data?.students || []).forEach((student) => {
      (student.scores || []).forEach((sc) => {
        const key = `${student.enrollmentId}_${sc.componentId}`;
        map[key] =
          sc.pointsEarned !== null && sc.pointsEarned !== undefined
            ? String(sc.pointsEarned)
            : "";
      });
    });
    setDraftScores(map);
  };

  const loadGradebook = async () => {
    if (!courseId) return;
    setIsLoading(true);
    setError("");
    try {
      const data = await getCourseGradebook(courseId);
      setGradebook(data);
      hydrateDraftScores(data);
    } catch (err) {
      setError(err.message || "Failed to load course gradebook.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && courseId) {
      setSuccessMsg("");
      setError("");
      loadGradebook();
    }
  }, [isOpen, courseId]);

  if (!isOpen || !courseId) return null;

  const handleAddComponent = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!compName.trim() || !compWeight) {
      setError("Enter both an assessment name and weight percentage.");
      return;
    }

    setIsAddingComp(true);
    try {
      await addGradebookComponent(courseId, {
        name: compName.trim(),
        weightPercentage: Number(compWeight),
        maxScore: Number(compMaxScore || 100),
      });
      setCompName("");
      setCompWeight("");
      setCompMaxScore("100");
      setSuccessMsg("Assessment component added.");
      await loadGradebook();
    } catch (err) {
      setError(err.message || "Failed to add component.");
    } finally {
      setIsAddingComp(false);
    }
  };

  const handleDeleteComponent = async (componentId) => {
    setError("");
    setSuccessMsg("");
    try {
      await deleteGradebookComponent(componentId);
      setSuccessMsg("Assessment component removed.");
      await loadGradebook();
    } catch (err) {
      setError(err.message || "Failed to remove component.");
    }
  };

  const handleScoreChange = (enrollmentId, componentId, value) => {
    const key = `${enrollmentId}_${componentId}`;
    setDraftScores((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSaveScores = async () => {
    if (!gradebook) return;
    setError("");
    setSuccessMsg("");
    setIsSavingScores(true);

    try {
      const entries = [];
      gradebook.students.forEach((student) => {
        gradebook.components.forEach((comp) => {
          const key = `${student.enrollmentId}_${comp.id}`;
          const raw = draftScores[key];
          const parsed =
            raw !== undefined && String(raw).trim() !== ""
              ? Number(raw)
              : null;

          entries.push({
            enrollmentId: student.enrollmentId,
            componentId: comp.id,
            pointsEarned: parsed,
            feedback: null,
          });
        });
      });

      const updated = await saveGradebookScores(courseId, entries);
      setGradebook(updated);
      hydrateDraftScores(updated);
      setSuccessMsg("Assessment scores saved and weighted averages recalculated.");
    } catch (err) {
      setError(err.message || "Failed to save assessment scores.");
    } finally {
      setIsSavingScores(false);
    }
  };

  const handlePublishFinalGrades = async () => {
    setError("");
    setSuccessMsg("");
    setIsPublishing(true);

    try {
      const updated = await publishGradebookFinalGrades(courseId);
      setGradebook(updated);
      hydrateDraftScores(updated);
      setSuccessMsg(
        "Calculated final letter grades have been published to official student transcripts."
      );
      if (typeof onPublished === "function") {
        onPublished(updated);
      }
    } catch (err) {
      setError(err.message || "Failed to publish final grades.");
    } finally {
      setIsPublishing(false);
    }
  };

  const totalWeight = gradebook?.totalConfiguredWeight ?? 0;
  const remainingWeight = Math.max(0, Math.round((100 - totalWeight) * 100) / 100);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-5xl w-full max-h-[92vh] flex flex-col shadow-xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
              Weighted Assessment Calculator
            </div>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">
              {gradebook
                ? `${gradebook.courseCode} — ${gradebook.courseTitle}`
                : "Loading Course Gradebook..."}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Define syllabus component weights (100% total), record scores, and publish calculated final grades
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-sm font-bold"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
              <i className="fa-solid fa-circle-check mr-1.5"></i>
              {successMsg}
            </div>
          )}

          {isLoading && !gradebook ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Loading gradebook configuration and roster...
            </div>
          ) : (
            gradebook && (
              <>
                {/* 1. Syllabus Weighting Configuration */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-slate-800">
                      Syllabus Weighting Breakdown
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                        gradebook.readyToPublish
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      {totalWeight}% / 100% Configured
                      {!gradebook.readyToPublish && ` (${remainingWeight}% remaining)`}
                    </span>
                  </div>

                  {/* Configured Components Pills */}
                  {gradebook.components.length === 0 ? (
                    <div className="text-xs text-slate-500 italic">
                      No grading components defined yet. Add Midterm, Final Exam, or Labs below.
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {gradebook.components.map((comp) => (
                        <div
                          key={comp.id}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs shadow-2xs"
                        >
                          <span className="font-bold text-slate-900">{comp.name}</span>
                          <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono font-bold text-[11px]">
                            {comp.weightPercentage}%
                          </span>
                          <span className="text-slate-400 text-[11px]">
                            (/{comp.maxScore})
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteComponent(comp.id)}
                            title="Remove component"
                            className="text-rose-500 hover:text-rose-700 ml-1 font-bold"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add Component Form */}
                  {remainingWeight > 0 && (
                    <form
                      onSubmit={handleAddComponent}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-slate-200/80"
                    >
                      <div className="sm:col-span-5">
                        <input
                          type="text"
                          maxLength={100}
                          value={compName}
                          onChange={(e) => setCompName(e.target.value)}
                          placeholder="Component name (e.g. Midterm Exam)"
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <input
                          type="number"
                          step="0.5"
                          min="1"
                          max={remainingWeight}
                          value={compWeight}
                          onChange={(e) => setCompWeight(e.target.value)}
                          placeholder={`Weight % (max ${remainingWeight})`}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <input
                          type="number"
                          step="1"
                          min="1"
                          max="1000"
                          value={compMaxScore}
                          onChange={(e) => setCompMaxScore(e.target.value)}
                          placeholder="Max pts"
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <button
                          type="submit"
                          disabled={isAddingComp}
                          className="w-full px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition"
                        >
                          {isAddingComp ? "Adding..." : "+ Add"}
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* 2. Student Assessment Matrix */}
                {gradebook.students.length === 0 ? (
                  <div className="p-6 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                    No actively enrolled students in this section yet.
                  </div>
                ) : gradebook.components.length === 0 ? (
                  <div className="p-6 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                    Add at least one grading component above to begin entering student scores.
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                          <th className="py-3 px-3">Student</th>
                          {gradebook.components.map((comp) => (
                            <th key={comp.id} className="py-3 px-3 text-center">
                              <div>{comp.name}</div>
                              <div className="text-[10px] font-normal text-slate-400">
                                {comp.weightPercentage}% (/{comp.maxScore})
                              </div>
                            </th>
                          ))}
                          <th className="py-3 px-3 text-center">Weighted %</th>
                          <th className="py-3 px-3 text-center">Projected</th>
                          <th className="py-3 px-3 text-center">Transcript</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {gradebook.students.map((st) => (
                          <tr key={st.enrollmentId} className="hover:bg-slate-50/70">
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-slate-900">
                                {st.studentName}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {st.studentEmail}
                              </div>
                            </td>

                            {gradebook.components.map((comp) => {
                              const key = `${st.enrollmentId}_${comp.id}`;
                              return (
                                <td key={comp.id} className="py-2.5 px-3 text-center">
                                  <input
                                    type="number"
                                    step="0.5"
                                    min="0"
                                    max={comp.maxScore}
                                    value={draftScores[key] ?? ""}
                                    onChange={(e) =>
                                      handleScoreChange(
                                        st.enrollmentId,
                                        comp.id,
                                        e.target.value
                                      )
                                    }
                                    placeholder="—"
                                    className="w-20 px-2 py-1 text-center rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                  />
                                </td>
                              );
                            })}

                            <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-800">
                              {st.gradedWeightCoverage > 0
                                ? `${st.totalWeightedScore.toFixed(1)}%`
                                : "—"}
                            </td>

                            <td className="py-2.5 px-3 text-center">
                              <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 font-bold">
                                {st.projectedLetterGrade}
                              </span>
                            </td>

                            <td className="py-2.5 px-3 text-center">
                              {st.publishedGrade ? (
                                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                                  {st.publishedGrade}
                                </span>
                              ) : (
                                <span className="text-slate-400 italic">Unposted</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )
          )}
        </div>

        {/* Footer Actions */}
        {gradebook && gradebook.components.length > 0 && gradebook.students.length > 0 && (
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-slate-500">
              {gradebook.readyToPublish
                ? "Weights total 100%. Ready to post calculated letter grades to official transcripts."
                : "Weights must equal 100% before publishing final grades."}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isSavingScores}
                onClick={handleSaveScores}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white text-xs font-semibold transition"
              >
                <i className="fa-solid fa-floppy-disk mr-1.5"></i>
                {isSavingScores ? "Saving..." : "Save Scores"}
              </button>

              <button
                type="button"
                disabled={!gradebook.readyToPublish || isPublishing}
                onClick={handlePublishFinalGrades}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-semibold transition shadow-2xs"
              >
                <i className="fa-solid fa-check-double mr-1.5"></i>
                {isPublishing
                  ? "Publishing..."
                  : "Publish Final Grades to Transcript"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
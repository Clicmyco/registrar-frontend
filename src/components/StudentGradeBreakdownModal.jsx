// src/components/StudentGradeBreakdownModal.jsx
import { useState, useEffect } from "react";
import { getMyCourseGradeBreakdown } from "../services/api";

export default function StudentGradeBreakdownModal({
  isOpen,
  onClose,
  courseId,
  courseCode = "",
  courseTitle = "",
}) {
  const [breakdown, setBreakdown] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen || !courseId) return;
    const loadBreakdown = async () => {
      setIsLoading(true);
      setError("");
      try {
        const data = await getMyCourseGradeBreakdown(courseId);
        setBreakdown(data);
      } catch (err) {
        setError(err.message || "Failed to load gradebook breakdown.");
      } finally {
        setIsLoading(false);
      }
    };
    loadBreakdown();
  }, [isOpen, courseId]);

  if (!isOpen || !courseId) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full p-6 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
              Course Assessment Breakdown
            </div>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">
              {courseCode ? `${courseCode} — ${courseTitle}` : "Assessment Scores"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-sm font-bold"
          >
            ✕
          </button>
        </div>

        {isLoading ? (
          <div className="py-8 text-center text-xs text-slate-500">
            Loading assessment scores...
          </div>
        ) : error ? (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
            {error}
          </div>
        ) : breakdown ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Weighted Total</div>
                <div className="text-base font-extrabold text-indigo-800">
                  {breakdown.gradedWeightCoverage > 0
                    ? `${breakdown.totalWeightedScore.toFixed(1)}%`
                    : "—"}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Projected Grade</div>
                <div className="text-base font-extrabold text-slate-900">
                  {breakdown.projectedLetterGrade}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                <div className="text-[11px] text-emerald-700">Posted Transcript</div>
                <div className="text-base font-extrabold text-emerald-900">
                  {breakdown.publishedGrade || "Pending"}
                </div>
              </div>
            </div>

            {!breakdown.scores || breakdown.scores.length === 0 ? (
              <div className="p-5 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                Your instructor has not published individual assessment weights for this course yet.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                      <th className="py-2.5 px-3">Assessment</th>
                      <th className="py-2.5 px-3 text-center">Weight</th>
                      <th className="py-2.5 px-3 text-center">Score</th>
                      <th className="py-2.5 px-3 text-right">Contribution</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {breakdown.scores.map((sc) => (
                      <tr key={sc.componentId}>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          {sc.componentName}
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-600">
                          {sc.weightPercentage}%
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono">
                          {sc.pointsEarned !== null && sc.pointsEarned !== undefined
                            ? `${sc.pointsEarned} / ${sc.maxScore}`
                            : "Not Graded"}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-indigo-700">
                          {sc.pointsEarned !== null && sc.pointsEarned !== undefined
                            ? `${sc.weightedContribution.toFixed(2)}%`
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : null}

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
// src/components/DegreeAuditPanel.jsx
import { useState, useEffect } from "react";
import {
  getMyDegreeAudit,
  getMyGraduationPetitions,
  submitGraduationPetition,
  getMyActiveHolds,
  getMyTranscript,
  getAllTerms,
  downloadMyDiplomaPdf,
} from "../services/api";

const statusStyles = {
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  IN_PROGRESS: "bg-amber-50 text-amber-700 border-amber-200",
  REMAINING: "bg-slate-100 text-slate-600 border-slate-200",
};

const petitionBadgeStyles = {
  PENDING: "bg-amber-50 text-amber-800 border-amber-200",
  APPROVED: "bg-indigo-50 text-indigo-800 border-indigo-200",
  CONFERRED: "bg-emerald-50 text-emerald-800 border-emerald-200",
  REJECTED: "bg-rose-50 text-rose-800 border-rose-200",
};

export default function DegreeAuditPanel({ refreshTrigger }) {
  const [audit, setAudit] = useState(null);
  const [petitions, setPetitions] = useState([]);
  const [activeHoldsCount, setActiveHoldsCount] = useState(0);
  const [cumulativeGpa, setCumulativeGpa] = useState(null);
  const [terms, setTerms] = useState([]);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [bannerSuccess, setBannerSuccess] = useState("");

  // Graduation Application Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [diplomaName, setDiplomaName] = useState("");
  const [targetTermId, setTargetTermId] = useState("");
  const [studentNote, setStudentNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");

  const loadAudit = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [auditData, myPetitions, holds, transcript, termList] = await Promise.all([
        getMyDegreeAudit(),
        getMyGraduationPetitions().catch(() => []),
        getMyActiveHolds().catch(() => []),
        getMyTranscript().catch(() => null),
        getAllTerms().catch(() => []),
      ]);

      setAudit(auditData);
      setPetitions(Array.isArray(myPetitions) ? myPetitions : []);
      setActiveHoldsCount(Array.isArray(holds) ? holds.length : 0);
      setCumulativeGpa(
        transcript && typeof transcript.cumulativeGpa === "number"
          ? transcript.cumulativeGpa
          : null
      );

      const safeTerms = Array.isArray(termList) ? termList : [];
      setTerms(safeTerms);
      if (!targetTermId && safeTerms.length > 0) {
        const active = safeTerms.find((t) => t.active);
        if (active) setTargetTermId(String(active.id));
      }
      if (!diplomaName && auditData?.studentName) {
        setDiplomaName(auditData.studentName);
      }
    } catch (err) {
      setError(err.message || "Failed to load degree audit.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAudit();
  }, [refreshTrigger]);

  if (isLoading && !audit) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm text-xs text-slate-500 text-center">
        Evaluating graduation requirements...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 rounded-2xl border border-rose-200 p-4 text-xs text-rose-800">
        {error}
      </div>
    );
  }

  if (!audit) return null;

  const completedPct = Math.min(100, audit.completionPercentage || 0);
  const inProgressPct =
    audit.totalRequiredCredits > 0
      ? Math.min(
          100 - completedPct,
          Math.round((audit.inProgressCredits / audit.totalRequiredCredits) * 1000) / 10
        )
      : 0;

  const gpaEligible = cumulativeGpa === null || cumulativeGpa >= 2.0;
  const holdsClear = activeHoldsCount === 0;
  const creditsComplete = Boolean(audit.eligibleForGraduation);
  const canApply = creditsComplete && holdsClear && gpaEligible;

  const activeOrConferredPetition = petitions.find((p) =>
    ["PENDING", "APPROVED", "CONFERRED"].includes(p.status)
  );
  const latestRejectedPetition = petitions.find((p) => p.status === "REJECTED");

  const openApplicationModal = () => {
    setDiplomaName(audit.studentName || "");
    setStudentNote("");
    setModalError("");
    setIsModalOpen(true);
  };

  const handleSubmitApplication = async (e) => {
    e.preventDefault();
    setModalError("");

    if (!diplomaName.trim()) {
      setModalError("Please enter your full legal name as it should appear on your diploma.");
      return;
    }

    setIsSubmitting(true);
    try {
      await submitGraduationPetition({
        programCode: audit.programCode,
        diplomaName: diplomaName.trim(),
        targetTermId: targetTermId ? Number(targetTermId) : null,
        studentNote: studentNote.trim(),
      });

      setBannerSuccess(
        `Graduation clearance application submitted for ${audit.programName} (${audit.programCode}).`
      );
      setIsModalOpen(false);
      await loadAudit();
    } catch (err) {
      setModalError(err.message || "Failed to submit graduation clearance petition.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900">
                Degree Audit &amp; Graduation Progress
              </h3>
              <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono text-xs font-semibold">
                {audit.programCode}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{audit.programName}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold border ${
                activeOrConferredPetition?.status === "CONFERRED"
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : audit.eligibleForGraduation
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-indigo-50 text-indigo-700 border-indigo-200"
              }`}
            >
              {activeOrConferredPetition?.status === "CONFERRED"
                ? "Degree Conferred"
                : audit.eligibleForGraduation
                ? "Eligible for Graduation"
                : `${completedPct}% Complete`}
            </span>

            {!activeOrConferredPetition && (
              <button
                type="button"
                disabled={!canApply}
                onClick={openApplicationModal}
                title={
                  canApply
                    ? "Submit formal graduation clearance petition"
                    : "Complete all required credits, clear active holds, and maintain at least a 2.00 GPA to apply"
                }
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-semibold transition shadow-2xs"
              >
                <i className="fa-solid fa-graduation-cap mr-1.5"></i>
                Apply for Graduation
              </button>
            )}

            <button
              onClick={loadAudit}
              disabled={isLoading}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-indigo-600 hover:bg-indigo-50 transition"
            >
              <i className="fa-solid fa-rotate mr-1"></i>Refresh
            </button>
          </div>
        </div>

        {bannerSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center justify-between">
            <span>
              <i className="fa-solid fa-circle-check mr-1.5"></i>
              {bannerSuccess}
            </span>
            <button
              type="button"
              onClick={() => setBannerSuccess("")}
              className="font-bold ml-3 opacity-75 hover:opacity-100"
            >
              ✕
            </button>
          </div>
        )}

        {/* Multi-Segment Progress Bar */}
        <div className="space-y-2">
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
            <div
              className="bg-emerald-500 h-full transition-all duration-300"
              style={{ width: `${completedPct}%` }}
              title={`Completed: ${audit.completedCredits} Cr`}
            />
            <div
              className="bg-amber-400 h-full transition-all duration-300"
              style={{ width: `${inProgressPct}%` }}
              title={`In Progress: ${audit.inProgressCredits} Cr`}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">Required Credits</div>
              <div className="text-base font-extrabold text-slate-900">
                {audit.totalRequiredCredits} Cr
              </div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <div className="text-[11px] text-emerald-700 font-medium">Completed</div>
              <div className="text-base font-extrabold text-emerald-900">
                {audit.completedCredits} Cr
              </div>
            </div>
            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200">
              <div className="text-[11px] text-amber-700 font-medium">In Progress</div>
              <div className="text-base font-extrabold text-amber-900">
                {audit.inProgressCredits} Cr
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">Remaining</div>
              <div className="text-base font-extrabold text-indigo-700">
                {audit.remainingCredits} Cr
              </div>
            </div>
          </div>
        </div>

        {/* Graduation Clearance Status Card */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-slate-800 flex items-center gap-2">
              <i className="fa-solid fa-award text-indigo-600"></i>
              Graduation Clearance Readiness
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span
                className={`px-2 py-0.5 rounded border ${
                  creditsComplete
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-white text-slate-600 border-slate-200"
                }`}
              >
                {creditsComplete ? "✓" : "•"} Curriculum ({audit.completedCredits}/
                {audit.totalRequiredCredits} Cr)
              </span>
              <span
                className={`px-2 py-0.5 rounded border ${
                  gpaEligible
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-rose-50 text-rose-700 border-rose-200"
                }`}
              >
                {gpaEligible ? "✓" : "✕"} GPA ≥ 2.00
                {cumulativeGpa !== null ? ` (${cumulativeGpa.toFixed(2)})` : ""}
              </span>
              <span
                className={`px-2 py-0.5 rounded border ${
                  holdsClear
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-rose-50 text-rose-700 border-rose-200"
                }`}
              >
                {holdsClear ? "✓ Zero Active Holds" : `✕ ${activeHoldsCount} Active Hold(s)`}
              </span>
            </div>
          </div>

          {activeOrConferredPetition ? (
            <div className="p-3 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${
                      petitionBadgeStyles[activeOrConferredPetition.status] ||
                      "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {activeOrConferredPetition.status}
                  </span>
                  <span className="font-bold text-slate-900">
                    Diploma Name: {activeOrConferredPetition.diplomaName}
                  </span>
                  {activeOrConferredPetition.targetTermName && (
                    <span className="text-slate-500">
                      • Target Term: {activeOrConferredPetition.targetTermName}
                    </span>
                  )}
                </div>

                <div className="text-[11px] text-slate-500">
                  Submitted{" "}
                  {new Date(activeOrConferredPetition.submittedAt).toLocaleDateString()} •
                  Snapshot: {activeOrConferredPetition.completedCreditsSnapshot}/
                  {activeOrConferredPetition.requiredCreditsSnapshot} Cr (GPA{" "}
                  {Number(activeOrConferredPetition.cumulativeGpaSnapshot).toFixed(2)})
                </div>

                {activeOrConferredPetition.reviewerNote && (
                  <div className="text-[11px] text-slate-700">
                    <span className="font-semibold">Registrar Note:</span>{" "}
                    {activeOrConferredPetition.reviewerNote}
                  </div>
                )}
              </div>

              {activeOrConferredPetition.status === "CONFERRED" && (
  <div className="flex flex-wrap items-center gap-2 shrink-0">
    {activeOrConferredPetition.conferredAt && (
      <div className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
        Conferred{" "}
        {new Date(activeOrConferredPetition.conferredAt).toLocaleDateString()}
      </div>
    )}
    <button
      type="button"
      onClick={() =>
        downloadMyDiplomaPdf().catch((err) => setError(err.message))
      }
      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition shadow-2xs"
    >
      <i className="fa-solid fa-award mr-1.5"></i>
      Download Diploma PDF
    </button>
  </div>
)}
            </div>
          ) : (
            latestRejectedPetition && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-800">
                <span className="font-bold">Previous application declined:</span>{" "}
                {latestRejectedPetition.reviewerNote ||
                  "Please resolve outstanding items and reapply."}
              </div>
            )
          )}
        </div>

        {/* Checklist Table */}
        {audit.requirements.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500 text-center">
            No curriculum requirements have been configured for {audit.programCode} yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 px-2">Type</th>
                  <th className="py-2.5 px-2">Requirement</th>
                  <th className="py-2.5 px-2 text-center">Credits</th>
                  <th className="py-2.5 px-2 text-center">Grade</th>
                  <th className="py-2.5 px-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {audit.requirements.map((item) => (
                  <tr key={item.requirementId} className="hover:bg-slate-50">
                    <td className="py-3 px-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          item.category === "CORE"
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-purple-50 text-purple-700"
                        }`}
                      >
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3 px-2">
                      <div className="font-semibold text-slate-900">
                        {item.category === "CORE"
                          ? `${item.courseCode} — ${item.courseTitle}`
                          : item.courseTitle}
                      </div>
                      {item.description && (
                        <div className="text-[11px] text-slate-500">{item.description}</div>
                      )}
                    </td>
                    <td className="py-3 px-2 text-center font-semibold text-slate-700">
                      {item.creditsEarned} / {item.creditsRequired} Cr
                    </td>
                    <td className="py-3 px-2 text-center">
                      {item.gradeAchieved ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-xs font-bold">
                          {item.gradeAchieved}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-right">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          statusStyles[item.status] || statusStyles.REMAINING
                        }`}
                      >
                        {item.status.replace("_", " ")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Graduation Application Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Commencement &amp; Degree Conferral
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  Apply for Graduation Clearance
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {audit.programName} ({audit.programCode}) • {audit.completedCredits}/
                  {audit.totalRequiredCredits} Credits Completed
                </p>
              </div>
              <button
                type="button"
                onClick={() => !isSubmitting && setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {modalError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                {modalError}
              </div>
            )}

            <form onSubmit={handleSubmitApplication} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Official Diploma Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  maxLength={150}
                  value={diplomaName}
                  onChange={(e) => setDiplomaName(e.target.value)}
                  placeholder="Full legal name as it will be printed on your diploma"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Graduation Term
                </label>
                <select
                  value={targetTermId}
                  onChange={(e) => setTargetTermId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">Active Semester (Default)</option>
                  {terms.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Additional Note for Advising / Registrar{" "}
                  <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={studentNote}
                  onChange={(e) => setStudentNote(e.target.value)}
                  placeholder="Honors thesis title, mailing address confirmation, or special notes..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold transition shadow-2xs"
                >
                  {isSubmitting ? "Submitting..." : "Submit Graduation Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
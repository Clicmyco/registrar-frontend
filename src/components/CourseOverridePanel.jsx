// src/components/CourseOverridePanel.jsx
import { useState, useEffect } from "react";
import {
  getAllCourses,
  getAllTerms,
  getMyOverridePetitions,
  submitOverridePetition,
} from "../services/api";

const statusBadgeStyles = {
  PENDING: "bg-amber-50 text-amber-800 border-amber-200",
  APPROVED: "bg-emerald-50 text-emerald-800 border-emerald-200",
  REJECTED: "bg-rose-50 text-rose-800 border-rose-200",
};

export default function CourseOverridePanel({
  courses: externalCourses = null,
  terms: externalTerms = null,
  prefillPetition = null,
  onClearPrefill = null,
}) {
  const [petitions, setPetitions] = useState([]);
  const [courses, setCourses] = useState(externalCourses || []);
  const [terms, setTerms] = useState(externalTerms || []);
  const [isLoading, setIsLoading] = useState(false);

  // Modal & Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [petitionType, setPetitionType] = useState("PREREQUISITE_WAIVER");
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedTermId, setSelectedTermId] = useState("");
  const [requestedMaxCredits, setRequestedMaxCredits] = useState("21");
  const [studentJustification, setStudentJustification] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [bannerSuccess, setBannerSuccess] = useState("");

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [myPetitions, catalogData, termsData] = await Promise.all([
        getMyOverridePetitions().catch(() => []),
        externalCourses ? Promise.resolve(externalCourses) : getAllCourses().catch(() => []),
        externalTerms ? Promise.resolve(externalTerms) : getAllTerms().catch(() => []),
      ]);

      setPetitions(Array.isArray(myPetitions) ? myPetitions : []);
      const safeCourses = Array.isArray(catalogData) ? catalogData : [];
      const safeTerms = Array.isArray(termsData) ? termsData : [];
      setCourses(safeCourses);
      setTerms(safeTerms);

      if (!selectedTermId && safeTerms.length > 0) {
        const activeTerm = safeTerms.find((t) => t.active);
        if (activeTerm) setSelectedTermId(String(activeTerm.id));
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (externalCourses) setCourses(externalCourses);
  }, [externalCourses]);

  useEffect(() => {
    if (externalTerms) setTerms(externalTerms);
  }, [externalTerms]);

  // Allow StudentDashboard to open the modal pre-filled when an enrollment hits a rule block
  useEffect(() => {
    if (!prefillPetition) return;
    setPetitionType(prefillPetition.petitionType || "PREREQUISITE_WAIVER");
    setSelectedCourseId(prefillPetition.courseId ? String(prefillPetition.courseId) : "");
    if (prefillPetition.termId) setSelectedTermId(String(prefillPetition.termId));
    if (prefillPetition.requestedMaxCredits) {
      setRequestedMaxCredits(String(prefillPetition.requestedMaxCredits));
    }
    setStudentJustification("");
    setFormError("");
    setIsModalOpen(true);
  }, [prefillPetition]);

  const prerequisiteCourses = courses.filter((c) => Boolean(c.prerequisiteCourseCode));

  const openNewPetition = (defaultType = "PREREQUISITE_WAIVER") => {
    setPetitionType(defaultType);
    setSelectedCourseId(
      defaultType === "PREREQUISITE_WAIVER" && prerequisiteCourses.length > 0
        ? String(prerequisiteCourses[0].id)
        : ""
    );
    setRequestedMaxCredits("21");
    setStudentJustification("");
    setFormError("");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setIsModalOpen(false);
    setFormError("");
    if (typeof onClearPrefill === "function") {
      onClearPrefill();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!studentJustification.trim()) {
      setFormError("Please provide an academic justification for your petition.");
      return;
    }

    if (petitionType === "PREREQUISITE_WAIVER" && !selectedCourseId) {
      setFormError("Please select the target course requiring a prerequisite waiver.");
      return;
    }

    const parsedCredits = Number(requestedMaxCredits);
    if (
      petitionType === "CREDIT_OVERLOAD" &&
      (Number.isNaN(parsedCredits) || parsedCredits < 20 || parsedCredits > 27)
    ) {
      setFormError("Requested semester credit ceiling must be between 20 and 27 credits.");
      return;
    }

    setIsSubmitting(true);
    try {
      await submitOverridePetition({
        petitionType,
        courseId: petitionType === "PREREQUISITE_WAIVER" ? Number(selectedCourseId) : null,
        termId: selectedTermId ? Number(selectedTermId) : null,
        requestedMaxCredits: petitionType === "CREDIT_OVERLOAD" ? parsedCredits : null,
        studentJustification: studentJustification.trim(),
      });

      setBannerSuccess(
        petitionType === "PREREQUISITE_WAIVER"
          ? "Prerequisite waiver petition submitted for advisor/registrar review."
          : `Credit overload petition (up to ${parsedCredits} credits) submitted for review.`
      );
      closeModal();
      await loadData();
    } catch (err) {
      setFormError(err.message || "Failed to submit override petition.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
              Academic Exceptions &amp; Waivers
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Course Override Petitions
            </h3>
            <p className="text-xs text-slate-500">
              Request a prerequisite waiver or credit overload above the 19-credit semester cap
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openNewPetition("PREREQUISITE_WAIVER")}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shadow-2xs"
            >
              <i className="fa-solid fa-key mr-1.5"></i>
              Request Prerequisite Waiver
            </button>
            <button
              type="button"
              onClick={() => openNewPetition("CREDIT_OVERLOAD")}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition shadow-2xs"
            >
              <i className="fa-solid fa-layer-group mr-1.5"></i>
              Request Credit Overload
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

        {isLoading ? (
          <div className="py-6 text-center text-xs text-slate-500">
            Loading override petitions...
          </div>
        ) : petitions.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No override petitions submitted yet. Once approved, you can immediately enroll in the unlocked course or extra credits.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
            {petitions.map((p) => {
              const isWaiver = p.petitionType === "PREREQUISITE_WAIVER";
              return (
                <div
                  key={p.id}
                  className="p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                          isWaiver
                            ? "bg-indigo-100 text-indigo-800"
                            : "bg-purple-100 text-purple-800"
                        }`}
                      >
                        {isWaiver ? "Prerequisite Waiver" : "Credit Overload"}
                      </span>

                      <span className="font-bold text-slate-900">
                        {isWaiver
                          ? `${p.courseCode} — ${p.courseTitle}`
                          : `Up to ${p.requestedMaxCredits} Credits${p.termName ? ` (${p.termName})` : ""}`}
                      </span>

                      {isWaiver && p.prerequisiteCourseCode && (
                        <span className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded font-medium">
                          Waives {p.prerequisiteCourseCode}
                        </span>
                      )}

                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                          statusBadgeStyles[p.status] || "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>

                    <p className="text-slate-600">{p.studentJustification}</p>

                    <div className="text-[11px] text-slate-400">
                      Submitted {new Date(p.submittedAt).toLocaleString()}
                      {p.reviewedByEmail && (
                        <span>
                          {" "}
                          • Reviewed by <strong className="text-slate-600">{p.reviewedByEmail}</strong>
                          {p.reviewerNote ? ` — "${p.reviewerNote}"` : ""}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Petition Submission Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Submit Course Override Petition
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reviewed by Academic Advising and the Office of the Registrar
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Petition Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: "PREREQUISITE_WAIVER", label: "Prerequisite Waiver" },
                    { value: "CREDIT_OVERLOAD", label: "Credit Overload (>19 Cr)" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPetitionType(opt.value)}
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold transition ${
                        petitionType === opt.value
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {petitionType === "PREREQUISITE_WAIVER" ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Course Requiring Waiver <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={selectedCourseId}
                    onChange={(e) => setSelectedCourseId(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select a course with a prerequisite...</option>
                    {prerequisiteCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.courseCode} — {c.title} (Requires {c.prerequisiteCourseCode})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Academic Term
                    </label>
                    <select
                      value={selectedTermId}
                      onChange={(e) => setSelectedTermId(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">Active Semester</option>
                      {terms.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Requested Credit Ceiling <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={requestedMaxCredits}
                      onChange={(e) => setRequestedMaxCredits(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {[20, 21, 22, 23, 24, 25, 26, 27].map((cr) => (
                        <option key={cr} value={cr}>
                          Up to {cr} Credits
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Academic Justification <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  maxLength={600}
                  value={studentJustification}
                  onChange={(e) => setStudentJustification(e.target.value)}
                  placeholder={
                    petitionType === "PREREQUISITE_WAIVER"
                      ? "Explain equivalent coursework, transfer credit, or instructor permission..."
                      : "Explain your current GPA standing, graduation timeline, and workload plan..."
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <div className="text-[11px] text-slate-400 text-right mt-0.5">
                  {studentJustification.length} / 600
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={closeModal}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition shadow-2xs"
                >
                  {isSubmitting ? "Submitting..." : "Submit Petition"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
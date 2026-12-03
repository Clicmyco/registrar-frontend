// src/pages/AdminDashboard.jsx
import { useState, useEffect } from "react";
import {
  getAllCourses,
  createCourse,
  getCourseRoster,
  assignGrade,
  getAllTerms,
  getAdminUsers,
  assignCourseInstructor,
  adminDropEnrollment,
  exportCourseRosterCsv,
  exportCourseUtilizationCsv,
} from "../services/api";
import AdminGovernancePanel from "../components/AdminGovernancePanel";
import AdvisorApprovalQueue from "../components/AdvisorApprovalQueue";
import TermManagementPanel from "../components/TermManagementPanel";
import CurriculumManagerPanel from "../components/CurriculumManagerPanel";
import BatchGradeToolbar from "../components/BatchGradeToolbar";
import StudentHoldsManagerPanel from "../components/StudentHoldsManagerPanel";
import HoldClearanceReviewPanel from "../components/HoldClearanceReviewPanel";
import OverridePetitionReviewPanel from "../components/OverridePetitionReviewPanel";
import RegistrarAnalyticsPanel from "../components/RegistrarAnalyticsPanel";
import AuditLogInspectorPanel from "../components/AuditLogInspectorPanel";
import GraduationReviewPanel from "../components/GraduationReviewPanel";
import CourseGradebookModal from "../components/CourseGradebookModal";
import AcademicStandingPanel from "../components/AcademicStandingPanel";
import SectionCapacityModal from "../components/SectionCapacityModal";
import ExamScheduleModal from "../components/ExamScheduleModal";
import ExamConflictMatrixPanel from "../components/ExamConflictMatrixPanel";
import BulkCsvImportModal from "../components/BulkCsvImportModal";
import BursarTuitionLedgerPanel from "../components/BursarTuitionLedgerPanel";

const PROGRAM_OPTIONS = [
  { key: "UG-SE", level: "UG", dept: "SE", label: "UG • Software Engineering (SE)" },
  { key: "UG-CS", level: "UG", dept: "CS", label: "UG • Computer Science (CS)" },
  { key: "PG-CYS", level: "PG", dept: "CYS", label: "PG • Cyber Security (CYS)" },
  { key: "PG-IS", level: "PG", dept: "IS", label: "PG • Information Systems (IS)" },
  { key: "PG-CS", level: "PG", dept: "CS", label: "PG • Computer Science (CS)" },
];

export default function AdminDashboard({ user, navigate }) {
  const [courses, setCourses] = useState([]);
  const [isLoadingCourses, setIsLoadingCourses] = useState(false);
  const [analyticsRefreshKey, setAnalyticsRefreshKey] = useState(0);
  const [holdsRefreshKey, setHoldsRefreshKey] = useState(0);

  // Create Course Form State
  const [courseCode, setCourseCode] = useState("");
  const [title, setTitle] = useState("");
  const [credits, setCredits] = useState("3");
  const [maxCapacity, setMaxCapacity] = useState("30");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [prerequisiteCourseId, setPrerequisiteCourseId] = useState("");
  const [instructorId, setInstructorId] = useState("");
  const [instructors, setInstructors] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [assigningInstructorCourseId, setAssigningInstructorCourseId] = useState(null);

  // Program / Department & Cascading Batch State
  const [courseProgramKey, setCourseProgramKey] = useState("UG-SE");
  const [terms, setTerms] = useState([]);
  const [termId, setTermId] = useState("");
  const [targetBatch, setTargetBatch] = useState("");

  // Catalog Cascading Filters
  const [filterTermId, setFilterTermId] = useState("");
  const [filterDept, setFilterDept] = useState("ALL");
  const [filterBatch, setFilterBatch] = useState("ALL");

  const [selectedDays, setSelectedDays] = useState([]);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [room, setRoom] = useState("");
  const [gradebookCourseId, setGradebookCourseId] = useState(null);
  const [editingSectionCourse, setEditingSectionCourse] = useState(null);
  const [savingGradeId, setSavingGradeId] = useState(null);
  const [droppingEnrollmentId, setDroppingEnrollmentId] = useState(null);
  const [examScheduleCourse, setExamScheduleCourse] = useState(null);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [isExportingUtilization, setIsExportingUtilization] = useState(false);
  const [isExportingRoster, setIsExportingRoster] = useState(false);

  const toggleDay = (day) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  // Roster Inspector State + Cascading Student Filters
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [roster, setRoster] = useState([]);
  const [isLoadingRoster, setIsLoadingRoster] = useState(false);
  const [rosterDeptFilter, setRosterDeptFilter] = useState("ALL");
  const [rosterBatchFilter, setRosterBatchFilter] = useState("ALL");
  const GRADE_OPTIONS = ["", "A", "A-", "B+", "B", "C+", "C", "D", "F"];

  // Feedback Banner
  const [feedback, setFeedback] = useState(null);

  const isAdmin = user?.roles?.includes("ROLE_ADMIN");
  const isRegistrar = user?.roles?.includes("ROLE_REGISTRAR");
  const isAdvisor = user?.roles?.includes("ROLE_ADVISOR");
  const isStaff = isAdmin || isRegistrar || isAdvisor;
  const canAssignGrades = isAdmin || isRegistrar;

  const roleLabel = isAdmin
    ? "Registrar Admin"
    : isRegistrar
    ? "Academic Registrar"
    : "Academic Advisor";

  const getProgramKeyFromBatchOrMeta = (level, dept, batch) => {
    if (level && dept) {
      return `${level.toUpperCase()}-${dept.toUpperCase()}`;
    }
    if (batch) {
      const parts = batch.trim().toUpperCase().split("-");
      if (parts.length >= 2 && (parts[0] === "UG" || parts[0] === "PG")) {
        return `${parts[0]}-${parts[1]}`;
      }
    }
    return "";
  };

  const loadCourses = async (selectedFilter = filterTermId) => {
    setIsLoadingCourses(true);
    try {
      const [catalog, termList, usersList] = await Promise.all([
        getAllCourses(selectedFilter || null),
        getAllTerms().catch(() => []),
        isStaff ? getAdminUsers().catch(() => []) : Promise.resolve([]),
      ]);
      setCourses(catalog);
      const safeTerms = Array.isArray(termList) ? termList : [];
      setTerms(safeTerms);
      if (!termId && safeTerms.length > 0) {
        const active = safeTerms.find((t) => t.active);
        if (active) setTermId(String(active.id));
      }

      const safeUsers = Array.isArray(usersList) ? usersList : [];
      setAllUsers(safeUsers);
      setInstructors(
        safeUsers.filter((u) => u.active && u.roles?.includes("ROLE_INSTRUCTOR"))
      );
      setAnalyticsRefreshKey((k) => k + 1);
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Failed to load course catalog." });
    } finally {
      setIsLoadingCourses(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadCourses();
    }
  }, [user]);

  const handleTermFilterChange = (nextTermId) => {
    setFilterTermId(nextTermId);
    loadCourses(nextTermId);
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!courseCode.trim() || !title.trim() || !credits) {
      setFeedback({ type: "error", text: "Please fill in course code, title, and credits." });
      return;
    }

    if ((startTime && !endTime) || (!startTime && endTime)) {
      setFeedback({
        type: "error",
        text: "Please provide both a Start Time and an End Time, or leave both blank.",
      });
      return;
    }

    if (startTime && endTime && startTime >= endTime) {
      setFeedback({
        type: "error",
        text: `End Time (${endTime}) must be after Start Time (${startTime}). Check AM/PM settings.`,
      });
      return;
    }

    const selectedProgram = PROGRAM_OPTIONS.find((p) => p.key === courseProgramKey);

    setIsSubmitting(true);
    try {
      const normalizedCode = courseCode.trim().toUpperCase();
      await createCourse({
        courseCode: normalizedCode,
        title: title.trim(),
        credits: Number(credits),
        maxCapacity: Number(maxCapacity) || 30,
        prerequisiteCourseId: prerequisiteCourseId ? Number(prerequisiteCourseId) : null,
        termId: termId ? Number(termId) : null,
        instructorId: instructorId ? Number(instructorId) : null,
        degreeLevel: selectedProgram ? selectedProgram.level : null,
        departmentCode: selectedProgram ? selectedProgram.dept : null,
        targetBatch: targetBatch.trim().toUpperCase() || null,
        meetingDays: selectedDays.length > 0 ? selectedDays.join(",") : null,
        startTime: startTime || null,
        endTime: endTime || null,
        room: room.trim() || null,
      });

      setFeedback({
        type: "success",
        text: `Course ${normalizedCode} created and published to the catalog.`,
      });

      setCourseCode("");
      setTitle("");
      setCredits("3");
      setMaxCapacity("30");
      setPrerequisiteCourseId("");
      setInstructorId("");
      setTargetBatch("");
      setSelectedDays([]);
      setStartTime("");
      setEndTime("");
      setRoom("");

      await loadCourses();
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Failed to create course." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAssignInstructor = async (course, newInstructorId) => {
    setAssigningInstructorCourseId(course.id);
    setFeedback(null);
    try {
      const updated = await assignCourseInstructor(
        course.id,
        newInstructorId ? Number(newInstructorId) : null
      );
      setCourses((prev) => prev.map((c) => (c.id === course.id ? updated : c)));
      setAnalyticsRefreshKey((k) => k + 1);
      setFeedback({
        type: "success",
        text:
          updated.instructorName || updated.instructorEmail
            ? `Assigned ${updated.instructorName || updated.instructorEmail} to ${course.courseCode}.`
            : `Unassigned instructor from ${course.courseCode}.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Failed to assign instructor.",
      });
    } finally {
      setAssigningInstructorCourseId(null);
    }
  };

  const handleInspectRoster = async (course) => {
    setSelectedCourse(course);
    setRoster([]);
    setRosterDeptFilter("ALL");
    setRosterBatchFilter("ALL");
    setIsLoadingRoster(true);
    setFeedback(null);

    try {
      const students = await getCourseRoster(course.id);
      setRoster(Array.isArray(students) ? students : []);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || `Could not load roster for ${course.courseCode}.`,
      });
    } finally {
      setIsLoadingRoster(false);
    }
  };

  const handleGradeChange = async (enrollmentId, newGrade) => {
    setSavingGradeId(enrollmentId);
    setFeedback(null);

    try {
      await assignGrade(enrollmentId, newGrade);
      setRoster((prev) =>
        prev.map((entry) =>
          entry.enrollmentId === enrollmentId
            ? { ...entry, grade: newGrade || null }
            : entry
        )
      );
      setAnalyticsRefreshKey((k) => k + 1);
      setFeedback({
        type: "success",
        text: newGrade
          ? `Official grade "${newGrade}" recorded.`
          : "Grade cleared back to In Progress.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Failed to update grade.",
      });
    } finally {
      setSavingGradeId(null);
    }
  };

  const handleAdminDrop = async (entry) => {
    const studentLabel = entry.studentName || entry.studentEmail || "this student";
    const reason = window.prompt(
      `Administrative / Late Drop for ${studentLabel} (${selectedCourse.courseCode}).\nOptional reason (leave blank for standard administrative drop):`,
      ""
    );
    if (reason === null) return;

    setDroppingEnrollmentId(entry.enrollmentId);
    setFeedback(null);

    try {
      const res = await adminDropEnrollment(entry.enrollmentId, reason);
      setFeedback({
        type: "success",
        text:
          res?.message ||
          `Dropped ${studentLabel} from ${selectedCourse.courseCode}.`,
      });
      await Promise.all([handleInspectRoster(selectedCourse), loadCourses()]);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Failed to process administrative drop.",
      });
    } finally {
      setDroppingEnrollmentId(null);
    }
  };

  const handleExportUtilizationCsv = async () => {
    setIsExportingUtilization(true);
    setFeedback(null);
    try {
      await exportCourseUtilizationCsv(filterTermId || null);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Failed to export course utilization CSV.",
      });
    } finally {
      setIsExportingUtilization(false);
    }
  };

  const handleExportRosterCsv = async () => {
    if (!selectedCourse) return;
    setIsExportingRoster(true);
    setFeedback(null);
    try {
      await exportCourseRosterCsv(selectedCourse.id);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || `Failed to export roster CSV for ${selectedCourse.courseCode}.`,
      });
    } finally {
      setIsExportingRoster(false);
    }
  };

  // --- GUARD: Staff Only ---
  if (!user || !isStaff) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 p-8 shadow-sm text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto text-xl">
            <i className="fa-solid fa-user-shield"></i>
          </div>
          <h2 className="text-xl font-bold text-slate-900">Staff Clearance Required</h2>
          <p className="text-sm text-slate-600">
            This portal is restricted to Registrar Staff and Administrators.
          </p>
          <button
            onClick={() => navigate("auth-preview")}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition"
          >
            Sign In as Staff
          </button>
        </div>
      </main>
    );
  }

  const displayName = user.fullName || user.email;
  const nameParts = displayName.trim().split(/\s+/);
  const initials =
    nameParts.length >= 2
      ? (nameParts[0][0] + nameParts[nameParts.length - 1][0]).toUpperCase()
      : displayName.slice(0, 2).toUpperCase();

  // Publish Form: Department-scoped batches & instructors
  const currentYear = new Date().getFullYear();
  const knownStudentBatches = Array.from(
    new Set([
      ...allUsers.map((u) => u.batch).filter(Boolean),
      ...courses.map((c) => c.targetBatch).filter(Boolean),
    ])
  ).sort();

  const publishBatchSuggestions = courseProgramKey
    ? Array.from(
        new Set([
          `${courseProgramKey}-${currentYear}-A`,
          `${courseProgramKey}-${currentYear}-B`,
          ...(courseProgramKey.startsWith("PG-")
            ? [`${courseProgramKey}-ELECTIVE`, "PG-ALL"]
            : []),
          ...knownStudentBatches.filter((b) => b.startsWith(`${courseProgramKey}-`)),
        ])
      )
    : knownStudentBatches;

  const publishScopedInstructors = courseProgramKey
    ? instructors.filter((inst) => {
        const instKey = getProgramKeyFromBatchOrMeta(
          inst.degreeLevel,
          inst.departmentCode,
          inst.batch
        );
        return !instKey || instKey === courseProgramKey;
      })
    : instructors;

  // Catalog Cascading Filters (Department -> Batches in that Department)
  const deptFilteredCourses = courses.filter((c) => {
    const progKey = getProgramKeyFromBatchOrMeta(
      c.degreeLevel,
      c.departmentCode,
      c.targetBatch
    );
    if (filterDept === "ALL") return true;
    return progKey === filterDept;
  });

  const catalogCascadingBatches = Array.from(
    new Set(deptFilteredCourses.map((c) => c.targetBatch).filter(Boolean))
  ).sort();

  const visibleCatalogCourses = deptFilteredCourses.filter((c) => {
    if (filterBatch === "ALL") return true;
    if (filterBatch === "UNBATCHED") return !c.targetBatch;
    return c.targetBatch === filterBatch;
  });

  // Roster Enrichment + Cascading Student Filters (Department -> Batches)
  const userByEmail = new Map(
    allUsers.map((u) => [String(u.email || "").toLowerCase(), u])
  );

  const enrichedRoster = roster.map((entry) => {
    const emailKey = String(entry.studentEmail || entry.email || "").toLowerCase();
    const matchedUser = userByEmail.get(emailKey);
    const batch = matchedUser?.batch || "";
    const progKey = getProgramKeyFromBatchOrMeta(
      matchedUser?.degreeLevel,
      matchedUser?.departmentCode,
      batch
    );
    return {
      ...entry,
      resolvedName: matchedUser?.fullName || entry.studentName || entry.fullName || "—",
      resolvedBatch: batch,
      resolvedProgKey: progKey,
    };
  });

  const rosterDeptScoped = enrichedRoster.filter((r) => {
    if (rosterDeptFilter === "ALL") return true;
    return r.resolvedProgKey === rosterDeptFilter;
  });

  const rosterCascadingBatches = Array.from(
    new Set(rosterDeptScoped.map((r) => r.resolvedBatch).filter(Boolean))
  ).sort();

  const visibleRoster = rosterDeptScoped.filter((r) => {
    if (rosterBatchFilter === "ALL") return true;
    if (rosterBatchFilter === "INDIVIDUAL") return !r.resolvedBatch;
    return r.resolvedBatch === rosterBatchFilter;
  });

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <section className="space-y-6">
        {/* Staff Summary Header */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-600 text-white flex items-center justify-center font-bold text-xl">
              {initials}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">{displayName}</h2>
                <span className="px-2 py-0.5 text-xs font-semibold rounded bg-amber-100 text-amber-800">
                  {roleLabel}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {user.email} • Course Management &amp; Live Roster Control
              </p>
            </div>
          </div>

          <div className="flex gap-4 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
            <div className="bg-slate-50 px-4 py-2 rounded-xl border border-slate-200">
              <div className="text-xs text-slate-500">Published Courses</div>
              <div className="text-lg font-extrabold text-indigo-700">{courses.length}</div>
            </div>
            <div className="bg-slate-50 px-4 py-2 rounded-xl border border-slate-200">
              <div className="text-xs text-slate-500">Active Roster View</div>
              <div className="text-lg font-extrabold text-amber-700">
                {selectedCourse ? selectedCourse.courseCode : "None"}
              </div>
            </div>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-medium flex items-center justify-between ${
              feedback.type === "error"
                ? "bg-rose-50 border-rose-200 text-rose-800"
                : "bg-emerald-50 border-emerald-200 text-emerald-800"
            }`}
          >
            <span>
              <i
                className={`fa-solid ${
                  feedback.type === "error" ? "fa-circle-exclamation" : "fa-circle-check"
                } mr-2`}
              ></i>
              {feedback.text}
            </span>
            <button
              onClick={() => setFeedback(null)}
              className="text-slate-500 hover:text-slate-800 font-bold ml-4"
            >
              ✕
            </button>
          </div>
        )}

        {/* Live Registrar Operations & Academic Analytics */}
        <RegistrarAnalyticsPanel
          selectedTermId={filterTermId}
          terms={terms}
          onSelectTerm={handleTermFilterChange}
          refreshTrigger={analyticsRefreshKey}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Create New Course Form (4 Columns) */}
          {isAdmin && (
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Publish New Course</h3>
                <p className="text-xs text-slate-500">
                  Publish a course to a department cohort batch or open it for department Add / Drop
                </p>
              </div>

              <form onSubmit={handleCreateCourse} className="space-y-4">
                <div>
                  <label htmlFor="courseProgramKey" className="block text-xs font-semibold text-slate-700 mb-1">
                    Department &amp; Track <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="courseProgramKey"
                    value={courseProgramKey}
                    onChange={(e) => {
                      setCourseProgramKey(e.target.value);
                      setTargetBatch("");
                      setInstructorId("");
                    }}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {PROGRAM_OPTIONS.map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.label}
                      </option>
                    ))}
                    <option value="">General / Cross-Department</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="targetBatch" className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Cohort Batch
                  </label>
                  <select
                    id="targetBatch"
                    value={targetBatch}
                    onChange={(e) => setTargetBatch(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Department Add / Drop (All Dept Students)</option>
                    {publishBatchSuggestions.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="courseCode" className="block text-xs font-semibold text-slate-700 mb-1">
                    Course Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="courseCode"
                    type="text"
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    placeholder="e.g. SE301"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label htmlFor="courseTitle" className="block text-xs font-semibold text-slate-700 mb-1">
                    Course Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="courseTitle"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Software Architecture"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="credits" className="block text-xs font-semibold text-slate-700 mb-1">
                      Credit Hours <span className="text-rose-500">*</span>
                    </label>
                    <select
                      id="credits"
                      value={credits}
                      onChange={(e) => setCredits(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {[1, 2, 3, 4, 5].map((cr) => (
                        <option key={cr} value={cr}>
                          {cr} Cr.
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="maxCapacity" className="block text-xs font-semibold text-slate-700 mb-1">
                      Seat Capacity <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="maxCapacity"
                      type="number"
                      min="1"
                      max="500"
                      value={maxCapacity}
                      onChange={(e) => setMaxCapacity(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="instructorId" className="block text-xs font-semibold text-slate-700 mb-1">
                    Assigned Instructor{" "}
                    <span className="text-slate-400 font-normal">
                      ({courseProgramKey || "All Depts"})
                    </span>
                  </label>
                  <select
                    id="instructorId"
                    value={instructorId}
                    onChange={(e) => setInstructorId(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Unassigned (TBA)</option>
                    {publishScopedInstructors.map((inst) => (
                      <option key={inst.id} value={inst.id}>
                        {inst.fullName || inst.email}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="prerequisiteCourseId" className="block text-xs font-semibold text-slate-700 mb-1">
                    Prerequisite Course <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <select
                    id="prerequisiteCourseId"
                    value={prerequisiteCourseId}
                    onChange={(e) => setPrerequisiteCourseId(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">None (Open to all students)</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.courseCode} — {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="termId" className="block text-xs font-semibold text-slate-700 mb-1">
                    Academic Term
                  </label>
                  <select
                    id="termId"
                    value={termId}
                    onChange={(e) => setTermId(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Active Semester (Default)</option>
                    {terms.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-3">
                  <div className="text-xs font-semibold text-slate-700">
                    Class Schedule <span className="text-slate-400 font-normal">(Optional)</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Meeting Days
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {["MON", "TUE", "WED", "THU", "FRI"].map((day) => {
                        const active = selectedDays.includes(day);
                        return (
                          <button
                            type="button"
                            key={day}
                            onClick={() => toggleDay(day)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                              active
                                ? "bg-indigo-600 text-white border-indigo-600"
                                : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
                            }`}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="startTime" className="block text-[11px] font-medium text-slate-500 mb-1">
                        Start Time
                      </label>
                      <input
                        id="startTime"
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label htmlFor="endTime" className="block text-[11px] font-medium text-slate-500 mb-1">
                        End Time
                      </label>
                      <input
                        id="endTime"
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="room" className="block text-[11px] font-medium text-slate-500 mb-1">
                      Room / Location
                    </label>
                    <input
                      id="room"
                      type="text"
                      placeholder="e.g. Science Bldg 204"
                      value={room}
                      onChange={(e) => setRoom(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold text-sm transition shadow-sm"
                >
                  <i className="fa-solid fa-plus mr-1.5"></i>
                  {isSubmitting ? "Publishing..." : "Create Course"}
                </button>
              </form>
            </div>
          )}

          {/* RIGHT COLUMN: Course Catalog & Roster Inspector */}
          <div className={`${isAdmin ? "lg:col-span-8" : "lg:col-span-12"} space-y-6`}>
            {/* Course Catalog Table */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Active Course Catalog ({visibleCatalogCourses.length})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Filter courses by term, department, and cohort batch
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => loadCourses()}
                      disabled={isLoadingCourses}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-indigo-600 hover:bg-indigo-50 transition"
                    >
                      <i className="fa-solid fa-rotate mr-1"></i>Refresh
                    </button>

                    {canAssignGrades && (
                      <>
                        <button
                          type="button"
                          onClick={() => setIsBulkImportOpen(true)}
                          className="px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-xs font-semibold text-indigo-700 transition"
                        >
                          <i className="fa-solid fa-file-import mr-1"></i>
                          Bulk CSV Import
                        </button>
                        <button
                          type="button"
                          onClick={handleExportUtilizationCsv}
                          disabled={isLoadingCourses || isExportingUtilization || courses.length === 0}
                          className="px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 disabled:opacity-50 transition"
                        >
                          <i className="fa-solid fa-file-csv mr-1"></i>
                          {isExportingUtilization ? "Exporting..." : "Utilization CSV"}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Cascading Term -> Department -> Batch Filter Bar */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                  <select
                    value={filterTermId}
                    onChange={(e) => handleTermFilterChange(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 bg-white"
                  >
                    <option value="">All Terms</option>
                    {terms.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filterDept}
                    onChange={(e) => {
                      setFilterDept(e.target.value);
                      setFilterBatch("ALL");
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
                  >
                    <option value="ALL">All Departments</option>
                    {PROGRAM_OPTIONS.map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filterBatch}
                    onChange={(e) => setFilterBatch(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-violet-200 bg-violet-50/60 text-xs font-semibold text-violet-900"
                  >
                    <option value="ALL">
                      {filterDept === "ALL" ? "All Batches" : `All ${filterDept} Batches`}
                    </option>
                    <option value="UNBATCHED">Dept Add/Drop (Unbatched)</option>
                    {catalogCascadingBatches.map((b) => (
                      <option key={b} value={b}>
                        Batch {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {isLoadingCourses ? (
                <div className="py-8 text-center text-xs text-slate-500">Loading catalog...</div>
              ) : visibleCatalogCourses.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  No courses match the selected term, department, and batch filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <th className="py-2.5 px-2">Code</th>
                        <th className="py-2.5 px-2">Course Title</th>
                        <th className="py-2.5 px-2">Instructor</th>
                        <th className="py-2.5 px-2 text-center">Cr.</th>
                        <th className="py-2.5 px-2 text-center">Seats</th>
                        <th className="py-2.5 px-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {visibleCatalogCourses.map((course) => {
                        const isSelected = selectedCourse?.id === course.id;
                        const enrolledCount = course.enrolledCount ?? 0;
                        const capacity = course.maxCapacity ?? 30;
                        const isAssigning = assigningInstructorCourseId === course.id;
                        const courseProgKey = getProgramKeyFromBatchOrMeta(
                          course.degreeLevel,
                          course.departmentCode,
                          course.targetBatch
                        );
                        const rowInstructors = courseProgKey
                          ? instructors.filter((inst) => {
                              const instKey = getProgramKeyFromBatchOrMeta(
                                inst.degreeLevel,
                                inst.departmentCode,
                                inst.batch
                              );
                              return !instKey || instKey === courseProgKey || inst.id === course.instructorId;
                            })
                          : instructors;

                        return (
                          <tr
                            key={course.id}
                            className={isSelected ? "bg-indigo-50/60" : "hover:bg-slate-50"}
                          >
                            <td className="py-3 px-2 font-mono font-semibold text-indigo-700">
                              {course.courseCode}
                            </td>
                            <td className="py-3 px-2 font-medium text-slate-900">
                              <div>{course.title}</div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                {course.termCode && (
                                  <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-mono">
                                    {course.termCode}
                                  </span>
                                )}
                                {courseProgKey && (
                                  <span className="inline-block px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold">
                                    {courseProgKey}
                                  </span>
                                )}
                                {course.targetBatch ? (
                                  <span className="inline-block px-2 py-0.5 rounded bg-violet-50 text-violet-800 border border-violet-200 text-[11px] font-mono font-semibold">
                                    Batch: {course.targetBatch}
                                  </span>
                                ) : (
                                  courseProgKey && (
                                    <span className="inline-block px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-semibold">
                                      Dept Add/Drop
                                    </span>
                                  )
                                )}
                                {course.meetingDays && course.startTime && course.endTime && (
                                  <span className="inline-block px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[11px] font-medium">
                                    {course.meetingDays} • {course.startTime.slice(0, 5)}–{course.endTime.slice(0, 5)}
                                    {course.room ? ` • ${course.room}` : ""}
                                  </span>
                                )}
                                {course.prerequisiteCourseCode && (
                                  <span className="inline-block px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                                    Prereq: {course.prerequisiteCourseCode}
                                  </span>
                                )}
                                {course.examDate && course.examStartTime && course.examEndTime && (
                                  <span className="inline-block px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-semibold">
                                    <i className="fa-solid fa-calendar-check mr-1"></i>
                                    Exam: {course.examDate} ({course.examStartTime.slice(0, 5)}–{course.examEndTime.slice(0, 5)})
                                    {course.examRoom ? ` • ${course.examRoom}` : ""}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-2 text-xs">
                              {canAssignGrades ? (
                                <select
                                  value={course.instructorId || ""}
                                  disabled={isAssigning}
                                  onChange={(e) => handleAssignInstructor(course, e.target.value)}
                                  className="max-w-[165px] px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-50"
                                >
                                  <option value="">Unassigned (TBA)</option>
                                  {rowInstructors.map((inst) => (
                                    <option key={inst.id} value={inst.id}>
                                      {inst.fullName || inst.email}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span className="text-slate-600">
                                  {course.instructorName || course.instructorEmail || "TBA"}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-2 text-center text-slate-600">
                              {course.credits}
                            </td>
                            <td className="py-3 px-2 text-center text-xs font-semibold">
                              <div className="flex flex-col items-center gap-1">
                                <span
                                  className={`px-2 py-0.5 rounded-full ${
                                    enrolledCount >= capacity
                                      ? "bg-rose-100 text-rose-700"
                                      : "bg-slate-100 text-slate-700"
                                  }`}
                                >
                                  {enrolledCount} / {capacity}
                                </span>
                                {(course.waitlistCount ?? 0) > 0 && (
                                  <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-semibold">
                                    {course.waitlistCount} waitlisted
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-2 text-right">
                              <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                {canAssignGrades && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => setEditingSectionCourse(course)}
                                      className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition"
                                      title="Edit seat capacity, room, or schedule"
                                    >
                                      <i className="fa-solid fa-sliders mr-1"></i>
                                      Section
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setGradebookCourseId(course.id)}
                                      className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition"
                                    >
                                      <i className="fa-solid fa-calculator mr-1"></i>
                                      Gradebook
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setExamScheduleCourse(course)}
                                      className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-semibold transition"
                                      title="Assign or edit final exam date, time, and hall"
                                    >
                                      <i className="fa-solid fa-calendar-check mr-1"></i>
                                      Exam
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleInspectRoster(course)}
                                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                                    isSelected
                                      ? "bg-indigo-600 text-white"
                                      : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                                  }`}
                                >
                                  View Roster
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Live Class Roster Panel with Cascading Department -> Batch Student Filter */}
            {selectedCourse && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                      Live Student Roster
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {selectedCourse.courseCode} — {selectedCourse.title}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                      {visibleRoster.filter((r) => r.status === "ENROLLED").length} Active / {visibleRoster.length} Shown
                    </span>
                    {canAssignGrades && (
                      <>
                        <button
                          type="button"
                          onClick={() => setGradebookCourseId(selectedCourse.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition shadow-2xs"
                        >
                          <i className="fa-solid fa-calculator mr-1.5"></i>
                          Weighted Gradebook
                        </button>
                        <BatchGradeToolbar
                          course={selectedCourse}
                          onGradesUpdated={() => {
                            handleInspectRoster(selectedCourse);
                            setAnalyticsRefreshKey((k) => k + 1);
                          }}
                        />
                        <button
                          type="button"
                          onClick={handleExportRosterCsv}
                          disabled={isLoadingRoster || isExportingRoster || roster.length === 0}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold disabled:opacity-50 transition"
                        >
                          <i className="fa-solid fa-file-csv mr-1.5 text-emerald-700"></i>
                          {isExportingRoster ? "Exporting..." : "Export Roster CSV"}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Cascading Student Department -> Batch Filter inside Roster */}
                {!isLoadingRoster && roster.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={rosterDeptFilter}
                      onChange={(e) => {
                        setRosterDeptFilter(e.target.value);
                        setRosterBatchFilter("ALL");
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
                    >
                      <option value="ALL">All Student Departments</option>
                      {PROGRAM_OPTIONS.map((p) => (
                        <option key={p.key} value={p.key}>
                          {p.label}
                        </option>
                      ))}
                    </select>

                    <select
                      value={rosterBatchFilter}
                      onChange={(e) => setRosterBatchFilter(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-violet-200 bg-violet-50/60 text-xs font-semibold text-violet-900"
                    >
                      <option value="ALL">
                        {rosterDeptFilter === "ALL"
                          ? "All Student Batches"
                          : `All ${rosterDeptFilter} Batches`}
                      </option>
                      <option value="INDIVIDUAL">Individual / No Batch</option>
                      {rosterCascadingBatches.map((b) => (
                        <option key={b} value={b}>
                          Batch {b}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {isLoadingRoster ? (
                  <div className="py-6 text-center text-xs text-slate-500">
                    Fetching enrolled students...
                  </div>
                ) : visibleRoster.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500">
                    No students match the selected department and batch filter.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                          <th className="py-2 px-2">Student</th>
                          <th className="py-2 px-2">Department &amp; Batch</th>
                          <th className="py-2 px-2">Status</th>
                          <th className="py-2 px-2 text-right">Grade / Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                        {visibleRoster.map((entry, idx) => {
                          const isEnrolled = entry.status === "ENROLLED";
                          const isSaving = savingGradeId === entry.enrollmentId;
                          const canAdminDrop = [
                            "ENROLLED",
                            "PENDING_APPROVAL",
                            "WAITLISTED",
                          ].includes(entry.status);

                          return (
                            <tr key={entry.enrollmentId || idx} className="hover:bg-slate-50">
                              <td className="py-2.5 px-2">
                                <div className="font-medium text-slate-900">
                                  {entry.resolvedName}
                                </div>
                                <div className="text-xs text-slate-500">
                                  {entry.studentEmail || entry.email}
                                </div>
                              </td>
                              <td className="py-2.5 px-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {entry.resolvedProgKey && (
                                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold">
                                      {entry.resolvedProgKey}
                                    </span>
                                  )}
                                  <span
                                    className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold border ${
                                      entry.resolvedBatch
                                        ? "bg-violet-50 text-violet-800 border-violet-200"
                                        : "bg-slate-100 text-slate-500 border-slate-200 font-sans font-normal"
                                    }`}
                                  >
                                    {entry.resolvedBatch || "Individual"}
                                  </span>
                                </div>
                              </td>
                              <td className="py-2.5 px-2">
                                <span
                                  className={`px-2 py-0.5 rounded text-xs font-semibold ${
                                    isEnrolled
                                      ? "bg-emerald-100 text-emerald-800"
                                      : entry.status === "WAITLISTED"
                                      ? "bg-purple-100 text-purple-800"
                                      : "bg-slate-100 text-slate-500"
                                  }`}
                                >
                                  {entry.status}
                                </span>
                              </td>
                              <td className="py-2.5 px-2 text-right">
                                <div className="inline-flex items-center justify-end gap-2">
                                  {isEnrolled ? (
                                    canAssignGrades ? (
                                      <select
                                        value={entry.grade || ""}
                                        disabled={isSaving}
                                        onChange={(e) =>
                                          handleGradeChange(entry.enrollmentId, e.target.value)
                                        }
                                        className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                                      >
                                        {GRADE_OPTIONS.map((g) => (
                                          <option key={g || "IP"} value={g}>
                                            {g ? g : "In Progress"}
                                          </option>
                                        ))}
                                      </select>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-semibold">
                                        {entry.grade || "In Progress"}
                                      </span>
                                    )
                                  ) : (
                                    <span className="text-xs text-slate-400 italic">
                                      {entry.status.replace("_", " ")}
                                    </span>
                                  )}

                                  {canAdminDrop && (
                                    <button
                                      type="button"
                                      disabled={droppingEnrollmentId === entry.enrollmentId}
                                      onClick={() => handleAdminDrop(entry)}
                                      className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold disabled:opacity-50 transition"
                                      title="Process administrative or late drop (auto-promotes next waitlisted student)"
                                    >
                                      {droppingEnrollmentId === entry.enrollmentId
                                        ? "Dropping..."
                                        : "Admin Drop"}
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {canAssignGrades && <TermManagementPanel />}
        {canAssignGrades && (
          <AcademicStandingPanel
            terms={terms}
            onEvaluated={() => {
              setHoldsRefreshKey((k) => k + 1);
              setAnalyticsRefreshKey((k) => k + 1);
            }}
          />
        )}

        <ExamConflictMatrixPanel
          selectedTermId={filterTermId}
          courses={courses}
          refreshTrigger={analyticsRefreshKey}
          canEdit={canAssignGrades}
          onEditExam={(course) => setExamScheduleCourse(course)}
        />

        <AdvisorApprovalQueue onDecision={loadCourses} />
        <HoldClearanceReviewPanel
          onResolved={() => {
            setHoldsRefreshKey((k) => k + 1);
            setAnalyticsRefreshKey((k) => k + 1);
          }}
        />
        <OverridePetitionReviewPanel
          onResolved={() => {
            setAnalyticsRefreshKey((k) => k + 1);
          }}
        />
        <GraduationReviewPanel
          canConfer={canAssignGrades}
          onUpdated={() => {
            setAnalyticsRefreshKey((k) => k + 1);
          }}
        />

        <StudentHoldsManagerPanel key={holdsRefreshKey} />
        {canAssignGrades && (
          <BursarTuitionLedgerPanel
            refreshTrigger={analyticsRefreshKey}
            onLedgerChanged={() => {
              setHoldsRefreshKey((k) => k + 1);
              setAnalyticsRefreshKey((k) => k + 1);
            }}
          />
        )}
        {isAdmin && <AdminGovernancePanel />}
        {canAssignGrades && <CurriculumManagerPanel courses={courses} />}
        {canAssignGrades && <AuditLogInspectorPanel refreshTrigger={analyticsRefreshKey} />}
      </section>

      <CourseGradebookModal
        isOpen={Boolean(gradebookCourseId)}
        courseId={gradebookCourseId}
        onClose={() => setGradebookCourseId(null)}
        onPublished={() => {
          if (selectedCourse && selectedCourse.id === gradebookCourseId) {
            handleInspectRoster(selectedCourse);
          }
          setAnalyticsRefreshKey((k) => k + 1);
        }}
      />

      <SectionCapacityModal
        isOpen={Boolean(editingSectionCourse)}
        course={editingSectionCourse}
        onClose={() => setEditingSectionCourse(null)}
        onUpdated={(res) => {
          if (res?.course) {
            setCourses((prev) =>
              prev.map((c) => (c.id === res.course.id ? res.course : c))
            );
            if (selectedCourse && selectedCourse.id === res.course.id) {
              setSelectedCourse(res.course);
              handleInspectRoster(res.course);
            }
          }
          setAnalyticsRefreshKey((k) => k + 1);
          setFeedback({
            type: "success",
            text:
              res?.promotedCount > 0 && Array.isArray(res.promotedStudentEmails)
                ? `${res.message} (${res.promotedStudentEmails.join(", ")})`
                : res?.message || "Section updated.",
          });
        }}
      />

      <ExamScheduleModal
        isOpen={Boolean(examScheduleCourse)}
        course={examScheduleCourse}
        onClose={() => setExamScheduleCourse(null)}
        onUpdated={(updatedCourse, wasCleared) => {
          if (updatedCourse) {
            setCourses((prev) =>
              prev.map((c) => (c.id === updatedCourse.id ? updatedCourse : c))
            );
          }
          setAnalyticsRefreshKey((k) => k + 1);
          setFeedback({
            type: "success",
            text: wasCleared
              ? `Cleared final exam schedule for ${updatedCourse.courseCode}.`
              : `Scheduled final exam for ${updatedCourse.courseCode} on ${updatedCourse.examDate}.`,
          });
        }}
      />

      <BulkCsvImportModal
        isOpen={isBulkImportOpen}
        onClose={() => setIsBulkImportOpen(false)}
        onImported={(summary) => {
          loadCourses();
          setFeedback({
            type: "success",
            text:
              summary.importType === "COURSES"
                ? `Bulk imported ${summary.validOrImportedCount} course(s) into the catalog.`
                : `Bulk onboarded ${summary.validOrImportedCount} student account(s).`,
          });
        }}
      />
    </main>
  );
}

// Reads VITE_API_URL from .env (or Docker build args) without duplicating /api
const RAW_API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8081").replace(/\/+$/, "");
const BASE_URL = RAW_API_URL.endsWith("/api") ? RAW_API_URL : `${RAW_API_URL}/api`;

// Reusable helper that handles headers, JWT injection, and errors for every call
async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem("token");

  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  // Automatically attach the JWT ID card if the user is logged in
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  // Safely read either JSON or plain text depending on what Spring Boot sent back
  const contentType = response.headers.get("content-type");
  const data =
    contentType && contentType.includes("application/json")
      ? await response.json()
      : await response.text();

  // Extract the exact message from GlobalExceptionHandler's JSON ApiError (or plain text)
  if (!response.ok) {
    const errorMessage =
      (data && typeof data === "object" && data.message) ||
      (typeof data === "string" && data) ||
      `Request failed (${response.status})`;
    throw new Error(errorMessage);
  }

  return data;
}

// --- Auth Endpoints ---
export function registerUser({
  firstName,
  middleName,
  lastName,
  email,
  password,
  degreeLevel,
  departmentCode,
}) {
  return apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify({
      firstName,
      middleName,
      lastName,
      email,
      password,
      degreeLevel,
      departmentCode,
    }),
  });
}

export function loginUser(email, password) {
  return apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function requestPasswordReset(email) {
  return apiRequest("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function resetPassword(email, code, newPassword) {
  return apiRequest("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ email, code, newPassword }),
  });
}

// --- Course Endpoints ---
export function getAllCourses(termId = null) {
  const query = termId ? `?termId=${termId}` : "";
  return apiRequest(`/courses${query}`, { method: "GET" });
}

export function createCourse(courseData) {
  return apiRequest("/courses", {
    method: "POST",
    body: JSON.stringify(courseData),
  });
}

export function getMyTeachingCourses() {
  return apiRequest("/courses/my-teaching", { method: "GET" });
}

export function assignCourseInstructor(courseId, instructorId) {
  return apiRequest(`/courses/${courseId}/instructor`, {
    method: "PUT",
    body: JSON.stringify({ instructorId }),
  });
}

// --- Enrollment Endpoints ---
export function enrollInCourse(courseId) {
  return apiRequest("/enrollments", {
    method: "POST",
    body: JSON.stringify({ courseId }),
  });
}

export function getMyEnrollments() {
  return apiRequest("/enrollments/my-courses", { method: "GET" });
}

export function dropCourse(enrollmentId) {
  return apiRequest(`/enrollments/${enrollmentId}`, { method: "DELETE" });
}

export function getCourseRoster(courseId) {
  return apiRequest(`/enrollments/course/${courseId}`, { method: "GET" });
}

// --- Session & JWT Helpers ---
export function decodeToken(token) {
  try {
    // A JWT has 3 parts separated by dots: header.payload.signature
    const payloadBase64 = token.split(".")[1];
    const payloadJson = atob(payloadBase64.replace(/-/g, "+").replace(/_/g, "/"));
    const payload = JSON.parse(payloadJson);

    // Check if the token is expired (JWT exp is in seconds, Date.now() is in milliseconds)
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      localStorage.removeItem("token");
      return null;
    }

    return {
      email: payload.sub,
      fullName: payload.fullName || "",
      roles: payload.roles || [],
    };
  } catch {
    return null;
  }
}

export function saveSession(loginResponse) {
  // Handles both a plain JWT string or a JSON object like { token: "..." }
  const token = typeof loginResponse === "string" ? loginResponse : loginResponse.token;
  if (!token) return null;

  localStorage.setItem("token", token);
  return decodeToken(token);
}

export function getStoredUser() {
  const token = localStorage.getItem("token");
  if (!token) return null;
  return decodeToken(token);
}

export function logoutUser() {
  localStorage.removeItem("token");
}

export function assignGrade(enrollmentId, grade) {
  return apiRequest(`/enrollments/${enrollmentId}/grade`, {
    method: "PUT",
    body: JSON.stringify({ grade: grade || null }),
  });
}

// --- Public Endpoints (No Login Required) ---
export function getPublicStats() {
  return apiRequest("/public/stats", { method: "GET" });
}

export function getPublicPrograms({ search = "", degreeType = "" } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.append("search", search.trim());
  if (degreeType && degreeType !== "All") params.append("degreeType", degreeType);

  const query = params.toString();
  return apiRequest(`/public/programs${query ? `?${query}` : ""}`, {
    method: "GET",
  });
}

// --- Admin Governance Endpoints (ROLE_ADMIN) ---
export function getAdminUsers() {
  return apiRequest("/admin/users", { method: "GET" });
}

export function updateUserRoles(userId, roles) {
  return apiRequest(`/admin/users/${userId}/roles`, {
    method: "PATCH",
    body: JSON.stringify({ roles }),
  });
}

export function updateUserStatus(userId, active) {
  return apiRequest(`/admin/users/${userId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ active }),
  });
}

// --- Advisor / Registrar Approval Workflow ---
export function getPendingEnrollments() {
  return apiRequest("/enrollments/pending", { method: "GET" });
}

export function reviewEnrollment(enrollmentId, approve, advisorNote = "") {
  return apiRequest(`/enrollments/${enrollmentId}/review`, {
    method: "PATCH",
    body: JSON.stringify({ approve, advisorNote }),
  });
}

// --- Official Transcript ---
export function getMyTranscript() {
  return apiRequest("/enrollments/transcript", { method: "GET" });
}

// --- Academic Terms & Registration Windows ---
export function getActiveTerm() {
  return apiRequest("/terms/active", { method: "GET" });
}

export function getAllTerms() {
  return apiRequest("/terms", { method: "GET" });
}

export function createAcademicTerm(termData) {
  return apiRequest("/terms", {
    method: "POST",
    body: JSON.stringify(termData),
  });
}

export function updateAcademicTerm(termId, updates) {
  return apiRequest(`/terms/${termId}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
}
// --- Degree Audit & Curriculum Requirements (v2.1) ---
export function getMyDegreeAudit(programCode = "") {
  const query = programCode ? `?programCode=${encodeURIComponent(programCode)}` : "";
  return apiRequest(`/degree-audit/my-audit${query}`, { method: "GET" });
}

export function getDegreeRequirements(programCode = "") {
  const query = programCode ? `?programCode=${encodeURIComponent(programCode)}` : "";
  return apiRequest(`/degree-audit/requirements${query}`, { method: "GET" });
}

export function addDegreeRequirement(requirementData) {
  return apiRequest("/degree-audit/requirements", {
    method: "POST",
    body: JSON.stringify(requirementData),
  });
}

export function deleteDegreeRequirement(requirementId) {
  return apiRequest(`/degree-audit/requirements/${requirementId}`, {
    method: "DELETE",
  });
}

// --- CSV Roster Export & Batch Grade Upload (v2.2) ---
export async function exportCourseRosterCsv(courseId, courseCode = "course") {
  const token = localStorage.getItem("token");
  const response = await fetch(`${BASE_URL}/gradebook/courses/${courseId}/export-csv`, {
    method: "GET",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Failed to export CSV (${response.status})`);
  }

  const blob = await response.blob();
  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeCode = String(courseCode).replace(/[^a-zA-Z0-9_-]/g, "_");
  link.href = downloadUrl;
  link.download = `${safeCode}_roster.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(downloadUrl);
}

export async function uploadBatchGradesCsv(courseId, file) {
  const token = localStorage.getItem("token");
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${BASE_URL}/gradebook/courses/${courseId}/batch-grades`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  const contentType = response.headers.get("content-type");
  const data =
    contentType && contentType.includes("application/json")
      ? await response.json()
      : await response.text();

  if (!response.ok) {
    const errorMessage =
      (data && typeof data === "object" && data.message) ||
      (typeof data === "string" && data) ||
      `Batch upload failed (${response.status})`;
    throw new Error(errorMessage);
  }

  return data;
}
// --- Academic & Registration Holds (v2.3) ---
export function getMyActiveHolds() {
  return apiRequest("/holds/my-holds", { method: "GET" });
}

export function getAllActiveHolds() {
  return apiRequest("/holds/active", { method: "GET" });
}

export function searchStudentsForHolds(query = "") {
  const qs = query.trim() ? `?query=${encodeURIComponent(query.trim())}` : "";
  return apiRequest(`/holds/students${qs}`, { method: "GET" });
}

export function getStudentHolds(studentId) {
  return apiRequest(`/holds/student/${studentId}`, { method: "GET" });
}

export function placeAcademicHold(holdData) {
  return apiRequest("/holds", {
    method: "POST",
    body: JSON.stringify(holdData),
  });
}

export function liftAcademicHold(holdId, resolutionNote = "") {
  return apiRequest(`/holds/${holdId}/lift`, {
    method: "PATCH",
    body: JSON.stringify({ resolutionNote }),
  });
}

// --- Staff Student Transcript & Degree Audit Lookup (v2.5) ---
export function getStudentTranscriptForStaff(studentId) {
  return apiRequest(`/holds/student/${studentId}/transcript`, { method: "GET" });
}

export function getStudentDegreeAuditForStaff(studentId, programCode = "") {
  const qs = programCode.trim()
    ? `?programCode=${encodeURIComponent(programCode.trim())}`
    : "";
  return apiRequest(`/degree-audit/student/${studentId}${qs}`, { method: "GET" });
}

// --- Official PDF Transcript Downloads (v2.6) ---
async function downloadPdfEndpoint(endpoint, fallbackFilename) {
  const rawBase = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
  const apiBase = rawBase.endsWith("/api") ? rawBase : `${rawBase}/api`;
  const token = localStorage.getItem("token");

  const response = await fetch(`${apiBase}${endpoint}`, {
    method: "GET",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    let message = "Failed to download official PDF transcript.";
    try {
      const errData = await response.json();
      if (errData?.message) message = errData.message;
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(message);
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fallbackFilename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export function downloadMyTranscriptPdf() {
  return downloadPdfEndpoint("/transcripts/my-pdf", "Official_Transcript.pdf");
}

export function downloadStudentTranscriptPdf(studentId, studentName = "") {
  const safeName = studentName
    ? studentName.trim().replace(/\s+/g, "_")
    : `Student_${studentId}`;
  return downloadPdfEndpoint(
    `/transcripts/student/${studentId}/pdf`,
    `Official_Transcript_${safeName}.pdf`
  );
}
// --- In-App Notifications (v2.7) ---
function getNormalizedApiBase() {
  const rawBase = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
  return rawBase.endsWith("/api") ? rawBase : `${rawBase}/api`;
}

async function notificationRequest(endpoint, options = {}) {
  const token = localStorage.getItem("token");
  const response = await fetch(`${getNormalizedApiBase()}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    let message = "Notification request failed.";
    try {
      const errData = await response.json();
      if (errData?.message) message = errData.message;
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(message);
  }

  return response.json();
}

export function getMyNotifications() {
  return notificationRequest("/notifications", { method: "GET" });
}

export function getUnreadNotificationCount() {
  return notificationRequest("/notifications/unread-count", { method: "GET" });
}

export function markNotificationAsRead(notificationId) {
  return notificationRequest(`/notifications/${notificationId}/read`, {
    method: "PATCH",
  });
}

export function markAllNotificationsAsRead() {
  return notificationRequest("/notifications/read-all", {
    method: "PATCH",
  });
}

// --- User Profile & Password Management (v2.8) ---
async function authJsonRequest(endpoint, options = {}) {
  const rawBase = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
  const apiBase = rawBase.endsWith("/api") ? rawBase : `${rawBase}/api`;
  const token = localStorage.getItem("token");

  const response = await fetch(`${apiBase}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const rawText = await response.text();
  let parsed = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = rawText;
    }
  }

  if (!response.ok) {
    const message =
      (parsed && typeof parsed === "object" && parsed.message) ||
      (typeof parsed === "string" && parsed.trim()) ||
      "Request failed.";
    throw new Error(message);
  }

  return parsed;
}

export function getMyProfile() {
  return authJsonRequest("/auth/me", { method: "GET" });
}

export async function updateMyProfile({ firstName, middleName, lastName }) {
  const data = await authJsonRequest("/auth/profile", {
    method: "PUT",
    body: JSON.stringify({ firstName, middleName, lastName }),
  });

  if (data?.token) {
    localStorage.setItem("token", data.token);
  }

  return {
    profile: data,
    user: getStoredUser(),
  };
}

export function changeMyPassword({ currentPassword, newPassword }) {
  return authJsonRequest("/auth/change-password", {
    method: "PUT",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export function requestPasswordResetCode(email) {
  return authJsonRequest("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function confirmPasswordReset({ email, code, newPassword }) {
  return authJsonRequest("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ email, code, newPassword }),
  });
}
// --- Registrar Analytics (v2.9) ---
export function getRegistrarAnalytics(termId = null) {
  const query = termId ? `?termId=${encodeURIComponent(termId)}` : "";
  return authJsonRequest(`/admin/analytics${query}`, { method: "GET" });
}
// --- System Audit Log Inspector (v3.0) ---
export function getAuditLogs(category = "ALL", query = "") {
  const params = new URLSearchParams();
  if (category && category !== "ALL") params.set("category", category);
  if (query && query.trim()) params.set("query", query.trim());
  const qs = params.toString() ? `?${params.toString()}` : "";
  return authJsonRequest(`/admin/audit-logs${qs}`, { method: "GET" });
  
}
// --- Instructor Section Announcements (v3.1) ---
export function sendSectionAnnouncement(courseId, payload) {
  return authJsonRequest(`/courses/${courseId}/announcements`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
// --- Public Transcript Verification (v3.2) ---
export async function verifyOfficialTranscript(code) {
  const cleaned = encodeURIComponent((code || "").trim());
  const response = await fetch(`${BASE_URL}/public/transcripts/verify/${cleaned}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });

  const contentType = response.headers.get("content-type");
  const data =
    contentType && contentType.includes("application/json")
      ? await response.json()
      : await response.text();

  if (!response.ok) {
    const errorMessage =
      (data && typeof data === "object" && data.message) ||
      (typeof data === "string" && data) ||
      `Verification failed (${response.status})`;
    throw new Error(errorMessage);
  }

  return data;
}
// --- Student Hold Clearance Requests (v3.4) ---
export function submitHoldClearanceRequest({ holdId, studentStatement, referenceNumber }) {
  return apiRequest("/holds/clearance", {
    method: "POST",
    body: JSON.stringify({ holdId, studentStatement, referenceNumber }),
  });
}

export function getMyHoldClearanceRequests() {
  return apiRequest("/holds/clearance/my");
}

export function getAllHoldClearanceRequests(status = "") {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiRequest(`/holds/clearance${query}`);
}

export function resolveHoldClearanceRequest(requestId, { approved, reviewerNote }) {
  return apiRequest(`/holds/clearance/${requestId}/resolve`, {
    method: "PATCH",
    body: JSON.stringify({ approved, reviewerNote }),
  });
}
// --- Course Override Petitions (v3.6) ---
export function submitOverridePetition({
  petitionType,
  courseId = null,
  termId = null,
  requestedMaxCredits = null,
  studentJustification,
}) {
  return apiRequest("/overrides", {
    method: "POST",
    body: JSON.stringify({
      petitionType,
      courseId,
      termId,
      requestedMaxCredits,
      studentJustification,
    }),
  });
}

export function getMyOverridePetitions() {
  return apiRequest("/overrides/my");
}

export function getAllOverridePetitions(status = "") {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiRequest(`/overrides${query}`);
}

export function resolveOverridePetition(
  petitionId,
  { approved, approvedMaxCredits = null, reviewerNote = null }
) {
  return apiRequest(`/overrides/${petitionId}/resolve`, {
    method: "PATCH",
    body: JSON.stringify({
      approved,
      approvedMaxCredits,
      reviewerNote,
    }),
  });
}
// --- Official Transcript Email Dispatch (v3.8) ---
export function dispatchMyTranscript({
  recipientName,
  recipientEmail,
  organizationName = "",
  purposeNote = "",
}) {
  return apiRequest("/transcripts/my-dispatch", {
    method: "POST",
    body: JSON.stringify({
      recipientName,
      recipientEmail,
      organizationName: organizationName || null,
      purposeNote: purposeNote || null,
    }),
  });
}

export function dispatchStudentTranscript(
  studentId,
  { recipientName, recipientEmail, organizationName = "", purposeNote = "" }
) {
  return apiRequest(`/transcripts/student/${studentId}/dispatch`, {
    method: "POST",
    body: JSON.stringify({
      recipientName,
      recipientEmail,
      organizationName: organizationName || null,
      purposeNote: purposeNote || null,
    }),
  });
}
// --- Graduation Clearance & Degree Conferral (v3.9) ---
export function submitGraduationPetition({
  programCode = null,
  diplomaName,
  targetTermId = null,
  studentNote = "",
}) {
  return apiRequest("/graduation", {
    method: "POST",
    body: JSON.stringify({
      programCode: programCode || null,
      diplomaName,
      targetTermId: targetTermId ? Number(targetTermId) : null,
      studentNote: studentNote || null,
    }),
  });
}

export function getMyGraduationPetitions() {
  return apiRequest("/graduation/my");
}

export function getAllGraduationPetitions(status = "") {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiRequest(`/graduation${query}`);
}

export function reviewGraduationPetition(
  petitionId,
  { action, reviewerNote = "" }
) {
  return apiRequest(`/graduation/${petitionId}/review`, {
    method: "PATCH",
    body: JSON.stringify({
      action,
      reviewerNote: reviewerNote || null,
    }),
  });
}
// --- Conferred Degree Diploma PDF (v4.0) ---
async function triggerPdfBlobDownload(endpoint, fallbackFilename) {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: "GET",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(errText || "Failed to download official diploma PDF.");
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fallbackFilename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export function downloadMyDiplomaPdf() {
  return triggerPdfBlobDownload(
    "/transcripts/my-diploma-pdf",
    "Official_Diploma_Certificate.pdf"
  );
}

export function downloadStudentDiplomaPdf(studentId) {
  return triggerPdfBlobDownload(
    `/transcripts/student/${studentId}/diploma-pdf`,
    `Official_Diploma_Student_${studentId}.pdf`
  );
}

// --- Faculty Gradebook & Weighted Assessment Calculator (v4.1) ---
export function getCourseGradebook(courseId) {
  return apiRequest(`/gradebook/course/${courseId}`);
}

export function addGradebookComponent(
  courseId,
  { name, weightPercentage, maxScore = 100, displayOrder = null }
) {
  return apiRequest(`/gradebook/course/${courseId}/components`, {
    method: "POST",
    body: JSON.stringify({
      name,
      weightPercentage: Number(weightPercentage),
      maxScore: maxScore ? Number(maxScore) : 100,
      displayOrder: displayOrder ? Number(displayOrder) : null,
    }),
  });
}

export function deleteGradebookComponent(componentId) {
  return apiRequest(`/gradebook/components/${componentId}`, {
    method: "DELETE",
  });
}

export function saveGradebookScores(courseId, entries) {
  return apiRequest(`/gradebook/course/${courseId}/scores`, {
    method: "POST",
    body: JSON.stringify(entries),
  });
}

export function publishGradebookFinalGrades(courseId) {
  return apiRequest(`/gradebook/course/${courseId}/publish`, {
    method: "POST",
  });
}

export function getMyCourseGradeBreakdown(courseId) {
  return apiRequest(`/gradebook/my-course/${courseId}`);
}
// --- End-of-Term Academic Standing & Probation Automation (v4.2) ---
export function previewTermAcademicStanding(termId) {
  return apiRequest(`/academic-standing/term/${termId}`);
}

export function evaluateTermAcademicStanding(termId, placeProbationHolds = true) {
  return apiRequest(
    `/academic-standing/evaluate/${termId}?placeProbationHolds=${Boolean(placeProbationHolds)}`,
    {
      method: "POST",
    }
  );
}
// --- Dynamic Section Capacity Expansion & FIFO Waitlist Promotion (v4.3) ---
export function updateCourseSection(
  courseId,
  { maxCapacity, meetingDays = null, startTime = null, endTime = null, room = null }
) {
  return apiRequest(`/courses/${courseId}/section`, {
    method: "PATCH",
    body: JSON.stringify({
      maxCapacity: Number(maxCapacity),
      meetingDays: meetingDays || null,
      startTime: startTime || null,
      endTime: endTime || null,
      room: room || null,
    }),
  });
}
// --- Administrative / Post-Deadline Course Drop & Waitlist Promotion (v4.4) ---
export function adminDropEnrollment(enrollmentId, reason = "") {
  const query =
    reason && reason.trim()
      ? `?reason=${encodeURIComponent(reason.trim())}`
      : "";
  return apiRequest(`/enrollments/${enrollmentId}/admin${query}`, {
    method: "DELETE",
  });
}
// --- Registrar CSV Reporting & Data Export Engine (v4.5) ---
async function downloadCsv(endpoint, fallbackFilename) {
  const token = localStorage.getItem("token");
  const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
  const res = await fetch(`${baseUrl}${endpoint}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(errText || `Failed to export CSV (${res.status}).`);
  }

  const blob = await res.blob();
  const disposition = res.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const filename = match ? match[1] : fallbackFilename;

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}


export function exportTermStandingCsv(termId) {
  return downloadCsv(`/reports/term/${termId}/standing.csv`, `term_${termId}_academic_standing.csv`);
}

export function exportCourseUtilizationCsv(termId = null) {
  const query = termId ? `?termId=${encodeURIComponent(termId)}` : "";
  const fallback = termId
    ? `term_${termId}_course_utilization.csv`
    : "all_courses_utilization.csv";
  return downloadCsv(`/reports/courses/utilization.csv${query}`, fallback);
}
// --- Final Exam Schedule, Conflict Matrix & Admission Slip (v4.6) ---
export function updateCourseExamSchedule(
  courseId,
  { examDate = null, examStartTime = null, examEndTime = null, examRoom = null }
) {
  return apiRequest(`/courses/${courseId}/exam-schedule`, {
    method: "PATCH",
    body: JSON.stringify({
      examDate: examDate || null,
      examStartTime: examStartTime || null,
      examEndTime: examEndTime || null,
      examRoom: examRoom || null,
    }),
  });
}

export function getExamConflictMatrix(termId = null) {
  const query = termId ? `?termId=${encodeURIComponent(termId)}` : "";
  return apiRequest(`/exams/conflicts${query}`);
}

export function getMyExamSchedule(termId = null) {
  const query = termId ? `?termId=${encodeURIComponent(termId)}` : "";
  return apiRequest(`/exams/my-schedule${query}`);
}
// --- Instructor Exam Schedule & Proctor Sign-In Sheet (v4.8) ---
export function getInstructorExamSchedule() {
  return apiRequest("/exams/instructor/my-exams");
}

export function getCourseProctorSheet(courseId) {
  return apiRequest(`/exams/course/${courseId}/proctor-sheet`);
}
// --- Bulk Course & Student CSV Importer (v4.9) ---
export function downloadBulkImportTemplate(type) {
  const normalized = String(type || "").toLowerCase();
  return downloadCsv(
    `/import/templates/${normalized}`,
    `hsis_${normalized}_import_template.csv`
  );
}

async function uploadBulkCsv(endpoint, file, dryRun = true) {
  const token = localStorage.getItem("token");
  const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${baseUrl}${endpoint}?dryRun=${dryRun ? "true" : "false"}`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  const rawText = await res.text();
  let parsed = null;
  try {
    parsed = rawText ? JSON.parse(rawText) : null;
  } catch {
    parsed = null;
  }

  if (!res.ok) {
    const message =
      (parsed && (parsed.message || parsed.error)) ||
      rawText ||
      `Bulk import request failed (${res.status}).`;
    throw new Error(message);
  }

  return parsed;
}

export function importCoursesCsv(file, dryRun = true) {
  return uploadBulkCsv("/import/courses", file, dryRun);
}

export function importStudentsCsv(file, dryRun = true) {
  return uploadBulkCsv("/import/students", file, dryRun);
}
// --- System Audit Log Inspector & Compliance CSV Export (v5.0) ---
function buildAuditLogParams(
  category = "ALL",
  query = "",
  { actorEmail = "", fromDate = "", toDate = "" } = {}
) {
  const params = new URLSearchParams();
  if (category && category !== "ALL") params.set("category", category);
  if (query && query.trim()) params.set("query", query.trim());
  if (actorEmail && actorEmail.trim()) params.set("actorEmail", actorEmail.trim());
  if (fromDate) params.set("fromDate", fromDate);
  if (toDate) params.set("toDate", toDate);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}



export function exportAuditLogsCsv({
  category = "ALL",
  query = "",
  actorEmail = "",
  fromDate = "",
  toDate = "",
} = {}) {
  const qs = buildAuditLogParams(category, query, { actorEmail, fromDate, toDate });
  const today = new Date().toISOString().slice(0, 10);
  return downloadCsv(
    `/admin/audit-logs/export.csv${qs}`,
    `hsis_audit_logs_${today}.csv`
  );
}
// --- Master Final Exam Timetable CSV Export (v5.1) ---
export function exportMasterExamTimetableCsv(termId = null) {
  const qs = termId ? `?termId=${encodeURIComponent(termId)}` : "";
  const today = new Date().toISOString().slice(0, 10);
  return downloadCsv(
    `/exams/export.csv${qs}`,
    `hsis_final_exam_timetable_${today}.csv`
  );
}// --- Master Final Exam Timetable CSV Export (v5.1) ---
// --- Tuition Assessment, Payments & Bursar Ledger (v5.2) ---
export function getMyTuitionStatement() {
  return apiRequest("/tuition/me");
}

export function getStudentTuitionStatement(studentId) {
  return apiRequest(`/tuition/students/${studentId}`);
}

export function getBursarLedger(query = "") {
  const qs = query && query.trim() ? `?query=${encodeURIComponent(query.trim())}` : "";
  return apiRequest(`/tuition/ledger${qs}`);
}

export function exportBursarLedgerCsv() {
  const today = new Date().toISOString().slice(0, 10);
  return downloadCsv(
    "/tuition/ledger/export.csv",
    `hsis_bursar_tuition_ledger_${today}.csv`
  );
}

export function assessTuitionCharge(payload) {
  return apiRequest("/tuition/charges", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function recordTuitionPayment(payload) {
  return apiRequest("/tuition/payments", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function syncStudentFinancialHold(studentId) {
  return apiRequest(`/tuition/students/${studentId}/sync-hold`, {
    method: "POST",
  });
}
// --- Student Cohort Batch Registration & Management (v5.4) ---


export function enrollInMyBatch(termId = null) {
  const qs = termId ? `?termId=${encodeURIComponent(termId)}` : "";
  return apiRequest(`/enrollments/enroll-batch${qs}`, {
    method: "POST",
  });
}

export function updateAdminUserBatch(userId, batch) {
  return apiRequest(`/admin/users/${userId}/batch`, {
    method: "PATCH",
    body: JSON.stringify({ batch: batch || null }),
  });
}

export function updateAdminUserDepartment(userId, { degreeLevel, departmentCode }) {
  return apiRequest(`/admin/users/${userId}/department`, {
    method: "PATCH",
    body: JSON.stringify({
      degreeLevel: degreeLevel || null,
      departmentCode: departmentCode || null,
    }),
  });
}
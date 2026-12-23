/**
 * API service layer for Smart Student Companion.
 * Uses relative /api paths proxied to the Flask backend in development,
 * and falls back to the Render backend in production.
 */

const DEFAULT_RENDER_API_BASE = "https://smart-student-companion-backend.onrender.com/api";

function resolveApiBase() {
  const rawBase =
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV ? "/api" : DEFAULT_RENDER_API_BASE);

  const cleaned = String(rawBase).trim().replace(/\/+$/, "");
  if (!cleaned) return "/api";
  if (cleaned === "/api" || cleaned.endsWith("/api")) return cleaned;
  if (/^https?:\/\//i.test(cleaned)) return `${cleaned}/api`;
  return cleaned;
}

const API_BASE = resolveApiBase();
export const TOKEN_STORAGE_KEY = "ssc_auth_token";

function normalizeErrorMessage(value, fallback) {
  if (!value) return fallback;
  if (typeof value === "string") return value;
  if (typeof value?.error === "string") return value.error;
  if (typeof value?.message === "string") return value.message;
  try {
    return JSON.stringify(value);
  } catch {
    return fallback;
  }
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function apiRequest(path, { method = "GET", body, token } = {}) {
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const headers = { Accept: "application/json" };
  if (body !== undefined && !isFormData) {
    headers["Content-Type"] = "application/json";
  }
  const activeToken = token ?? getStoredToken();
  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  let response;
  try {
    response = await fetch(`${API_BASE}${normalizedPath}`, {
      method,
      headers,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    });
  } catch {
    const err = new Error(
      "Cannot reach the server. Please check your internet connection or backend deployment and refresh this page."
    );
    err.status = 0;
    err.fieldErrors = {};
    throw err;
  }

  const rawText = await response.text();
  let data = {};
  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = {};
    }
  }

  if (!response.ok) {
    let message = normalizeErrorMessage(data.error ?? data.message ?? data, "");
    if (!message) {
      if (response.status >= 500 && !rawText.trim()) {
        message =
          "Backend API server is not responding. Please ensure the backend service is running.";
      } else {
        message = `Request failed with status ${response.status}.`;
      }
    }
    const err = new Error(message);
    err.status = response.status;
    err.fieldErrors = data.errors || {};
    throw err;
  }

  return data;
}

export async function checkBackendHealth() {
  try {
    const data = await apiRequest("/health", { token: "" });
    return { online: true, status: 200, data };
  } catch (err) {
    return { online: false, status: err.status || 0, data: null };
  }
}

export function checkUsernameAvailability(username) {
  return apiRequest(`/auth/check-username?username=${encodeURIComponent(username)}`, {
    token: "",
  });
}

export function registerAccount(payload) {
  return apiRequest("/auth/register", { method: "POST", body: payload, token: "" });
}

export function loginAccount(payload) {
  return apiRequest("/auth/login", { method: "POST", body: payload, token: "" });
}

export function logoutAccount() {
  return apiRequest("/auth/logout", { method: "POST" });
}

export function fetchCurrentUser() {
  return apiRequest("/auth/me", { method: "GET" });
}

export function acceptPlatformRules() {
  return apiRequest("/auth/accept-rules", { method: "POST" });
}

export function submitStudentOnboarding(payload) {
  return apiRequest("/student/onboarding", { method: "POST", body: payload });
}

export function fetchStudentProfile() {
  return apiRequest("/student/profile", { method: "GET" });
}

export function updateStudentProfile(payload) {
  return apiRequest("/student/profile", { method: "PUT", body: payload });
}

export function fetchDashboardSummary() {
  return apiRequest("/student/dashboard", { method: "GET" });
}

export function fetchStudentGroups() {
  return apiRequest("/student/groups", { method: "GET" });
}

export function promoteStudentGroup(payload) {
  return apiRequest("/student/promote-group", { method: "POST", body: payload });
}

export function addLearningProgress(payload) {
  return apiRequest("/student/progress", { method: "POST", body: payload });
}

export function updateLearningProgress(id, payload) {
  return apiRequest(`/student/progress/${id}`, { method: "PUT", body: payload });
}

export function deleteLearningProgress(id) {
  return apiRequest(`/student/progress/${id}`, { method: "DELETE" });
}

export function fetchRewardsOverview() {
  return apiRequest("/rewards/overview", { method: "GET" });
}

export function submitDailyCheckin(payload) {
  return apiRequest("/rewards/daily-checkin", { method: "POST", body: payload });
}

export function fetchLeaderboards() {
  return apiRequest("/rewards/leaderboards", { method: "GET" });
}

export function fetchReportCards() {
  return apiRequest("/rewards/report-cards", { method: "GET" });
}

export function submitReportCard(formDataOrPayload) {
  return apiRequest("/rewards/report-cards", { method: "POST", body: formDataOrPayload });
}

export function fetchStudyTasks() {
  return apiRequest("/tasks-tests/tasks", { method: "GET" });
}

export function createStudyTask(payload) {
  return apiRequest("/tasks-tests/tasks", { method: "POST", body: payload });
}

export function completeStudyTask(taskId, payload) {
  return apiRequest(`/tasks-tests/tasks/${taskId}/complete`, { method: "POST", body: payload });
}

export function reopenStudyTask(taskId) {
  return apiRequest(`/tasks-tests/tasks/${taskId}/reopen`, { method: "POST" });
}

export function deleteStudyTask(taskId) {
  return apiRequest(`/tasks-tests/tasks/${taskId}`, { method: "DELETE" });
}

export function fetchPlatformChallenges() {
  return apiRequest("/tasks-tests/challenges", { method: "GET" });
}

export function submitPlatformChallenge(challengeId, payload) {
  return apiRequest(`/tasks-tests/challenges/${challengeId}/submit`, {
    method: "POST",
    body: payload,
  });
}

export function fetchQuizzes(params = {}) {
  const query = new URLSearchParams(params).toString();
  return apiRequest(`/tasks-tests/quizzes${query ? `?${query}` : ""}`, { method: "GET" });
}

export function fetchQuizQuestions(quizId) {
  return apiRequest(`/tasks-tests/quizzes/${quizId}`, { method: "GET" });
}

export function submitQuizAnswers(quizId, answers) {
  return apiRequest(`/tasks-tests/quizzes/${quizId}/submit`, {
    method: "POST",
    body: { answers },
  });
}

export function fetchStudyMaterials(params = {}) {
  const query = new URLSearchParams(params).toString();
  return apiRequest(`/materials${query ? `?${query}` : ""}`, { method: "GET" });
}

export function toggleMaterialStudied(materialId) {
  return apiRequest(`/materials/${materialId}/toggle-studied`, { method: "POST" });
}

export function fetchAiStatus() {
  return apiRequest("/ai/status", { method: "GET" });
}

export function fetchAiSessions() {
  return apiRequest("/ai/sessions", { method: "GET" });
}

export function createAiSession(payload) {
  return apiRequest("/ai/sessions", { method: "POST", body: payload });
}

export function fetchAiSessionDetail(sessionId) {
  return apiRequest(`/ai/sessions/${sessionId}`, { method: "GET" });
}

export function deleteAiSession(sessionId) {
  return apiRequest(`/ai/sessions/${sessionId}`, { method: "DELETE" });
}

export function sendAiChatMessage(payload) {
  return apiRequest("/ai/chat", { method: "POST", body: payload });
}

export function fetchCareerGuidance() {
  return apiRequest("/guidance/career", { method: "GET" });
}

export function saveCareerPreferences(payload) {
  return apiRequest("/guidance/career/preferences", { method: "POST", body: payload });
}

export function fetchGrade12Support() {
  return apiRequest("/guidance/grade12", { method: "GET" });
}

export function saveGrade12Support(payload) {
  return apiRequest("/guidance/grade12", { method: "POST", body: payload });
}

export function fetchCollegeSupport() {
  return apiRequest("/guidance/college", { method: "GET" });
}

export function addCollegeAssignment(payload) {
  return apiRequest("/guidance/college/assignments", { method: "POST", body: payload });
}

export function updateCollegeAssignment(id, payload) {
  return apiRequest(`/guidance/college/assignments/${id}`, { method: "PUT", body: payload });
}

export function deleteCollegeAssignment(id) {
  return apiRequest(`/guidance/college/assignments/${id}`, { method: "DELETE" });
}

export function fetchGamesOverview() {
  return apiRequest("/enrichment/games", { method: "GET" });
}

export function submitGameResult(gameId, payload) {
  return apiRequest(`/enrichment/games/${gameId}/submit`, { method: "POST", body: payload });
}

export function fetchInterestsCatalog() {
  return apiRequest("/enrichment/interests", { method: "GET" });
}

export function completeInterestChallenge(interestId, payload) {
  return apiRequest(`/enrichment/interests/${interestId}/complete`, {
    method: "POST",
    body: payload,
  });
}

export function fetchVacationLearning() {
  return apiRequest("/enrichment/vacation", { method: "GET" });
}

export function completeVacationSprint(moduleId, payload) {
  return apiRequest(`/enrichment/vacation/${moduleId}/complete`, {
    method: "POST",
    body: payload,
  });
}

export function fetchHelpCentre() {
  return apiRequest("/enrichment/help-centre", { method: "GET" });
}

export function submitSupportTicket(payload) {
  return apiRequest("/enrichment/help-centre/tickets", { method: "POST", body: payload });
}

export function exportStudentData() {
  return apiRequest("/student/export-data", { method: "GET" });
}

export function deleteStudentAccount(password) {
  return apiRequest("/student/account", { method: "DELETE", body: { password } });
}

// Admin APIs
export function fetchAdminOverview() {
  return apiRequest("/admin/overview", { method: "GET" });
}

export function fetchAdminStudents(q = "") {
  const qs = q ? `?q=${encodeURIComponent(q)}` : "";
  return apiRequest(`/admin/students${qs}`, { method: "GET" });
}

export function adminUpdateStudentGroup(userId, payload) {
  return apiRequest(`/admin/students/${userId}/group`, { method: "PUT", body: payload });
}

export function adminAdjustStudentPoints(userId, payload) {
  return apiRequest(`/admin/students/${userId}/points`, { method: "POST", body: payload });
}

export function fetchAdminReportCards() {
  return apiRequest("/admin/report-cards", { method: "GET" });
}

export function adminReviewReportCard(rcId, payload) {
  return apiRequest(`/admin/report-cards/${rcId}/review`, { method: "POST", body: payload });
}

export async function downloadAdminReportCardFile(rcId, fallbackFilename = "report_card") {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE}/admin/report-cards/${rcId}/file`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error("Could not download attached report card file.");
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fallbackFilename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function fetchAdminMaterials() {
  return apiRequest("/admin/materials", { method: "GET" });
}

export function adminCreateMaterial(payload) {
  return apiRequest("/admin/materials", { method: "POST", body: payload });
}

export function adminDeleteMaterial(id) {
  return apiRequest(`/admin/materials/${id}`, { method: "DELETE" });
}

export function fetchAdminQuizzes() {
  return apiRequest("/admin/quizzes", { method: "GET" });
}

export function adminCreateQuiz(payload) {
  return apiRequest("/admin/quizzes", { method: "POST", body: payload });
}

export function adminDeleteQuiz(id) {
  return apiRequest(`/admin/quizzes/${id}`, { method: "DELETE" });
}

export function fetchAdminChallenges() {
  return apiRequest("/admin/challenges", { method: "GET" });
}

export function adminCreateChallenge(payload) {
  return apiRequest("/admin/challenges", { method: "POST", body: payload });
}

export function adminDeleteChallenge(id) {
  return apiRequest(`/admin/challenges/${id}`, { method: "DELETE" });
}

export function fetchAdminModeration() {
  return apiRequest("/admin/moderation", { method: "GET" });
}

export function adminRemoveSubmission(subId) {
  return apiRequest(`/admin/moderation/submissions/${subId}`, { method: "DELETE" });
}

export function adminReplySupportTicket(ticketId, payload) {
  return apiRequest(`/admin/support-tickets/${ticketId}/reply`, {
    method: "POST",
    body: payload,
  });
}

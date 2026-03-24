import { serverURL } from "./serverURL";
import commonAPI from "./commonAPI";

// ── Auth ──────────────────────────────────────────────────────────
export const registerUserAPI = async (reqBody) => {
    return await commonAPI("POST", `${serverURL}/api/register`, reqBody, {});
};

export const loginUserAPI = async (reqBody) => {
    return await commonAPI("POST", `${serverURL}/api/login`, reqBody, {});
};

export const googleAuthAPI = async (reqBody) => {
    return await commonAPI("POST", `${serverURL}/api/googleAuth`, reqBody, {});
};

// ── Helpers ───────────────────────────────────────────────────────
const authHeader = () => ({
    Authorization: `Bearer ${sessionStorage.getItem("token")}`
});

const authJsonHeader = () => ({
    Authorization: `Bearer ${sessionStorage.getItem("token")}`,
    "Content-Type": "application/json"
});

// ── User / Profile ────────────────────────────────────────────────
export const getProfileAPI = async () => {
    return await commonAPI("GET", `${serverURL}/api/user/profile`, {}, authHeader());
};

export const updateProfileAPI = async (reqBody) => {
    return await commonAPI("PUT", `${serverURL}/api/user/profile`, reqBody, authJsonHeader());
};

export const uploadProfileImageAPI = async (formData) => {
    return await commonAPI("PATCH", `${serverURL}/api/user/profile/image`, formData, authHeader());
};

export const changePasswordAPI = async (reqBody) => {
    return await commonAPI("PATCH", `${serverURL}/api/user/change-password`, reqBody, authJsonHeader());
};

export const getSavedJobsAPI = async () => {
    return await commonAPI("GET", `${serverURL}/api/user/saved-jobs`, {}, authHeader());
};

export const saveJobAPI = async (jobId) => {
    return await commonAPI("POST", `${serverURL}/api/user/save-job/${jobId}`, {}, authHeader());
};

export const unsaveJobAPI = async (jobId) => {
    return await commonAPI("DELETE", `${serverURL}/api/user/save-job/${jobId}`, {}, authHeader());
};

// ── Jobs ──────────────────────────────────────────────────────────
export const getAllJobsAPI = async (params = "") => {
    return await commonAPI("GET", `${serverURL}/api/jobs?${params}`, {}, {});
};

export const getJobByIdAPI = async (id) => {
    return await commonAPI("GET", `${serverURL}/api/jobs/${id}`, {}, {});
};

// ── Public Companies & Salary (no auth) ───────────────────────────
export const getCompaniesAPI = async () => {
    return await commonAPI("GET", `${serverURL}/api/companies`, {}, {});
};

export const getCompanyByIdAPI = async (id) => {
    return await commonAPI("GET", `${serverURL}/api/companies/${id}`, {}, {});
};

export const getSalaryDataAPI = async () => {
    return await commonAPI("GET", `${serverURL}/api/salary`, {}, {});
};

export const createJobAPI = async (reqBody) => {
    return await commonAPI("POST", `${serverURL}/api/jobs`, reqBody, authJsonHeader());
};

export const updateJobAPI = async (id, reqBody) => {
    return await commonAPI("PUT", `${serverURL}/api/jobs/${id}`, reqBody, authJsonHeader());
};

export const deleteJobAPI = async (id) => {
    return await commonAPI("DELETE", `${serverURL}/api/jobs/${id}`, {}, authHeader());
};

export const getRecruiterJobsAPI = async () => {
    return await commonAPI("GET", `${serverURL}/api/recruiter/jobs`, {}, authHeader());
};

export const getRecruiterApplicationsAPI = async () => {
    return await commonAPI("GET", `${serverURL}/api/recruiter/applications`, {}, authHeader());
};

export const updateJobStatusAPI = async (id, status) => {
    return await commonAPI("PATCH", `${serverURL}/api/jobs/${id}/status`, { status }, authJsonHeader());
};

// ── Applications ──────────────────────────────────────────────────
export const applyForJobAPI = async (jobId, formData) => {
    return await commonAPI("POST", `${serverURL}/api/jobs/${jobId}/apply`, formData, authHeader());
};

export const getUserApplicationsAPI = async () => {
    return await commonAPI("GET", `${serverURL}/api/applications/my`, {}, authHeader());
};

export const getApplicationByIdAPI = async (id) => {
    return await commonAPI("GET", `${serverURL}/api/applications/${id}`, {}, authHeader());
};

export const getJobApplicationsAPI = async (jobId) => {
    return await commonAPI("GET", `${serverURL}/api/jobs/${jobId}/applications`, {}, authHeader());
};

export const updateApplicationStatusAPI = async (id, reqBody) => {
    return await commonAPI("PATCH", `${serverURL}/api/applications/${id}/status`, reqBody, authJsonHeader());
};

export const withdrawApplicationAPI = async (id) => {
    return await commonAPI("PATCH", `${serverURL}/api/applications/${id}/withdraw`, {}, authHeader());
};

// ── Admin ─────────────────────────────────────────────────────────
export const getAdminUsersAPI = async () => {
    return await commonAPI("GET", `${serverURL}/api/admin/users`, {}, authHeader());
};

export const deleteAdminUserAPI = async (id) => {
    return await commonAPI("DELETE", `${serverURL}/api/admin/users/${id}`, {}, authHeader());
};

export const updateUserRoleAPI = async (id, role) => {
    return await commonAPI("PATCH", `${serverURL}/api/admin/users/${id}/role`, { role }, authJsonHeader());
};

export const getAdminJobsAPI = async () => {
    return await commonAPI("GET", `${serverURL}/api/admin/jobs`, {}, authHeader());
};

export const deleteAdminJobAPI = async (id) => {
    return await commonAPI("DELETE", `${serverURL}/api/admin/jobs/${id}`, {}, authHeader());
};

export const updateAdminJobStatusAPI = async (id, status) => {
    return await commonAPI("PATCH", `${serverURL}/api/admin/jobs/${id}/status`, { status }, authJsonHeader());
};

export const getAdminApplicationsAPI = async () => {
    return await commonAPI("GET", `${serverURL}/api/admin/applications`, {}, authHeader());
};

// ── Admin Companies ────────────────────────────────────────────
export const getAdminCompaniesAPI = async () => {
    return await commonAPI("GET", `${serverURL}/api/admin/companies`, {}, authHeader());
};

export const createAdminCompanyAPI = async (reqBody) => {
    return await commonAPI("POST", `${serverURL}/api/admin/companies`, reqBody, authJsonHeader());
};

export const updateAdminCompanyAPI = async (id, reqBody) => {
    return await commonAPI("PUT", `${serverURL}/api/admin/companies/${id}`, reqBody, authJsonHeader());
};

export const updateAdminCompanyStatusAPI = async (id, status) => {
    return await commonAPI("PATCH", `${serverURL}/api/admin/companies/${id}/status`, { status }, authJsonHeader());
};

export const deleteAdminCompanyAPI = async (id) => {
    return await commonAPI("DELETE", `${serverURL}/api/admin/companies/${id}`, {}, authHeader());
};

export const getAdminAnalyticsAPI = async (range = 'week') => {
    return await commonAPI("GET", `${serverURL}/api/admin/analytics?range=${range}`, {}, authHeader());
};

// ── Admin Settings ────────────────────────────────────────────────
export const getAdminSettingsAPI = async () => {
    return await commonAPI("GET", `${serverURL}/api/admin/settings`, {}, authHeader());
};

export const updateAdminSettingsAPI = async (reqBody) => {
    return await commonAPI("PUT", `${serverURL}/api/admin/settings`, reqBody, authJsonHeader());
};

export const exportAdminDataAPI = async () => {
    return await commonAPI("GET", `${serverURL}/api/admin/export`, {}, authHeader());
};

export const deleteAdminAccountAPI = async () => {
    return await commonAPI("DELETE", `${serverURL}/api/admin/account`, {}, authHeader());
};

export const updateAdminApplicationStatusAPI = async (id, reqBody) => {
    return await commonAPI("PATCH", `${serverURL}/api/admin/applications/${id}/status`, reqBody, authJsonHeader());
};

export const deleteAdminApplicationAPI = async (id) => {
    return await commonAPI("DELETE", `${serverURL}/api/admin/applications/${id}`, {}, authHeader());
};

// ── Recruiter Interviews ──────────────────────────────────────────
export const getRecruiterAnalyticsAPI = async (range = 'year') => {
    return await commonAPI("GET", `${serverURL}/api/recruiter/analytics?range=${range}`, {}, authHeader());
};

export const getRecruiterInterviewsAPI = async () => {
    return await commonAPI("GET", `${serverURL}/api/recruiter/interviews`, {}, authHeader());
};

export const createInterviewAPI = async (reqBody) => {
    return await commonAPI("POST", `${serverURL}/api/recruiter/interviews`, reqBody, authJsonHeader());
};

export const updateInterviewAPI = async (id, reqBody) => {
    return await commonAPI("PUT", `${serverURL}/api/recruiter/interviews/${id}`, reqBody, authJsonHeader());
};

export const updateInterviewStatusAPI = async (id, status) => {
    return await commonAPI("PATCH", `${serverURL}/api/recruiter/interviews/${id}/status`, { status }, authJsonHeader());
};

export const submitInterviewFeedbackAPI = async (id, reqBody) => {
    return await commonAPI("PATCH", `${serverURL}/api/recruiter/interviews/${id}/feedback`, reqBody, authJsonHeader());
};

export const deleteInterviewAPI = async (id) => {
    return await commonAPI("DELETE", `${serverURL}/api/recruiter/interviews/${id}`, {}, authHeader());
};

// ── Chat (REST) ───────────────────────────────────────────────────
export const getConversationsAPI = async () => {
    return await commonAPI("GET", `${serverURL}/api/chat/conversations`, {}, authHeader());
};

export const getOrCreateConversationAPI = async (withUserId) => {
    return await commonAPI("POST", `${serverURL}/api/chat/conversations`, { withUserId }, authJsonHeader());
};

export const getMessagesAPI = async (conversationId, before = null) => {
    const qs = before ? `?before=${encodeURIComponent(before)}` : '';
    return await commonAPI("GET", `${serverURL}/api/chat/conversations/${conversationId}/messages${qs}`, {}, authHeader());
};

export const markReadAPI = async (conversationId) => {
    return await commonAPI("PATCH", `${serverURL}/api/chat/conversations/${conversationId}/read`, {}, authHeader());
};

export const searchChatUsersAPI = async (q) => {
    return await commonAPI("GET", `${serverURL}/api/chat/users/search?q=${encodeURIComponent(q)}`, {}, authHeader());
};

export const listRecruitersAPI = async () => {
    return await commonAPI("GET", `${serverURL}/api/chat/recruiters`, {}, authHeader());
};

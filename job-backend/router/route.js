const express = require('express');
const router = express.Router();
// import controllers
const userController = require('../controller/userController');
const jobController = require('../controller/jobController');
const applicationController = require('../controller/applicationController');
const companyController     = require('../controller/companyController');
const interviewController   = require('../controller/interviewController');
const analyticsController   = require('../controller/analyticsController');
const settingsController    = require('../controller/settingsController');
const salaryController      = require('../controller/salaryController');
const chatController        = require('../controller/chatController');

// import middlewares
const jwtMiddleware = require('../middlewares/jwtMiddleware');
const multerConfig = require('../middlewares/multerMiddleware');
const recruiterMiddleware = require('../middlewares/recruiterMiddleware');
const adminMiddleware = require('../middlewares/adminMiddleware');

// define routes
router.post('/api/register', userController.registerUser);
router.post('/api/login', userController.loginUser);
router.post('/api/googleAuth', userController.googleAuth);

// User profile routes
router.get('/api/user/profile', jwtMiddleware, userController.getProfile);
router.put('/api/user/profile', jwtMiddleware, userController.updateProfile);
router.patch('/api/user/profile/image', jwtMiddleware, multerConfig.single('profileImage'), userController.uploadProfileImage);
router.patch('/api/user/change-password', jwtMiddleware, userController.changePassword);
router.get('/api/user/saved-jobs', jwtMiddleware, userController.getSavedJobs);
router.post('/api/user/save-job/:jobId', jwtMiddleware, userController.saveJob);
router.delete('/api/user/save-job/:jobId', jwtMiddleware, userController.unsaveJob);
router.get('/api/user/:id', userController.getUserById);

// Admin user management
router.get('/api/admin/users', jwtMiddleware, adminMiddleware, userController.getAllUsers);
router.delete('/api/admin/users/:id', jwtMiddleware, adminMiddleware, userController.deleteUser);
router.patch('/api/admin/users/:id/role', jwtMiddleware, adminMiddleware, userController.updateUserRole);

// Admin job management
router.get('/api/admin/jobs', jwtMiddleware, adminMiddleware, jobController.adminGetAllJobs);
router.delete('/api/admin/jobs/:id', jwtMiddleware, adminMiddleware, jobController.deleteJob);
router.patch('/api/admin/jobs/:id/status', jwtMiddleware, adminMiddleware, jobController.updateJobStatus);

// Admin company management
router.get('/api/admin/companies', jwtMiddleware, adminMiddleware, companyController.getAllCompanies);
router.post('/api/admin/companies', jwtMiddleware, adminMiddleware, companyController.createCompany);
router.put('/api/admin/companies/:id', jwtMiddleware, adminMiddleware, companyController.updateCompany);
router.patch('/api/admin/companies/:id/status', jwtMiddleware, adminMiddleware, companyController.updateCompanyStatus);
router.delete('/api/admin/companies/:id', jwtMiddleware, adminMiddleware, companyController.deleteCompany);

// Admin analytics
router.get('/api/admin/analytics', jwtMiddleware, adminMiddleware, analyticsController.getAnalytics);

// Admin settings
router.get('/api/admin/settings', jwtMiddleware, adminMiddleware, settingsController.getSettings);
router.put('/api/admin/settings', jwtMiddleware, adminMiddleware, settingsController.updateSettings);
router.get('/api/admin/export',   jwtMiddleware, adminMiddleware, settingsController.exportData);
router.delete('/api/admin/account', jwtMiddleware, adminMiddleware, settingsController.deleteAdminAccount);

// Admin application management
router.get('/api/admin/applications', jwtMiddleware, adminMiddleware, applicationController.getAllApplicationsAdmin);
router.patch('/api/admin/applications/:id/status', jwtMiddleware, adminMiddleware, applicationController.updateApplicationStatus);
router.delete('/api/admin/applications/:id', jwtMiddleware, adminMiddleware, applicationController.deleteApplication);

// Public routes (no auth required)
router.get('/api/companies', companyController.getUserCompanies);
router.get('/api/companies/:id', companyController.getCompanyById);
router.get('/api/salary', salaryController.getSalaryData);

// Job routes
router.post('/api/jobs', jwtMiddleware, recruiterMiddleware, jobController.createJob);
router.get('/api/jobs', jobController.getAllJobs);
router.get('/api/jobs/:id', jobController.getJobById);
router.put('/api/jobs/:id', jwtMiddleware, recruiterMiddleware, jobController.updateJob);
router.delete('/api/jobs/:id', jwtMiddleware, jobController.deleteJob);
router.get('/api/recruiter/jobs', jwtMiddleware, recruiterMiddleware, jobController.getRecruiterJobs);
router.patch('/api/jobs/:id/status', jwtMiddleware, jobController.updateJobStatus);

// Application routes
router.get('/api/recruiter/applications', jwtMiddleware, recruiterMiddleware, applicationController.getRecruiterApplications);
router.post('/api/jobs/:jobId/apply', jwtMiddleware, multerConfig.single('resume'), applicationController.applyForJob);
router.get('/api/applications/my', jwtMiddleware, applicationController.getUserApplications);
router.get('/api/applications/:id', jwtMiddleware, applicationController.getApplicationById);
router.get('/api/jobs/:jobId/applications', jwtMiddleware, recruiterMiddleware, applicationController.getJobApplications);
router.patch('/api/applications/:id/status', jwtMiddleware, recruiterMiddleware, applicationController.updateApplicationStatus);
router.patch('/api/applications/:id/withdraw', jwtMiddleware, applicationController.withdrawApplication);
router.delete('/api/applications/:id', jwtMiddleware, applicationController.deleteApplication);

// Recruiter analytics
router.get('/api/recruiter/analytics', jwtMiddleware, recruiterMiddleware, analyticsController.getRecruiterAnalytics);

// Interview routes (Recruiter only)
router.get('/api/recruiter/interviews',              jwtMiddleware, recruiterMiddleware, interviewController.getRecruiterInterviews);
router.post('/api/recruiter/interviews',             jwtMiddleware, recruiterMiddleware, interviewController.createInterview);
router.put('/api/recruiter/interviews/:id',          jwtMiddleware, recruiterMiddleware, interviewController.updateInterview);
router.patch('/api/recruiter/interviews/:id/status', jwtMiddleware, recruiterMiddleware, interviewController.updateInterviewStatus);
router.patch('/api/recruiter/interviews/:id/feedback', jwtMiddleware, recruiterMiddleware, interviewController.submitFeedback);
router.delete('/api/recruiter/interviews/:id',       jwtMiddleware, recruiterMiddleware, interviewController.deleteInterview);

// Chat routes (any authenticated user)
router.get('/api/chat/conversations',               jwtMiddleware, chatController.getConversations);
router.post('/api/chat/conversations',              jwtMiddleware, chatController.getOrCreateConversation);
router.get('/api/chat/conversations/:id/messages',  jwtMiddleware, chatController.getMessages);
router.patch('/api/chat/conversations/:id/read',    jwtMiddleware, chatController.markRead);
router.get('/api/chat/users/search',                jwtMiddleware, chatController.searchUsers);
router.get('/api/chat/recruiters',                  jwtMiddleware, chatController.listRecruiters);

module.exports = router;
const Application = require('../model/applicationModel');
const Job = require('../model/jobModel');

// Get ALL applications across all of the recruiter's jobs
exports.getRecruiterApplications = async (req, res) => {
    try {
        // Find all jobs owned by this recruiter
        const recruiterJobs = await Job.find({ recruiter: req.user.userId }).select('_id');
        const jobIds = recruiterJobs.map((j) => j._id);

        const applications = await Application.find({ job: { $in: jobIds } })
            .populate('job', 'title company location jobType experienceLevel status')
            .populate('applicant', 'name email phone address')
            .sort({ appliedAt: -1 });

        res.status(200).json({ message: "Applications fetched successfully", applications });
    } catch (error) {
        console.error('getRecruiterApplications error:', error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Apply for a job (User only)
exports.applyForJob = async (req, res) => {
    try {
        const { coverLetter } = req.body;
        const jobId = req.params.jobId;

        // Check job exists and is open
        const job = await Job.findById(jobId);
        if (!job) return res.status(404).json({ message: "Job not found" });
        if (job.status !== 'Open') return res.status(400).json({ message: "This job is not accepting applications" });

        // Check deadline
        if (job.applicationDeadline && new Date() > new Date(job.applicationDeadline)) {
            return res.status(400).json({ message: "Application deadline has passed" });
        }

        // Prevent duplicate applications
        const existing = await Application.findOne({ job: jobId, applicant: req.user.userId });
        if (existing) return res.status(400).json({ message: "You have already applied for this job" });

        // Resume must be uploaded
        if (!req.file) return res.status(400).json({ message: "Resume is required" });

        const application = new Application({
            job: jobId,
            applicant: req.user.userId,
            resume: req.file.filename,
            coverLetter
        });

        await application.save();

        // Add applicant to job's applicants list
        await Job.findByIdAndUpdate(jobId, { $addToSet: { applicants: req.user.userId } });

        res.status(201).json({ message: "Application submitted successfully", application });
    } catch (error) {
        console.error("applyForJob error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Get all applications of the logged-in user
exports.getUserApplications = async (req, res) => {
    try {
        const applications = await Application.find({ applicant: req.user.userId })
            .populate('job', 'title company location jobType status')
            .sort({ appliedAt: -1 });

        res.status(200).json({ message: "Applications fetched successfully", applications });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Get a single application by ID
exports.getApplicationById = async (req, res) => {
    try {
        const application = await Application.findById(req.params.id)
            .populate('job', 'title company location jobType')
            .populate('applicant', 'name email');

        if (!application) return res.status(404).json({ message: "Application not found" });

        // Only the applicant or the recruiter of the job can view it
        const isApplicant = application.applicant._id.toString() === req.user.userId;
        if (!isApplicant && req.user.role !== 'recruiter' && req.user.role !== 'admin') {
            return res.status(403).json({ message: "Unauthorized" });
        }

        res.status(200).json({ message: "Application fetched successfully", application });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Get all applications for a specific job (Recruiter only)
exports.getJobApplications = async (req, res) => {
    try {
        const job = await Job.findById(req.params.jobId);
        if (!job) return res.status(404).json({ message: "Job not found" });

        if (job.recruiter.toString() !== req.user.userId && req.user.role !== 'admin') {
            return res.status(403).json({ message: "Unauthorized: You can only view applications for your own jobs" });
        }

        const applications = await Application.find({ job: req.params.jobId })
            .populate('applicant', 'name email')
            .sort({ appliedAt: -1 });

        res.status(200).json({ message: "Applications fetched successfully", applications });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Update application status (Recruiter only)
exports.updateApplicationStatus = async (req, res) => {
    try {
        const { status, notes } = req.body;

        const application = await Application.findById(req.params.id).populate('job');
        if (!application) return res.status(404).json({ message: "Application not found" });

        if (application.job.recruiter.toString() !== req.user.userId && req.user.role !== 'admin') {
            return res.status(403).json({ message: "Unauthorized" });
        }

        application.status = status;
        if (notes) application.notes = notes;
        await application.save();

        res.status(200).json({ message: "Application status updated", application });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Withdraw an application (Applicant only)
exports.withdrawApplication = async (req, res) => {
    try {
        const application = await Application.findById(req.params.id);
        if (!application) return res.status(404).json({ message: "Application not found" });

        if (application.applicant.toString() !== req.user.userId) {
            return res.status(403).json({ message: "Unauthorized: You can only withdraw your own applications" });
        }

        if (['Offered', 'Rejected'].includes(application.status)) {
            return res.status(400).json({ message: `Cannot withdraw an application that is already ${application.status}` });
        }

        application.status = 'Withdrawn';
        await application.save();

        res.status(200).json({ message: "Application withdrawn successfully", application });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Admin: Get ALL applications across all jobs
exports.getAllApplicationsAdmin = async (req, res) => {
    try {
        const applications = await Application.find({})
            .populate('job', 'title company location jobType experienceLevel status')
            .populate('applicant', 'name email phone address')
            .sort({ appliedAt: -1 });
        res.status(200).json({ message: "Applications fetched successfully", applications });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Delete an application (Admin only)
exports.deleteApplication = async (req, res) => {
    try {
        const application = await Application.findById(req.params.id);
        if (!application) return res.status(404).json({ message: "Application not found" });

        await Application.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: "Application deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

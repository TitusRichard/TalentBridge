const Job = require('../model/jobModel');

// Create a new job (Recruiter only)
exports.createJob = async (req, res) => {
    try {
        const { title, description, company, location, salary, jobType, experienceLevel, skills, applicationDeadline } = req.body;

        const newJob = new Job({
            title,
            description,
            company,
            location,
            salary,
            jobType,
            experienceLevel,
            skills,
            applicationDeadline,
            recruiter: req.user.userId
        });

        await newJob.save();
        res.status(201).json({ message: "Job created successfully", job: newJob });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Get all jobs (with optional filters)
exports.getAllJobs = async (req, res) => {
    try {
        const { keyword, location, jobType, experienceLevel, status } = req.query;

        const filter = {};
        if (keyword) filter.title = { $regex: keyword, $options: 'i' };
        if (location) filter.location = { $regex: location, $options: 'i' };
        if (jobType) filter.jobType = jobType;
        if (experienceLevel) filter.experienceLevel = experienceLevel;
        if (status) filter.status = status;
        else filter.status = 'Open'; // default to open jobs

        const jobs = await Job.find(filter)
            .populate('recruiter', 'name email')
            .sort({ postedAt: -1 });

        res.status(200).json({ message: "Jobs fetched successfully", jobs });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Get a single job by ID
exports.getJobById = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id)
            .populate('recruiter', 'name email')
            .populate('applicants', 'name email');

        if (!job) return res.status(404).json({ message: "Job not found" });

        res.status(200).json({ message: "Job fetched successfully", job });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Update a job (Recruiter who posted it only)
exports.updateJob = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);
        if (!job) return res.status(404).json({ message: "Job not found" });

        if (job.recruiter.toString() !== req.user.userId) {
            return res.status(403).json({ message: "Unauthorized: You can only update your own jobs" });
        }

        const updatedJob = await Job.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
        res.status(200).json({ message: "Job updated successfully", job: updatedJob });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Delete a job (Recruiter who posted it or Admin)
exports.deleteJob = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);
        if (!job) return res.status(404).json({ message: "Job not found" });

        if (job.recruiter.toString() !== req.user.userId && req.user.role !== 'admin') {
            return res.status(403).json({ message: "Unauthorized: You cannot delete this job" });
        }

        await Job.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: "Job deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Admin: Get ALL jobs (all statuses)
exports.adminGetAllJobs = async (req, res) => {
    try {
        const jobs = await Job.find({})
            .populate('recruiter', 'name email')
            .sort({ postedAt: -1 });
        res.status(200).json({ message: "Jobs fetched successfully", jobs });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Get all jobs posted by the logged-in recruiter
exports.getRecruiterJobs = async (req, res) => {
    try {
        const jobs = await Job.find({ recruiter: req.user.userId }).sort({ postedAt: -1 });
        res.status(200).json({ message: "Recruiter jobs fetched successfully", jobs });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Update job status (Open / Closed / Paused)
exports.updateJobStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const job = await Job.findById(req.params.id);
        if (!job) return res.status(404).json({ message: "Job not found" });

        if (job.recruiter.toString() !== req.user.userId && req.user.role !== 'admin') {
            return res.status(403).json({ message: "Unauthorized" });
        }

        job.status = status;
        await job.save();
        res.status(200).json({ message: "Job status updated", job });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

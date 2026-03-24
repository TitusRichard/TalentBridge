const Interview = require('../model/interviewModel');

// ── Get all interviews for the logged-in recruiter ─────────────────
exports.getRecruiterInterviews = async (req, res) => {
    try {
        const interviews = await Interview.find({ recruiter: req.user.userId }).sort({ createdAt: -1 });
        res.status(200).json({ message: 'Interviews fetched successfully', interviews });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// ── Create a new interview ─────────────────────────────────────────
exports.createInterview = async (req, res) => {
    try {
        const { candidate, job, round, type, date, time, duration, interviewers, location, link, notes } = req.body;

        if (!candidate || !job || !date || !time) {
            return res.status(400).json({ message: 'candidate, job, date and time are required' });
        }

        const interview = new Interview({
            recruiter: req.user.userId,
            candidate,
            job,
            round:        round        || 'HR Screen',
            type:         type         || 'Video',
            date,
            time,
            duration:     duration     || 45,
            interviewers: Array.isArray(interviewers) ? interviewers : [],
            location:     location     || '',
            link:         link         || '',
            notes:        notes        || '',
            status: 'Scheduled',
        });

        await interview.save();
        res.status(201).json({ message: 'Interview scheduled successfully', interview });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// ── Update an interview (full edit) ───────────────────────────────
exports.updateInterview = async (req, res) => {
    try {
        const interview = await Interview.findById(req.params.id);
        if (!interview) return res.status(404).json({ message: 'Interview not found' });

        if (interview.recruiter.toString() !== req.user.userId) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        const allowedFields = ['candidate', 'job', 'round', 'type', 'date', 'time', 'duration',
                               'interviewers', 'location', 'link', 'notes', 'status'];
        allowedFields.forEach((key) => {
            if (req.body[key] !== undefined) interview[key] = req.body[key];
        });

        await interview.save();
        res.status(200).json({ message: 'Interview updated successfully', interview });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// ── Update status only (cancel / complete) ─────────────────────────
exports.updateInterviewStatus = async (req, res) => {
    try {
        const { status } = req.body;
        if (!['Scheduled', 'Completed', 'Cancelled'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }

        const interview = await Interview.findById(req.params.id);
        if (!interview) return res.status(404).json({ message: 'Interview not found' });

        if (interview.recruiter.toString() !== req.user.userId) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        interview.status = status;
        await interview.save();
        res.status(200).json({ message: 'Interview status updated', interview });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// ── Save feedback ─────────────────────────────────────────────────
exports.submitFeedback = async (req, res) => {
    try {
        const { feedback, feedbackScore } = req.body;

        const interview = await Interview.findById(req.params.id);
        if (!interview) return res.status(404).json({ message: 'Interview not found' });

        if (interview.recruiter.toString() !== req.user.userId) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        interview.feedback      = feedback      || '';
        interview.feedbackScore = feedbackScore || null;
        interview.status        = 'Completed';
        await interview.save();

        res.status(200).json({ message: 'Feedback submitted', interview });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// ── Delete an interview ────────────────────────────────────────────
exports.deleteInterview = async (req, res) => {
    try {
        const interview = await Interview.findById(req.params.id);
        if (!interview) return res.status(404).json({ message: 'Interview not found' });

        if (interview.recruiter.toString() !== req.user.userId) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        await Interview.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: 'Interview deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

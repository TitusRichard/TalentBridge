const mongoose = require('mongoose');

const interviewSchema = new mongoose.Schema({
    recruiter: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    application: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Application',
        default: null,
    },
    candidate: {
        type: String,
        required: true,
        trim: true,
    },
    job: {
        type: String,
        required: true,
        trim: true,
    },
    round: {
        type: String,
        enum: ['HR Screen', 'Technical', 'Culture Fit', 'Portfolio Review', 'Executive'],
        default: 'HR Screen',
    },
    type: {
        type: String,
        enum: ['Video', 'Phone', 'In-Person'],
        default: 'Video',
    },
    date: {
        type: String,   // stored as display string e.g. "Feb 25, 2026"
        required: true,
    },
    time: {
        type: String,   // e.g. "10:00 AM"
        required: true,
    },
    duration: {
        type: Number,   // minutes
        default: 45,
    },
    interviewers: {
        type: [String],
        default: [],
    },
    location: {
        type: String,
        default: '',
    },
    link: {
        type: String,
        default: '',
    },
    notes: {
        type: String,
        default: '',
    },
    feedback: {
        type: String,
        default: '',
    },
    feedbackScore: {
        type: Number,
        min: 1,
        max: 5,
        default: null,
    },
    status: {
        type: String,
        enum: ['Scheduled', 'Completed', 'Cancelled'],
        default: 'Scheduled',
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model('Interview', interviewSchema);

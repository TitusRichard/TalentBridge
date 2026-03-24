const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
	title: {
		type: String,
		required: true
	},
	description: {
		type: String,
		required: true
	},
	company: {
		type: String,
		required: true
	},
	location: {
		type: String,
		required: true
	},
	salary: {
		type: String,
		required: false
	},
	jobType: {
		type: String,
		enum: ['Full-time', 'Part-time', 'Contract', 'Internship', 'Temporary'],
		required: true
	},
	experienceLevel: {
		type: String,
		enum: ['Entry', 'Mid', 'Senior', 'Director'],
		required: true
	},
	skills: {
		type: [String],
		required: false
	},
	applicationDeadline: {
		type: Date,
		required: false
	},
	postedAt: {
		type: Date,
		default: Date.now
	},
	recruiter: {
		type: mongoose.Schema.Types.ObjectId,
		ref: 'User',
		required: true
	},
	applicants: [{
		type: mongoose.Schema.Types.ObjectId,
		ref: 'User'
	}],
	status: {
		type: String,
		enum: ['Open', 'Closed', 'Paused', 'Draft'],
		default: 'Open'
	}
});

module.exports = mongoose.model('Job', jobSchema);

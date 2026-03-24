const mongoose = require('mongoose');

const companySchema = new mongoose.Schema({
	name: {
		type: String,
		required: true,
		unique: true
	},
	description: {
		type: String,
		required: false
	},
	industry: {
		type: String,
		required: true
	},
	location: {
		type: String,
		required: false
	},
	website: {
		type: String,
		required: false
	},
	logo: {
		type: String,
		required: false
	},
	size: {
		type: String,
		enum: ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'],
		required: false
	},
	founded: {
		type: Number,
		required: false
	},
	status: {
		type: String,
		enum: ['Verified', 'Pending', 'Suspended'],
		default: 'Pending'
	},
	featured: {
		type: Boolean,
		default: false
	},
	jobs: [{
		type: mongoose.Schema.Types.ObjectId,
		ref: 'Job'
	}],
	recruiter: {
		type: mongoose.Schema.Types.ObjectId,
		ref: 'User',
		required: true
	},
	createdAt: {
		type: Date,
		default: Date.now
	}
});

module.exports = mongoose.model('Company', companySchema);

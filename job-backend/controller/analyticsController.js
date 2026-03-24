const User        = require('../model/userModel');
const Job         = require('../model/jobModel');
const Application = require('../model/applicationModel');
const Company     = require('../model/companyModel');
const mongoose    = require('mongoose');

// Helper: percentage change string
const pctChange = (curr, prev) => {
    if (prev === 0) return curr > 0 ? '+100%' : '0%';
    const val = (((curr - prev) / prev) * 100).toFixed(1);
    return `${parseFloat(val) >= 0 ? '+' : ''}${val}%`;
};

// GET /api/admin/analytics?range=week|month|6months|year
exports.getAnalytics = async (req, res) => {
    try {
        const { range = 'week' } = req.query;
        const now = new Date();

        // ── Date boundaries for the current period ──────────────────
        let dateFrom = new Date(now);
        if (range === 'week') {
            dateFrom.setDate(now.getDate() - 6);
        } else if (range === 'month') {
            dateFrom = new Date(now.getFullYear(), now.getMonth(), 1);
        } else if (range === '6months') {
            dateFrom = new Date(now.getFullYear(), now.getMonth() - 5, 1);
        } else {
            // year — rolling last 12 months so data from any calendar year is included
            dateFrom = new Date(now.getFullYear(), now.getMonth() - 11, 1);
        }
        dateFrom.setHours(0, 0, 0, 0);

        const periodLength = now.getTime() - dateFrom.getTime();
        const prevFrom     = new Date(dateFrom.getTime() - periodLength);

        // ── All-time KPI totals ──────────────────────────────────────
        const [totalApplications, totalUsers, totalJobs, totalCompanies] = await Promise.all([
            Application.countDocuments(),
            User.countDocuments({ role: 'jobseeker' }),
            Job.countDocuments(),
            Company.countDocuments(),
        ]);

        const hiredCount = await Application.countDocuments({ status: 'Offered' });
        const hireRate   = totalApplications > 0
            ? parseFloat(((hiredCount / totalApplications) * 100).toFixed(1))
            : 0;

        // ── Period counts vs previous period ────────────────────────
        const [periodApps, prevApps, periodJobs, prevJobs, periodUsers, prevUsers] = await Promise.all([
            Application.countDocuments({ appliedAt: { $gte: dateFrom } }),
            Application.countDocuments({ appliedAt: { $gte: prevFrom, $lt: dateFrom } }),
            Job.countDocuments({ postedAt: { $gte: dateFrom } }),
            Job.countDocuments({ postedAt: { $gte: prevFrom, $lt: dateFrom } }),
            User.countDocuments({ createdAt: { $gte: dateFrom } }),
            User.countDocuments({ createdAt: { $gte: prevFrom, $lt: dateFrom } }),
        ]);

        // ── Application status breakdown (all-time) ──────────────────
        const statusAgg = await Application.aggregate([
            { $group: { _id: '$status', count: { $sum: 1 } } },
            { $sort:  { count: -1 } },
        ]);

        // ── Activity chart ───────────────────────────────────────────
        let activityData = [];

        if (range === 'week') {
            const [wApps, wJobs, wUsers] = await Promise.all([
                Application.aggregate([
                    { $match: { appliedAt: { $gte: dateFrom } } },
                    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$appliedAt' } }, count: { $sum: 1 } } },
                ]),
                Job.aggregate([
                    { $match: { postedAt: { $gte: dateFrom } } },
                    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$postedAt' } }, count: { $sum: 1 } } },
                ]),
                User.aggregate([
                    { $match: { createdAt: { $gte: dateFrom } } },
                    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
                ]),
            ]);

            const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
            const appsMap  = Object.fromEntries(wApps.map(d  => [d._id, d.count]));
            const jobsMap  = Object.fromEntries(wJobs.map(d  => [d._id, d.count]));
            const usersMap = Object.fromEntries(wUsers.map(d => [d._id, d.count]));

            for (let i = 6; i >= 0; i--) {
                const d   = new Date(now);
                d.setDate(now.getDate() - i);
                const key = d.toISOString().split('T')[0];
                activityData.push({
                    label:        DAY_LABELS[d.getDay()],
                    applications: appsMap[key]  || 0,
                    jobs:         jobsMap[key]  || 0,
                    users:        usersMap[key] || 0,
                });
            }
        } else {
            const monthCount = range === 'month' ? 1 : range === '6months' ? 6 : 12;
            const [mApps, mJobs, mUsers] = await Promise.all([
                Application.aggregate([
                    { $match: { appliedAt: { $gte: dateFrom } } },
                    { $group: { _id: { year: { $year: '$appliedAt' }, month: { $month: '$appliedAt' } }, count: { $sum: 1 } } },
                ]),
                Job.aggregate([
                    { $match: { postedAt: { $gte: dateFrom } } },
                    { $group: { _id: { year: { $year: '$postedAt' }, month: { $month: '$postedAt' } }, count: { $sum: 1 } } },
                ]),
                User.aggregate([
                    { $match: { createdAt: { $gte: dateFrom } } },
                    { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 } } },
                ]),
            ]);

            const MONTH_LABELS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
            const mkMap = (agg) => Object.fromEntries(agg.map(d => [`${d._id.year}-${d._id.month}`, d.count]));
            const appsMap  = mkMap(mApps);
            const jobsMap  = mkMap(mJobs);
            const usersMap = mkMap(mUsers);

            for (let i = monthCount - 1; i >= 0; i--) {
                const d   = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
                activityData.push({
                    label:        MONTH_LABELS[d.getMonth()],
                    applications: appsMap[key]  || 0,
                    jobs:         jobsMap[key]  || 0,
                    users:        usersMap[key] || 0,
                });
            }
        }

        // ── Top 5 hiring companies ───────────────────────────────────
        const topCompaniesRaw = await Application.aggregate([
            { $lookup: { from: 'jobs', localField: 'job', foreignField: '_id', as: 'jobData' } },
            { $unwind: { path: '$jobData', preserveNullAndEmptyArrays: false } },
            {
                $group: {
                    _id:          '$jobData.company',
                    applications: { $sum: 1 },
                    hired:        { $sum: { $cond: [{ $eq: ['$status', 'Offered'] }, 1, 0] } },
                },
            },
            { $sort:  { applications: -1 } },
            { $limit: 5 },
        ]);

        const companyNames  = topCompaniesRaw.map(c => c._id).filter(Boolean);
        const jobCountsAgg  = await Job.aggregate([
            { $match: { company: { $in: companyNames } } },
            { $group: { _id: '$company', jobCount: { $sum: 1 } } },
        ]);
        const jobCountMap = Object.fromEntries(jobCountsAgg.map(j => [j._id, j.jobCount]));

        // ── Top 5 jobs by application count ─────────────────────────
        const topJobsRaw = await Application.aggregate([
            {
                $group: {
                    _id:   '$job',
                    count: { $sum: 1 },
                    hired: { $sum: { $cond: [{ $eq: ['$status', 'Offered'] }, 1, 0] } },
                },
            },
            { $sort:   { count: -1 } },
            { $limit:  5 },
            { $lookup: { from: 'jobs', localField: '_id', foreignField: '_id', as: 'jobData' } },
            { $unwind: { path: '$jobData', preserveNullAndEmptyArrays: false } },
        ]);

        // ── Geographic distribution (by job location) ────────────────
        const geoAgg   = await Job.aggregate([
            { $group: { _id: '$location', count: { $sum: 1 } } },
            { $sort:  { count: -1 } },
            { $limit: 6 },
        ]);
        const geoTotal = geoAgg.reduce((s, g) => s + g.count, 0);

        // ── Conversion funnel ────────────────────────────────────────
        const [reviewed, shortlisted, interviewed, hired] = await Promise.all([
            Application.countDocuments({ status: { $in: ['Reviewed', 'Shortlisted', 'Interviewed', 'Offered'] } }),
            Application.countDocuments({ status: { $in: ['Shortlisted', 'Interviewed', 'Offered'] } }),
            Application.countDocuments({ status: { $in: ['Interviewed', 'Offered'] } }),
            Application.countDocuments({ status: 'Offered' }),
        ]);

        // ── Build and return response ────────────────────────────────
        res.status(200).json({
            kpi: {
                totalApplications,
                totalUsers,
                totalJobs,
                hireRate,
                totalCompanies,
                periodApps,
                pctApps:  pctChange(periodApps,  prevApps),
                pctJobs:  pctChange(periodJobs,  prevJobs),
                pctUsers: pctChange(periodUsers, prevUsers),
            },
            activityData,
            statusBreakdown: statusAgg.map(s => ({ label: s._id, count: s.count })),
            topCompanies: topCompaniesRaw.map(c => ({
                name:         c._id || 'Unknown',
                jobs:         jobCountMap[c._id] || 0,
                applications: c.applications,
                hireRate:     c.applications > 0
                    ? `${((c.hired / c.applications) * 100).toFixed(0)}%`
                    : '0%',
            })),
            topJobs: topJobsRaw.map(j => ({
                title:        j.jobData.title,
                company:      j.jobData.company,
                applications: j.count,
                hireRate:     j.count > 0
                    ? `${((j.hired / j.count) * 100).toFixed(0)}%`
                    : '0%',
            })),
            geoDistribution: geoAgg.map(g => ({
                location: g._id || 'Unknown',
                count:    g.count,
                pct:      geoTotal > 0 ? Math.round((g.count / geoTotal) * 100) : 0,
            })),
            funnel: { totalApplications, reviewed, shortlisted, interviewed, hired },
        });
    } catch (err) {
        console.error('getAnalytics error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

// GET /api/recruiter/analytics?range=week|month|6months|year
exports.getRecruiterAnalytics = async (req, res) => {
    try {
        const recruiterId = new mongoose.Types.ObjectId(req.user.userId);
        const { range = 'year' } = req.query;
        const now = new Date();

        let dateFrom = new Date(now);
        if (range === 'week') {
            dateFrom.setDate(now.getDate() - 6);
        } else if (range === 'month') {
            dateFrom = new Date(now.getFullYear(), now.getMonth(), 1);
        } else if (range === '6months') {
            dateFrom = new Date(now.getFullYear(), now.getMonth() - 5, 1);
        } else {
            dateFrom = new Date(now.getFullYear(), now.getMonth() - 11, 1);
        }
        dateFrom.setHours(0, 0, 0, 0);

        // Get recruiter's job IDs
        const myJobs   = await Job.find({ recruiter: recruiterId }, '_id').lean();
        const myJobIds = myJobs.map(j => j._id);

        // KPIs — scoped to the selected period
        const [totalJobs, activeJobs, totalApplications, periodJobs] = await Promise.all([
            Job.countDocuments({ recruiter: recruiterId }),
            Job.countDocuments({ recruiter: recruiterId, status: 'Open' }),
            Application.countDocuments({ job: { $in: myJobIds } }),
            Job.countDocuments({ recruiter: recruiterId, postedAt: { $gte: dateFrom } }),
        ]);
        const [hiredCount, periodApps] = await Promise.all([
            Application.countDocuments({ job: { $in: myJobIds }, status: 'Offered' }),
            Application.countDocuments({ job: { $in: myJobIds }, appliedAt: { $gte: dateFrom } }),
        ]);
        const hireRate = totalApplications > 0
            ? parseFloat(((hiredCount / totalApplications) * 100).toFixed(1))
            : 0;

        // Status breakdown
        const statusAgg = await Application.aggregate([
            { $match: { job: { $in: myJobIds } } },
            { $group: { _id: '$status', count: { $sum: 1 } } },
            { $sort:  { count: -1 } },
        ]);

        // Activity chart — applications and jobs posted over time
        let activityData = [];
        if (range === 'week') {
            const [wApps, wJobs] = await Promise.all([
                Application.aggregate([
                    { $match: { job: { $in: myJobIds }, appliedAt: { $gte: dateFrom } } },
                    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$appliedAt' } }, count: { $sum: 1 } } },
                ]),
                Job.aggregate([
                    { $match: { recruiter: recruiterId, postedAt: { $gte: dateFrom } } },
                    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$postedAt' } }, count: { $sum: 1 } } },
                ]),
            ]);
            const DAY_LABELS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
            const appsMap = Object.fromEntries(wApps.map(d => [d._id, d.count]));
            const jobsMap = Object.fromEntries(wJobs.map(d => [d._id, d.count]));
            for (let i = 6; i >= 0; i--) {
                const d   = new Date(now);
                d.setDate(now.getDate() - i);
                const key = d.toISOString().split('T')[0];
                activityData.push({ label: DAY_LABELS[d.getDay()], applications: appsMap[key] || 0, jobs: jobsMap[key] || 0 });
            }
        } else {
            const monthCount = range === 'month' ? 1 : range === '6months' ? 6 : 12;
            const [mApps, mJobs] = await Promise.all([
                Application.aggregate([
                    { $match: { job: { $in: myJobIds }, appliedAt: { $gte: dateFrom } } },
                    { $group: { _id: { year: { $year: '$appliedAt' }, month: { $month: '$appliedAt' } }, count: { $sum: 1 } } },
                ]),
                Job.aggregate([
                    { $match: { recruiter: recruiterId, postedAt: { $gte: dateFrom } } },
                    { $group: { _id: { year: { $year: '$postedAt' }, month: { $month: '$postedAt' } }, count: { $sum: 1 } } },
                ]),
            ]);
            const MONTH_LABELS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
            const appsMap = Object.fromEntries(mApps.map(d => [`${d._id.year}-${d._id.month}`, d.count]));
            const jobsMap = Object.fromEntries(mJobs.map(d => [`${d._id.year}-${d._id.month}`, d.count]));
            for (let i = monthCount - 1; i >= 0; i--) {
                const d   = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
                activityData.push({ label: MONTH_LABELS[d.getMonth()], applications: appsMap[key] || 0, jobs: jobsMap[key] || 0 });
            }
        }

        // Top 5 jobs by applications
        const topJobsRaw = await Application.aggregate([
            { $match: { job: { $in: myJobIds } } },
            {
                $group: {
                    _id:   '$job',
                    count: { $sum: 1 },
                    hired: { $sum: { $cond: [{ $eq: ['$status', 'Offered'] }, 1, 0] } },
                },
            },
            { $sort:   { count: -1 } },
            { $limit:  5 },
            { $lookup: { from: 'jobs', localField: '_id', foreignField: '_id', as: 'jobData' } },
            { $unwind: { path: '$jobData', preserveNullAndEmptyArrays: false } },
        ]);

        // Conversion funnel
        const [reviewed, shortlisted, interviewed, hired] = await Promise.all([
            Application.countDocuments({ job: { $in: myJobIds }, status: { $in: ['Reviewed','Shortlisted','Interviewed','Offered'] } }),
            Application.countDocuments({ job: { $in: myJobIds }, status: { $in: ['Shortlisted','Interviewed','Offered'] } }),
            Application.countDocuments({ job: { $in: myJobIds }, status: { $in: ['Interviewed','Offered'] } }),
            Application.countDocuments({ job: { $in: myJobIds }, status: 'Offered' }),
        ]);

        res.status(200).json({
            kpi: { totalJobs, activeJobs, totalApplications, hireRate, hiredCount, periodApps, periodJobs },
            activityData,
            statusBreakdown: statusAgg.map(s => ({ label: s._id, count: s.count })),
            topJobs: topJobsRaw.map(j => ({
                title:        j.jobData.title,
                applications: j.count,
                hireRate:     j.count > 0 ? `${((j.hired / j.count) * 100).toFixed(0)}%` : '0%',
                status:       j.jobData.status,
            })),
            funnel: { totalApplications, reviewed, shortlisted, interviewed, hired },
        });
    } catch (err) {
        console.error('getRecruiterAnalytics error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

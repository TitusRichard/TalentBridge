const Company = require('../model/companyModel');
const Job = require('../model/jobModel');

// ── Public: Get companies for user browsing ───────────────────────
exports.getUserCompanies = async (req, res) => {
    try {
        // Only Verified + Pending companies (not Suspended)
        const companyDocs = await Company.find({ status: { $ne: 'Suspended' } }).lean();

        // Aggregate open job counts + top skills per company name
        const jobAgg = await Job.aggregate([
            { $match: { status: 'Open' } },
            { $group: {
                _id: '$company',
                openJobs:   { $sum: 1 },
                skillLists: { $push: '$skills' },
                location:   { $first: '$location' },
                latestPost: { $max: '$postedAt' },
            }},
        ]);

        // Build look-up map: companyName (lower) -> enriched stats
        const jobMap = {};
        jobAgg.forEach((j) => {
            if (!j._id) return;
            const allSkills = j.skillLists.flat().filter(Boolean);
            const skillFreq = {};
            allSkills.forEach((s) => { skillFreq[s] = (skillFreq[s] || 0) + 1; });
            const topTags = Object.entries(skillFreq)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 3)
                .map(([s]) => s);
            jobMap[j._id.toLowerCase().trim()] = {
                openJobs: j.openJobs,
                tags: topTags,
                location: j.location,
                latestPost: j.latestPost,
            };
        });

        // Enrich company documents
        const enriched = companyDocs.map((c) => {
            const key = c.name.toLowerCase().trim();
            const stats = jobMap[key] || { openJobs: 0, tags: [], location: c.location };
            return {
                id: c._id,
                name: c.name,
                industry: c.industry || 'Technology',
                size: c.size || '—',
                location: c.location || stats.location || '—',
                description: c.description || '',
                website: c.website || '',
                openJobs: stats.openJobs,
                tags: stats.tags,
                featured: c.featured,
                founded: c.founded || null,
                status: c.status,
                createdAt: c.createdAt,
            };
        });

        // Also include job-derived companies (not in Company collection)
        const existingNames = new Set(companyDocs.map((c) => c.name.toLowerCase().trim()));
        const fromJobs = jobAgg
            .filter((j) => j._id && !existingNames.has(j._id.toLowerCase().trim()))
            .map((j) => {
                const key = j._id.toLowerCase().trim();
                const stats = jobMap[key] || { openJobs: 0, tags: [] };
                return {
                    id: null,
                    name: j._id,
                    industry: 'Technology',
                    size: '—',
                    location: j.location || '—',
                    description: '',
                    website: '',
                    openJobs: stats.openJobs,
                    tags: stats.tags,
                    featured: false,
                    founded: null,
                    status: 'Active',
                    createdAt: j.latestPost,
                };
            });

        res.status(200).json({
            message: 'Companies fetched successfully',
            companies: [...enriched, ...fromJobs],
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

// ── Public: Get single company by ID or name ──────────────────────
exports.getCompanyById = async (req, res) => {
    try {
        const { id } = req.params;
        let company = null;

        // Try MongoDB ObjectId first
        const mongoose = require('mongoose');
        if (mongoose.Types.ObjectId.isValid(id)) {
            company = await Company.findById(id).lean();
        }

        // Fallback: search by name (for job-derived companies where id = encoded name)
        if (!company) {
            const name = decodeURIComponent(id);
            company = await Company.findOne({ name: new RegExp(`^${name}$`, 'i') }).lean();
        }

        // Get open jobs for this company
        const companyName = company ? company.name : decodeURIComponent(id);
        const jobs = await Job.find({
            company: new RegExp(`^${companyName}$`, 'i'),
            status: 'Open',
        }).lean();

        const allSkills = jobs.flatMap((j) => j.skills || []);
        const skillFreq = {};
        allSkills.forEach((s) => { skillFreq[s] = (skillFreq[s] || 0) + 1; });
        const topSkills = Object.entries(skillFreq)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6)
            .map(([s]) => s);

        if (company) {
            return res.status(200).json({
                company: {
                    id: company._id,
                    name: company.name,
                    industry: company.industry || 'Technology',
                    size: company.size || '—',
                    location: company.location || '—',
                    description: company.description || '',
                    website: company.website || '',
                    featured: company.featured || false,
                    founded: company.founded || null,
                    status: company.status,
                    openJobs: jobs.length,
                    tags: topSkills,
                },
                jobs: jobs.map((j) => ({
                    id: j._id,
                    title: j.title,
                    location: j.location,
                    jobType: j.jobType,
                    salary: j.salary,
                    experienceLevel: j.experienceLevel,
                    skills: j.skills || [],
                    postedAt: j.postedAt,
                })),
            });
        }

        // Company only exists via jobs
        if (jobs.length > 0) {
            return res.status(200).json({
                company: {
                    id: null,
                    name: companyName,
                    industry: 'Technology',
                    size: '—',
                    location: jobs[0].location || '—',
                    description: '',
                    website: '',
                    featured: false,
                    founded: null,
                    status: 'Active',
                    openJobs: jobs.length,
                    tags: topSkills,
                },
                jobs: jobs.map((j) => ({
                    id: j._id,
                    title: j.title,
                    location: j.location,
                    jobType: j.jobType,
                    salary: j.salary,
                    experienceLevel: j.experienceLevel,
                    skills: j.skills || [],
                    postedAt: j.postedAt,
                })),
            });
        }

        return res.status(404).json({ message: 'Company not found' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

// ── Admin: Get all companies ──────────────────────────────────
// Merges Company collection + unique company names extracted from Job collection
exports.getAllCompanies = async (req, res) => {
    try {
        // 1. Get all Company documents
        const companyDocs = await Company.find()
            .populate('recruiter', 'name email')
            .lean();

        // 2. Aggregate distinct company names & job counts from Job collection
        const jobAgg = await Job.aggregate([
            { $group: {
                _id: '$company',
                jobCount:    { $sum: 1 },
                latestPost:  { $max: '$postedAt' },
                location:    { $first: '$location' },
                recruiter:   { $first: '$recruiter' },
            }},
            { $sort: { jobCount: -1 } },
        ]);

        // Build a lookup of company names that already exist as Company docs
        const existingNames = new Set(
            companyDocs.map((c) => c.name.toLowerCase().trim())
        );

        // 3. Build synthetic entries for companies only found in jobs
        const jobDerived = jobAgg
            .filter((j) => j._id && !existingNames.has(j._id.toLowerCase().trim()))
            .map((j) => ({
                _id: null,       // no Company doc
                name: j._id,
                industry: 'Technology',
                location: j.location || '',
                website: '',
                size: '',
                status: 'Pending',
                featured: false,
                jobCountFromJobs: j.jobCount,
                recruiter: null,
                createdAt: j.latestPost,
                fromJobs: true,  // flag so frontend knows
            }));

        // 4. Enrich Company docs with real job count from Job aggregation
        const jobCountMap = {};
        jobAgg.forEach((j) => { if (j._id) jobCountMap[j._id.toLowerCase().trim()] = j.jobCount; });

        const enrichedDocs = companyDocs.map((c) => ({
            ...c,
            jobCountFromJobs: jobCountMap[c.name.toLowerCase().trim()] || 0,
        }));

        const companies = [...enrichedDocs, ...jobDerived];
        res.status(200).json({ message: 'Companies fetched successfully', companies });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

// ── Admin: Create company ────────────────────────────────────────
exports.createCompany = async (req, res) => {
    try {
        const { name, industry, location, website, email, size, description } = req.body;
        const existing = await Company.findOne({ name });
        if (existing) return res.status(400).json({ message: "Company with this name already exists" });

        // Use admin as recruiter if no recruiter specified
        const company = new Company({
            name,
            industry: industry || "Technology",
            location: location || "",
            website: website || "",
            size: size || "1-10",
            description: description || "",
            recruiter: req.user.userId,
        });
        await company.save();
        res.status(201).json({ message: "Company created successfully", company });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// ── Admin: Update company ────────────────────────────────────────
exports.updateCompany = async (req, res) => {
    try {
        const { id } = req.params;
        const allowed = ['name', 'industry', 'location', 'website', 'size', 'description', 'status', 'featured'];
        const updates = {};
        allowed.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

        const company = await Company.findByIdAndUpdate(id, updates, { new: true });
        if (!company) return res.status(404).json({ message: "Company not found" });
        res.status(200).json({ message: "Company updated successfully", company });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// ── Admin: Update company status ─────────────────────────────────
exports.updateCompanyStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const allowed = ['Verified', 'Pending', 'Suspended'];
        if (!allowed.includes(status)) return res.status(400).json({ message: "Invalid status" });

        const company = await Company.findByIdAndUpdate(id, { status }, { new: true });
        if (!company) return res.status(404).json({ message: "Company not found" });
        res.status(200).json({ message: "Company status updated", company });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// ── Admin: Delete company ────────────────────────────────────────
exports.deleteCompany = async (req, res) => {
    try {
        const { id } = req.params;
        const company = await Company.findByIdAndDelete(id);
        if (!company) return res.status(404).json({ message: "Company not found" });
        res.status(200).json({ message: "Company deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

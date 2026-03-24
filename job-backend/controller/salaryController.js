const Job = require('../model/jobModel');

// ── Helpers ────────────────────────────────────────────────────────────────────

/** Parse salary strings like "$120k–$160k", "$80,000–$100,000", "15lakh-30lakh", "15L-30L" → avg number */
function parseSalary(str) {
    if (!str || ['N/A', 'Competitive', 'Not specified', ''].includes(str.trim())) return null;

    const s = str.trim().toLowerCase().replace(/\s/g, '');

    // ── Indian lakh / L format: "15lakh-30lakh", "15l-30l", "15.5lakh" ──
    const lakhRange = s.match(/^(\d+(?:\.\d+)?)(?:lakh|l)[-–\/](\d+(?:\.\d+)?)(?:lakh|l)$/);
    if (lakhRange) return ((parseFloat(lakhRange[1]) + parseFloat(lakhRange[2])) / 2) * 100000;
    const lakhSingle = s.match(/^(\d+(?:\.\d+)?)(?:lakh|l)$/);
    if (lakhSingle) return parseFloat(lakhSingle[1]) * 100000;

    // ── USD format: "$120k–$160k", "$80,000–$100,000" ──
    const cleaned = str.replace(/[\$,\s]/g, '').toLowerCase();
    const parts = cleaned.split(/[–\-\/]/);
    const nums = parts.map((p) => {
        const m = p.match(/^(\d+(?:\.\d+)?)(k)?$/i);
        if (!m) return null;
        return parseFloat(m[1]) * (m[2] ? 1000 : 1);
    }).filter((n) => n !== null && !isNaN(n) && n > 1000);
    if (!nums.length) return null;
    return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function avg(arr) {
    return arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0;
}

function getIndustry(title, skills = []) {
    const t = (title + ' ' + skills.join(' ')).toLowerCase();
    if (/design|ux|ui|figma|illustrat|motion|brand/i.test(t)) return 'Design';
    if (/market|seo|content|social media|campaign|copywr/i.test(t)) return 'Marketing';
    if (/financ|account|audit|banking|fintech|cfo|controller|budget/i.test(t)) return 'Finance';
    if (/nurse|doctor|medical|health|clinical|pharma|physician/i.test(t)) return 'Healthcare';
    if (/product manager|project manager|program manager|people ops|^hr |human resourc|talent acquis|scrum master/i.test(t)) return 'Management';
    return 'Technology';
}

function getIcon(title) {
    const t = (title || '').toLowerCase();
    if (/frontend|react|vue|angular|html|css/i.test(t)) return '💻';
    if (/backend|node|django|spring|rails|php/i.test(t)) return '⚙️';
    if (/fullstack|full.stack|full stack/i.test(t)) return '🖥️';
    if (/data sci|machine learn|\bml\b|\bai\b|artificial/i.test(t)) return '📊';
    if (/design|ux|\bui\b|figma/i.test(t)) return '🎨';
    if (/devops|cloud|infra|aws|kubernetes|docker|sre/i.test(t)) return '🔧';
    if (/product manager/i.test(t)) return '📋';
    if (/market/i.test(t)) return '📣';
    if (/financ|analyst/i.test(t)) return '💰';
    if (/nurse|health|medical/i.test(t)) return '🏥';
    if (/android|ios|mobile/i.test(t)) return '📱';
    if (/security|cyber/i.test(t)) return '🔒';
    if (/manager|director|lead|head/i.test(t)) return '👔';
    return '💼';
}

// ── GET /api/salary ────────────────────────────────────────────────────────────
exports.getSalaryData = async (req, res) => {
    try {
        const jobs = await Job.find().lean();
        const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;

        // Group by title
        const titleMap = {};
        jobs.forEach((job) => {
            const title = (job.title || '').trim();
            if (!title) return;

            if (!titleMap[title]) {
                titleMap[title] = {
                    title,
                    skills: [],
                    levels: { Entry: [], Mid: [], Senior: [], Director: [] },
                    recentCount: 0,
                    totalCount: 0,
                };
            }

            const parsed = parseSalary(job.salary);
            if (parsed) {
                // Normalise experienceLevel: Junior → Entry
                const rawLevel = job.experienceLevel || 'Mid';
                const level = rawLevel === 'Junior' ? 'Entry' : rawLevel;
                if (titleMap[title].levels[level]) {
                    titleMap[title].levels[level].push(parsed);
                }
            }

            if (Array.isArray(job.skills)) {
                titleMap[title].skills.push(...job.skills);
            }

            titleMap[title].totalCount++;
            if (job.postedAt && new Date(job.postedAt).getTime() > thirtyDaysAgo) {
                titleMap[title].recentCount++;
            }
        });

        // Overall avg across all parseable salaries (for trend calculation)
        const allParsed = jobs.map((j) => parseSalary(j.salary)).filter(Boolean);
        const overallAvg = allParsed.length ? avg(allParsed) : 90000;

        const roles = Object.values(titleMap)
            .map((t) => {
                // Top skills
                const skillFreq = {};
                t.skills.forEach((s) => { if (s) skillFreq[s] = (skillFreq[s] || 0) + 1; });
                const topSkills = Object.entries(skillFreq)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 3)
                    .map(([s]) => s);

                // Salary per level
                const entryAvg  = avg(t.levels.Entry);
                const midAvg    = avg(t.levels.Mid);
                const seniorAvg = avg(t.levels.Senior);
                const dirAvg    = avg(t.levels.Director);

                // Fallback estimation when some levels have no data
                const allVals = [
                    ...t.levels.Entry, ...t.levels.Mid,
                    ...t.levels.Senior, ...t.levels.Director,
                ].filter(Boolean);
                const roleAvg = avg(allVals) || 0;

                const entry  = entryAvg  || (roleAvg ? Math.round(roleAvg * 0.75)  : 0);
                const mid    = midAvg    || roleAvg;
                const senior = seniorAvg || (roleAvg ? Math.round(roleAvg * 1.35)  : 0);
                const lead   = dirAvg    || (roleAvg ? Math.round(roleAvg * 1.65)  : 0);

                if (!mid) return null; // skip roles with no usable salary data

                // Trend % vs overall average
                const trendPct = Math.round(((mid - overallAvg) / overallAvg) * 100);
                const trend = (trendPct >= 0 ? '+' : '') + trendPct + '%';
                const trending = t.recentCount > 0;

                return {
                    id: t.title,
                    title: t.title,
                    industry: getIndustry(t.title, topSkills),
                    entry,
                    mid,
                    senior,
                    lead,
                    trend,
                    trending,
                    icon: getIcon(t.title),
                    skills: topSkills,
                    count: t.totalCount,
                };
            })
            .filter(Boolean)
            .sort((a, b) => b.mid - a.mid);

        // Summary overview
        const allMids = roles.map((r) => r.mid).filter(Boolean);
        const indCounts = {};
        const indSalaries = {};
        roles.forEach((r) => {
            indCounts[r.industry] = (indCounts[r.industry] || 0) + 1;
            if (!indSalaries[r.industry]) indSalaries[r.industry] = [];
            if (r.mid) indSalaries[r.industry].push(r.mid);
        });
        const topIndustry = Object.entries(indCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Technology';
        const topIndustryAvg = avg(indSalaries[topIndustry] || []);

        // Tech vs non-tech comparison
        const techRoles = roles.filter((r) => r.industry === 'Technology');
        const nonTechRoles = roles.filter((r) => r.industry !== 'Technology');
        const techAvgSalary = avg(techRoles.map((r) => r.mid).filter(Boolean));
        const nonTechAvgSalary = avg(nonTechRoles.map((r) => r.mid).filter(Boolean));
        const techMultiplier = nonTechAvgSalary > 0
            ? (techAvgSalary / nonTechAvgSalary).toFixed(1)
            : null;

        // Jobs that actually have salary data
        const jobsWithSalary = jobs.filter((j) => parseSalary(j.salary) !== null).length;

        // Highest single salary across all lead values
        const maxLead = roles.reduce((m, r) => Math.max(m, r.lead || 0), 0);

        res.status(200).json({
            roles,
            overview: {
                totalRoles: roles.length,
                totalJobs: jobs.length,
                jobsWithSalary,
                avgSalary: avg(allMids),
                topIndustry,
                topIndustryAvg,
                techAvgSalary,
                nonTechAvgSalary,
                techMultiplier,
                topRole: roles[0]?.title || null,
                topRoleSalary: roles[0]?.mid || null,
                maxLead,
            },
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error });
    }
};

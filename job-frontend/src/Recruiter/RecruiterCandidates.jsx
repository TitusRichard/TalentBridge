import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getRecruiterApplicationsAPI } from "../services/allAPIs";

// ── Sidebar ────────────────────────────────────────────────────────
const SIDEBAR_ITEMS = [
  { icon: "📊", label: "Dashboard",    path: "/recruiter"                },
  { icon: "💼", label: "My Jobs",      path: "/recruiter/jobs"           },
  { icon: "📋", label: "Applications", path: "/recruiter/applications"   },
  { icon: "👤", label: "Candidates",   path: "/recruiter/candidates"     },
  { icon: "📅", label: "Interviews",   path: "/recruiter/interviews"     },
  { icon: "💬", label: "Messages",     path: "/recruiter/messages", badge: 4 },
  { icon: "📈", label: "Analytics",    path: "/recruiter/analytics"      },
  { icon: "⚙️", label: "Settings",     path: "/recruiter/settings"       },
];

// ── Mock Data ──────────────────────────────────────────────────────
const INITIAL_CANDIDATES = [
  { id: 1,  name: "Aisha Patel",      avatar: "AP", avatarColor: "bg-[#14B8A6]", email: "aisha@email.com",   phone: "+1 650 555 0103", location: "Remote",              title: "Senior Data Scientist",          exp: "6 yrs",  salary: "$140k–$160k", availability: "2 weeks",  skills: ["Python", "ML", "TensorFlow", "SQL", "AWS"],      education: "PhD Data Science, Stanford",     source: "Referral",  status: "Active",    lastContact: "Feb 22, 2026",  score: 95, stage: "Interview",   applied: ["Data Scientist"],         saved: true,  notes: "Top candidate. Interview scheduled for Feb 24.",  linkedin: "#", portfolio: "#" },
  { id: 2,  name: "Carlos Reyes",     avatar: "CR", avatarColor: "bg-[#8B5CF6]", email: "carlos@email.com",  phone: "+1 415 555 0107", location: "San Francisco, CA",   title: "Staff Frontend Engineer",        exp: "6 yrs",  salary: "$150k–$170k", availability: "1 month",  skills: ["React", "TypeScript", "GraphQL", "Node.js"],     education: "BS CS, UC Berkeley",             source: "Referral",  status: "Active",    lastContact: "Feb 20, 2026",  score: 90, stage: "Interview",   applied: ["Senior Frontend Developer"],  saved: true,  notes: "Strong communicator. Phone screen done.",         linkedin: "#", portfolio: "#" },
  { id: 3,  name: "David Kim",        avatar: "DK", avatarColor: "bg-[#1E3A5F]", email: "david@email.com",   phone: "+1 206 555 0111", location: "Seattle, WA",         title: "Principal ML Engineer",          exp: "7 yrs",  salary: "$160k–$185k", availability: "Immediate",skills: ["PyTorch", "LLMs", "MLOps", "Kubernetes"],        education: "PhD ML, Carnegie Mellon",        source: "LinkedIn",  status: "Active",    lastContact: "Feb 18, 2026",  score: 93, stage: "Shortlisted", applied: ["Data Scientist"],         saved: true,  notes: "Exceptional ML background.",                      linkedin: "#", portfolio: "#" },
  { id: 4,  name: "Nina Suzuki",      avatar: "NS", avatarColor: "bg-[#F59E0B]", email: "nina@email.com",    phone: "+1 617 555 0108", location: "Boston, MA",          title: "Group Product Manager",          exp: "5 yrs",  salary: "$130k–$150k", availability: "1 month",  skills: ["Roadmapping", "Agile", "SQL", "Figma"],          education: "MBA, MIT Sloan",                 source: "LinkedIn",  status: "Active",    lastContact: "Feb 20, 2026",  score: 85, stage: "Shortlisted", applied: ["Product Manager"],        saved: true,  notes: "Impressive B2B background.",                      linkedin: "#", portfolio: "#" },
  { id: 5,  name: "Priya Nair",       avatar: "PN", avatarColor: "bg-[#10B981]", email: "priya@email.com",   phone: "+1 650 555 0110", location: "Remote",              title: "Lead UX Designer",               exp: "5 yrs",  salary: "$120k–$140k", availability: "2 weeks",  skills: ["Figma", "Prototyping", "User Research", "CSS"],  education: "MFA Graphic Design, RCA",        source: "Referral",  status: "Offer",     lastContact: "Feb 18, 2026",  score: 88, stage: "Offer",       applied: ["UX Designer"],            saved: false, notes: "Offer extended. Awaiting response by Feb 25.",    linkedin: "#", portfolio: "#" },
  { id: 6,  name: "Sarah Johnson",    avatar: "SJ", avatarColor: "bg-[#635BFF]", email: "sarah@email.com",   phone: "+1 415 555 0101", location: "San Francisco, CA",   title: "Senior Frontend Engineer",       exp: "5 yrs",  salary: "$130k–$150k", availability: "Immediate",skills: ["React", "Vue.js", "CSS", "Webpack", "Jest"],     education: "BS Computer Science, MIT",       source: "LinkedIn",  status: "Active",    lastContact: "Feb 23, 2026",  score: 92, stage: "Shortlisted", applied: ["Senior Frontend Developer"],  saved: true,  notes: "Strong portfolio, great culture fit.",            linkedin: "#", portfolio: "#" },
  { id: 7,  name: "Ethan Brooks",     avatar: "EB", avatarColor: "bg-[#7C3AED]", email: "ethan@email.com",   phone: "+1 415 555 0113", location: "Remote",              title: "Senior Backend Engineer",        exp: "5 yrs",  salary: "$130k–$145k", availability: "Immediate",skills: ["Node.js", "PostgreSQL", "Redis", "Docker"],      education: "BS CS, Georgia Tech",            source: "Direct",    status: "Active",    lastContact: "Feb 23, 2026",  score: 87, stage: "Interview",   applied: ["Backend Engineer (Node.js)"], saved: false, notes: "",                                                linkedin: "#", portfolio: "#" },
  { id: 8,  name: "Marcus Lee",       avatar: "ML", avatarColor: "bg-[#FF5A5F]", email: "marcus@email.com",  phone: "+1 212 555 0102", location: "New York, NY",        title: "Product Manager",                exp: "4 yrs",  salary: "$110k–$130k", availability: "1 month",  skills: ["Product Strategy", "Analytics", "Jira", "SQL"],  education: "MBA, Wharton",                   source: "Indeed",    status: "Active",    lastContact: "Feb 23, 2026",  score: 88, stage: "Reviewing",   applied: ["Product Manager"],        saved: false, notes: "",                                                linkedin: "#", portfolio: "#" },
  { id: 9,  name: "Lily Chen",        avatar: "LC", avatarColor: "bg-[#5E6AD2]", email: "lily@email.com",    phone: "+1 206 555 0105", location: "Seattle, WA",         title: "Frontend Engineer",              exp: "4 yrs",  salary: "$115k–$135k", availability: "2 weeks",  skills: ["React", "TypeScript", "Storybook", "CSS"],       education: "BS Software Engineering, UW",    source: "Direct",    status: "Active",    lastContact: "Feb 21, 2026",  score: 84, stage: "Reviewing",   applied: ["Senior Frontend Developer"],  saved: false, notes: "",                                                linkedin: "#", portfolio: "#" },
  { id: 10, name: "Ben Wallace",      avatar: "BW", avatarColor: "bg-[#EF4444]", email: "ben@email.com",     phone: "+1 512 555 0109", location: "Austin, TX",          title: "DevOps Engineer",                exp: "4 yrs",  salary: "$120k–$140k", availability: "1 month",  skills: ["Kubernetes", "Terraform", "AWS", "CI/CD"],       education: "BS Computer Engineering, UT",    source: "Indeed",    status: "Active",    lastContact: "Feb 19, 2026",  score: 76, stage: "Reviewing",   applied: ["DevOps Engineer"],        saved: false, notes: "",                                                linkedin: "#", portfolio: "#" },
  { id: 11, name: "Mia Thompson",     avatar: "MT", avatarColor: "bg-[#0284C7]", email: "mia@email.com",     phone: "+1 718 555 0114", location: "New York, NY",        title: "Mid Frontend Engineer",          exp: "4 yrs",  salary: "$110k–$130k", availability: "2 weeks",  skills: ["React", "JavaScript", "HTML/CSS"],               education: "BS CS, NYU",                     source: "LinkedIn",  status: "Active",    lastContact: "Feb 23, 2026",  score: 81, stage: "Applied",     applied: ["Senior Frontend Developer"],  saved: false, notes: "",                                                linkedin: "#", portfolio: "#" },
  { id: 12, name: "James Rivera",     avatar: "JR", avatarColor: "bg-[#0ea5e9]", email: "james@email.com",   phone: "+1 312 555 0106", location: "Chicago, IL",         title: "UX Designer",                    exp: "2 yrs",  salary: "$80k–$95k",   availability: "Immediate",skills: ["Figma", "User Research", "Wireframing"],         education: "BFA Interaction Design, SAIC",   source: "Indeed",    status: "Active",    lastContact: "Feb 21, 2026",  score: 71, stage: "Applied",     applied: ["UX Designer"],            saved: false, notes: "",                                                linkedin: "#", portfolio: "#" },
];

const ALL_SKILLS = ["React", "TypeScript", "Python", "Node.js", "SQL", "AWS", "Figma", "ML", "TensorFlow", "GraphQL", "Docker", "Kubernetes"];
const ALL_EXP    = ["All Experience", "0–2 years", "3–5 years", "6+ years"];
const ALL_AVAIL  = ["All Availability", "Immediate", "2 weeks", "1 month"];
const ALL_SCORE  = ["All Scores", "90–100 (Excellent)", "75–89 (Good)", "60–74 (Fair)"];
const SORT_OPT   = ["Highest Score", "Newest", "Name A–Z", "Experience"];

// ── Real-data helpers ─────────────────────────────────────────────
const CAND_COLORS = [
  "bg-[#635BFF]","bg-[#FF5A5F]","bg-[#14B8A6]","bg-[#F24E1E]","bg-[#5E6AD2]",
  "bg-[#0ea5e9]","bg-[#8B5CF6]","bg-[#F59E0B]","bg-[#EF4444]","bg-[#10B981]",
  "bg-[#1E3A5F]","bg-[#F43F5E]","bg-[#7C3AED]","bg-[#0284C7]",
];
const STAGE_PRIORITY = ["Applied", "Reviewing", "Shortlisted", "Interview", "Offer", "Hired", "Rejected"];
const STATUS_TO_STAGE = {
  Pending: "Applied", Reviewed: "Reviewing", Shortlisted: "Shortlisted",
  Interviewed: "Interview", Offered: "Offer", Rejected: "Rejected", Withdrawn: "Applied",
};
function bestStage(a, b) {
  return STAGE_PRIORITY.indexOf(a) >= STAGE_PRIORITY.indexOf(b) ? a : b;
}
function buildCandidates(applications) {
  const byId = {};
  applications.forEach((app) => {
    const pid  = (app.applicant?._id || app.applicant || "").toString();
    const name = app.applicant?.name || "Unknown";
    if (!byId[pid]) {
      byId[pid] = {
        id:          pid,
        name,
        avatar:      name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2),
        avatarColor: CAND_COLORS[(name.charCodeAt(0) || 65) % CAND_COLORS.length],
        email:       app.applicant?.email   || "",
        phone:       app.applicant?.phone   || "",
        location:    app.applicant?.address || "",
        title:       "",
        exp:         "0 yrs",
        salary:      "",
        availability: "",
        skills:      [],
        education:   "",
        source:      "Direct",
        status:      "Active",
        lastContact: app.appliedAt
          ? new Date(app.appliedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
          : "",
        score:       80,
        stage:       STATUS_TO_STAGE[app.status] || "Applied",
        applied:     [],
        saved:       false,
        notes:       app.notes || "",
        linkedin:    "",
        portfolio:   "",
      };
    }
    byId[pid].applied.push(app.job?.title || "Unknown");
    byId[pid].stage = bestStage(byId[pid].stage, STATUS_TO_STAGE[app.status] || "Applied");
  });
  return Object.values(byId);
}

// ── Helpers ────────────────────────────────────────────────────────
const STAGE_STYLES = {
  Applied:     "bg-[#F4F6F9] text-[#6B7C93] border border-[#D8E2EE]",
  Reviewing:   "bg-[#EBF4FF] text-[#2E86DE] border border-[#2E86DE]/20",
  Shortlisted: "bg-purple-50 text-purple-600 border border-purple-200",
  Interview:   "bg-amber-50 text-amber-600 border border-amber-200",
  Offer:       "bg-emerald-50 text-emerald-700 border border-emerald-200",
  Hired:       "bg-[#1E3A5F] text-white border border-[#1E3A5F]",
};

const StageBadge = ({ stage }) => (
  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${STAGE_STYLES[stage] || STAGE_STYLES.Applied}`}>{stage}</span>
);

const ScoreBar = ({ score }) => {
  const color = score >= 90 ? "bg-emerald-400" : score >= 75 ? "bg-[#2E86DE]" : score >= 60 ? "bg-amber-400" : "bg-red-400";
  const text  = score >= 90 ? "text-emerald-600" : score >= 75 ? "text-[#2E86DE]" : score >= 60 ? "text-amber-600" : "text-red-500";
  return (
    <div className="flex items-center gap-2">
      <div className="w-14 h-1.5 bg-[#F4F6F9] rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full`} style={{ width: `${score}%` }} />
      </div>
      <span className={`text-xs font-bold ${text}`}>{score}</span>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════
const RecruiterCandidates = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeNav,   setActiveNav]   = useState("Candidates");
  const [notifOpen,   setNotifOpen]   = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [toast,       setToast]       = useState(null);

  const recruiterUser = JSON.parse(sessionStorage.getItem("user") || "null");
  const userName  = recruiterUser?.name || "Recruiter";
  const userInitials = userName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/");
  };

  const [candidates,    setCandidates]    = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [search,        setSearch]        = useState("");
  const [filterSkills,  setFilterSkills]  = useState([]);
  const [filterExp,     setFilterExp]     = useState("All Experience");
  const [filterAvail,   setFilterAvail]   = useState("All Availability");
  const [filterScore,   setFilterScore]   = useState("All Scores");
  const [sortBy,        setSortBy]        = useState("Highest Score");
  const [viewMode,      setViewMode]      = useState("grid"); // "grid" | "list"
  const [savedOnly,     setSavedOnly]     = useState(false);

  const [detailCand,    setDetailCand]    = useState(null);
  const [noteModal,     setNoteModal]     = useState(null);
  const [noteText,      setNoteText]      = useState("");
  const [stageModal,    setStageModal]    = useState(null);
  const [skillSearch,   setSkillSearch]   = useState("");

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    getRecruiterApplicationsAPI()
      .then((res) => {
        if (res?.data?.applications) setCandidates(buildCandidates(res.data.applications));
      })
      .catch(() => showToast("Failed to load candidates.", "error"))
      .finally(() => setLoading(false));
  }, []);

  const toggleSaved = (id) => {
    setCandidates((prev) => prev.map((c) => c.id === id ? { ...c, saved: !c.saved } : c));
    if (detailCand?.id === id) setDetailCand((d) => ({ ...d, saved: !d.saved }));
  };

  const toggleSkillFilter = (skill) => {
    setFilterSkills((prev) => prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]);
  };

  const scoreInRange = (score, filter) => {
    if (filter === "All Scores")          return true;
    if (filter === "90–100 (Excellent)")  return score >= 90;
    if (filter === "75–89 (Good)")        return score >= 75 && score < 90;
    if (filter === "60–74 (Fair)")        return score >= 60 && score < 75;
    return true;
  };

  const expInRange = (exp, filter) => {
    const years = parseInt(exp);
    if (filter === "All Experience") return true;
    if (filter === "0–2 years")      return years <= 2;
    if (filter === "3–5 years")      return years >= 3 && years <= 5;
    if (filter === "6+ years")       return years >= 6;
    return true;
  };

  const filtered = candidates
    .filter((c) => {
      const q = search.toLowerCase();
      const matchQ = !q || c.name.toLowerCase().includes(q) || c.title.toLowerCase().includes(q) || c.location.toLowerCase().includes(q) || c.skills.some((s) => s.toLowerCase().includes(q));
      const matchSkills = filterSkills.length === 0 || filterSkills.every((s) => c.skills.includes(s));
      return matchQ && matchSkills
        && expInRange(c.exp, filterExp)
        && (filterAvail === "All Availability" || c.availability === filterAvail)
        && scoreInRange(c.score, filterScore)
        && (!savedOnly || c.saved);
    })
    .sort((a, b) => {
      if (sortBy === "Highest Score") return b.score - a.score;
      if (sortBy === "Newest")        return b.id - a.id;
      if (sortBy === "Name A–Z")      return a.name.localeCompare(b.name);
      if (sortBy === "Experience")    return parseInt(b.exp) - parseInt(a.exp);
      return 0;
    });

  const savedCount = candidates.filter((c) => c.saved).length;

  const saveNote = () => {
    setCandidates((prev) => prev.map((c) => c.id === noteModal.id ? { ...c, notes: noteText } : c));
    if (detailCand?.id === noteModal.id) setDetailCand((d) => ({ ...d, notes: noteText }));
    setNoteModal(null);
    showToast("Note saved.");
  };

  const changeStage = (cand, stage) => {
    setCandidates((prev) => prev.map((c) => c.id === cand.id ? { ...c, stage } : c));
    if (detailCand?.id === cand.id) setDetailCand((d) => ({ ...d, stage }));
    setStageModal(null);
    showToast(`${cand.name} moved to ${stage}.`);
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] font-sans text-[#1E3A5F] flex">

      {/* ══ SIDEBAR ══════════════════════════════════════════════════ */}
      <aside className={`${sidebarOpen ? "w-56" : "w-16"} bg-linear-to-b from-[#1E3A5F] to-[#0f2240] shrink-0 flex flex-col transition-all duration-300 z-20 min-h-screen`}>
        <div className="h-16 flex items-center px-4 border-b border-white/10 gap-3 overflow-hidden">
          <div className="w-8 h-8 bg-[#2E86DE] rounded-lg flex items-center justify-center shrink-0">
            <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
              <path d="M20 6h-2.18c.07-.44.18-.88.18-1.35C18 2.99 16.54 1.5 14.72 1.5c-1.22 0-2.3.72-2.97 1.8L12 4.35l-.75-1.05C10.58 2.22 9.5 1.5 8.28 1.5 6.46 1.5 5 2.99 5 4.65c0 .47.11.91.18 1.35H3c-1.1 0-2 .9-2 2v13c0 1.1.9 2 2 2h17c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z" />
            </svg>
          </div>
          {sidebarOpen && <span className="text-white font-bold text-sm tracking-wide whitespace-nowrap">TalentBridge</span>}
        </div>

        {sidebarOpen && (
          <div className="mx-3 mt-4 mb-2 px-3 py-2 bg-white/10 rounded-xl">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-[#2E86DE] rounded-md flex items-center justify-center text-white text-xs font-bold shrink-0">S</div>
              <div className="min-w-0">
                <div className="text-white text-[11px] font-semibold truncate">Stripe Inc.</div>
                <div className="text-white/40 text-[9px]">Recruiter Portal</div>
              </div>
            </div>
          </div>
        )}

        <nav className="flex-1 py-3 space-y-1 px-2">
          {SIDEBAR_ITEMS.map(({ icon, label, badge, path }) => (
            <button key={label} onClick={() => navigate(path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150
                ${activeNav === label ? "bg-[#2E86DE] text-white shadow-lg shadow-[#2E86DE]/30" : "text-white/50 hover:bg-white/10 hover:text-white"}`}>
              <span className="text-base shrink-0">{icon}</span>
              {sidebarOpen && <span className="text-sm font-medium whitespace-nowrap flex-1 text-left">{label}</span>}
              {sidebarOpen && badge && (
                <span className="w-5 h-5 bg-white/20 text-white text-[9px] font-bold rounded-full flex items-center justify-center shrink-0">{badge}</span>
              )}
            </button>
          ))}
        </nav>

        <div className={`p-3 border-t border-white/10 ${sidebarOpen ? "flex items-center gap-3" : "flex justify-center"}`}>
          <div className="w-8 h-8 bg-[#2E86DE] rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">RC</div>
          {sidebarOpen && (
            <div className="min-w-0">
              <div className="text-white text-xs font-semibold truncate">Rachel Chen</div>
              <div className="text-white/40 text-[10px] truncate">Senior Recruiter</div>
            </div>
          )}
        </div>
      </aside>

      {/* ══ MAIN ═════════════════════════════════════════════════════ */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* ── Top Bar ── */}
        <header className="h-16 bg-white border-b border-[#D8E2EE] flex items-center justify-between px-6 sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-[#6B7C93] hover:text-[#1E3A5F] transition-colors">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-[#6B7C93]">Recruiter</span>
              <svg className="w-3.5 h-3.5 text-[#D8E2EE]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>
              <span className="font-semibold text-[#1E3A5F]">Candidates</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 bg-[#F4F6F9] border border-[#D8E2EE] rounded-xl px-3 py-2 w-56">
              <svg className="w-4 h-4 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input value={search} onChange={(e) => setSearch(e.target.value)} type="text" placeholder="Search candidates…" className="bg-transparent outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] w-full" />
            </div>
            <button onClick={() => showToast("Talent pool exported.")}
              className="flex items-center gap-2 bg-[#1E3A5F] hover:bg-[#162d4a] text-white text-sm font-semibold px-4 py-2 rounded-xl transition-all shadow-md hover:-translate-y-0.5">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Export
            </button>
            <div className="relative">
              <button onClick={() => setNotifOpen(!notifOpen)} className="relative w-9 h-9 flex items-center justify-center rounded-xl border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] transition-all">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#2E86DE] text-white text-[9px] font-bold rounded-full flex items-center justify-center">4</span>
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-12 w-72 bg-white border border-[#D8E2EE] rounded-2xl shadow-xl shadow-black/10 z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#D8E2EE] flex items-center justify-between">
                    <span className="text-sm font-bold text-[#1E3A5F]">Notifications</span>
                    <span className="text-xs text-[#2E86DE] font-medium cursor-pointer hover:underline">Mark all read</span>
                  </div>
                  {[
                    { icon: "👤", text: "3 new candidates matched your search",   time: "10m ago", color: "bg-purple-50"   },
                    { icon: "💾", text: "Aisha Patel profile updated",             time: "1h ago",  color: "bg-[#EBF4FF]"  },
                    { icon: "📅", text: "Interview with Carlos Reyes — Feb 24",    time: "2h ago",  color: "bg-emerald-50" },
                    { icon: "✉️",  text: "Message from David Kim",                  time: "3h ago",  color: "bg-amber-50"   },
                  ].map((n, i) => (
                    <div key={i} className="px-4 py-3 flex items-start gap-3 hover:bg-[#F4F6F9] cursor-pointer border-b border-[#F4F6F9] last:border-0">
                      <div className={`w-8 h-8 ${n.color} rounded-lg flex items-center justify-center shrink-0 text-sm`}>{n.icon}</div>
                      <div>
                        <p className="text-xs text-[#1E3A5F] leading-snug">{n.text}</p>
                        <p className="text-[10px] text-[#6B7C93] mt-0.5">{n.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {/* Profile dropdown */}
            <div className="relative">
              <button
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className="w-9 h-9 bg-[#2E86DE] rounded-xl flex items-center justify-center text-white text-xs font-bold cursor-pointer hover:bg-[#1a6cbf] transition-colors"
              >
                {userInitials}
              </button>
              {profileMenuOpen && (
                <div className="absolute right-0 top-12 w-48 bg-white rounded-xl border border-[#D8E2EE] shadow-lg shadow-black/10 py-1 z-50">
                  <div className="px-4 py-2.5 border-b border-[#D8E2EE]">
                    <p className="text-xs font-semibold text-[#1E3A5F] truncate">{userName}</p>
                    <p className="text-[10px] text-[#6B7C93] truncate">Recruiter</p>
                  </div>
                  <button
                    onClick={() => { setProfileMenuOpen(false); navigate("/recruiter/settings"); }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#1E3A5F] hover:bg-[#F4F6F9] transition-colors"
                  >
                    <svg className="w-4 h-4 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                    </svg>
                    My Profile
                  </button>
                  <div className="border-t border-[#D8E2EE] my-1" />
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
                    </svg>
                    Log Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ── Content ── */}
        <main className="flex-1 p-6 overflow-y-auto">

          {/* Toast */}
          {toast && (
            <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-semibold transition-all duration-300 ${toast.type === "error" ? "bg-red-500 text-white" : "bg-emerald-500 text-white"}`}>
              {toast.type === "error" ? "✕" : "✓"} {toast.msg}
            </div>
          )}

          {/* Page header */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-[#1E3A5F]">Talent Pool</h1>
              <p className="text-[#6B7C93] text-sm mt-0.5">Browse and manage your candidate database.</p>
            </div>
          </div>

          {/* ── Stats row ── */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[
              { label: "Total Candidates", value: candidates.length,                                                icon: "👤", color: "text-[#2E86DE]",   bg: "bg-[#EBF4FF]"   },
              { label: "Saved Shortlist",  value: savedCount,                                                       icon: "💾", color: "text-purple-600",  bg: "bg-purple-50"   },
              { label: "In Interview",     value: candidates.filter((c) => c.stage === "Interview").length,         icon: "📅", color: "text-amber-600",   bg: "bg-amber-50"    },
              { label: "Offers Extended",  value: candidates.filter((c) => c.stage === "Offer" || c.stage === "Hired").length, icon: "🎯", color: "text-emerald-600", bg: "bg-emerald-50" },
            ].map(({ label, value, icon, color, bg }) => (
              <div key={label} className="bg-white rounded-2xl border border-[#D8E2EE] p-5 flex items-center gap-4">
                <div className={`w-11 h-11 ${bg} rounded-xl flex items-center justify-center text-xl shrink-0`}>{icon}</div>
                <div>
                  <div className={`text-2xl font-bold ${color}`}>{value}</div>
                  <div className="text-xs text-[#6B7C93]">{label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* ── Skill Filter Pills ── */}
          <div className="bg-white rounded-2xl border border-[#D8E2EE] p-4 mb-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-[#1E3A5F]">Filter by Skill</span>
              {filterSkills.length > 0 && (
                <button onClick={() => setFilterSkills([])} className="text-[10px] text-[#2E86DE] font-semibold hover:underline">Clear all</button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {ALL_SKILLS.map((skill) => (
                <button key={skill} onClick={() => toggleSkillFilter(skill)}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-xl transition-all border
                    ${filterSkills.includes(skill)
                      ? "bg-[#2E86DE] text-white border-[#2E86DE] shadow-sm"
                      : "bg-[#F4F6F9] text-[#6B7C93] border-transparent hover:border-[#D8E2EE] hover:text-[#1E3A5F]"}`}>
                  {skill}
                </button>
              ))}
            </div>
          </div>

          {/* ── Filter bar ── */}
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="flex md:hidden items-center gap-2 bg-white border border-[#D8E2EE] rounded-xl px-3 py-2 flex-1 min-w-48">
              <svg className="w-4 h-4 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input value={search} onChange={(e) => setSearch(e.target.value)} type="text" placeholder="Search…" className="bg-transparent outline-none text-sm w-full" />
            </div>

            <select value={filterExp} onChange={(e) => setFilterExp(e.target.value)}
              className="bg-white border border-[#D8E2EE] rounded-xl px-3 py-2 text-sm text-[#1E3A5F] outline-none cursor-pointer">
              {ALL_EXP.map((e) => <option key={e}>{e}</option>)}
            </select>

            <select value={filterAvail} onChange={(e) => setFilterAvail(e.target.value)}
              className="bg-white border border-[#D8E2EE] rounded-xl px-3 py-2 text-sm text-[#1E3A5F] outline-none cursor-pointer">
              {ALL_AVAIL.map((a) => <option key={a}>{a}</option>)}
            </select>

            <select value={filterScore} onChange={(e) => setFilterScore(e.target.value)}
              className="bg-white border border-[#D8E2EE] rounded-xl px-3 py-2 text-sm text-[#1E3A5F] outline-none cursor-pointer">
              {ALL_SCORE.map((s) => <option key={s}>{s}</option>)}
            </select>

            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}
              className="bg-white border border-[#D8E2EE] rounded-xl px-3 py-2 text-sm text-[#1E3A5F] outline-none cursor-pointer">
              {SORT_OPT.map((s) => <option key={s}>{s}</option>)}
            </select>

            <button onClick={() => setSavedOnly(!savedOnly)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-all border
                ${savedOnly ? "bg-[#2E86DE] text-white border-[#2E86DE] shadow-sm" : "bg-white text-[#6B7C93] border-[#D8E2EE] hover:text-[#1E3A5F]"}`}>
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill={savedOnly ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
              </svg>
              Saved ({savedCount})
            </button>

            {/* View toggle */}
            <div className="ml-auto flex items-center gap-1 bg-white border border-[#D8E2EE] rounded-xl p-1">
              {[
                { mode: "grid", icon: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></> },
                { mode: "list", icon: <><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></> },
              ].map(({ mode, icon }) => (
                <button key={mode} onClick={() => setViewMode(mode)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${viewMode === mode ? "bg-[#2E86DE] text-white shadow-sm" : "text-[#6B7C93] hover:text-[#1E3A5F]"}`}>
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{icon}</svg>
                </button>
              ))}
            </div>

            <span className="text-xs text-[#6B7C93]">{filtered.length} candidate{filtered.length !== 1 ? "s" : ""}</span>
          </div>

          {/* ── Grid / List + Detail Panel ── */}
          <div className={`flex gap-5 ${detailCand ? "xl:flex-row" : ""}`}>

            {/* ── GRID VIEW ── */}
            {viewMode === "grid" && (
              <div className={`grid gap-4 flex-1 min-w-0 ${detailCand ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1 md:grid-cols-2 xl:grid-cols-3"}`}>
                {loading ? (
                  <div className="col-span-full bg-white rounded-2xl border border-[#D8E2EE] py-20 flex items-center justify-center gap-3 text-sm text-[#6B7C93]">
                    <div className="w-5 h-5 border-2 border-[#2E86DE] border-t-transparent rounded-full animate-spin"></div>
                    Loading candidates…
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="col-span-full bg-white rounded-2xl border border-[#D8E2EE] py-20 text-center text-sm text-[#6B7C93]">No candidates match your filters.</div>
                ) : filtered.map((c) => (
                  <div key={c.id} onClick={() => setDetailCand(detailCand?.id === c.id ? null : c)}
                    className={`bg-white rounded-2xl border cursor-pointer group transition-all hover:shadow-md hover:-translate-y-0.5 ${detailCand?.id === c.id ? "border-[#2E86DE] shadow-md" : "border-[#D8E2EE]"}`}>
                    <div className="p-5">
                      {/* Header */}
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-11 h-11 ${c.avatarColor} rounded-full flex items-center justify-center text-white font-bold shrink-0`}>{c.avatar}</div>
                          <div>
                            <div className="font-bold text-[#1E3A5F] text-sm">{c.name}</div>
                            <div className="text-[11px] text-[#6B7C93]">{c.title}</div>
                          </div>
                        </div>
                        <button onClick={(e) => { e.stopPropagation(); toggleSaved(c.id); }}
                          className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all border shrink-0 ${c.saved ? "bg-[#2E86DE] text-white border-[#2E86DE]" : "bg-[#F4F6F9] text-[#aab8cb] border-transparent hover:border-[#D8E2EE] hover:text-[#2E86DE]"}`}>
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill={c.saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                          </svg>
                        </button>
                      </div>

                      {/* Score + Stage */}
                      <div className="flex items-center justify-between mb-3">
                        <ScoreBar score={c.score} />
                        <StageBadge stage={c.stage} />
                      </div>

                      {/* Details grid */}
                      <div className="grid grid-cols-2 gap-2 mb-4 text-[11px] text-[#6B7C93]">
                        <div className="flex items-center gap-1.5 truncate">
                          <span>📍</span><span className="truncate">{c.location}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span>💼</span><span>{c.exp} exp</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span>⏱</span><span>{c.availability}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span>💰</span><span className="truncate">{c.salary}</span>
                        </div>
                      </div>

                      {/* Skills */}
                      <div className="flex flex-wrap gap-1.5">
                        {c.skills.slice(0, 4).map((s) => (
                          <span key={s} className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg transition-all
                            ${filterSkills.includes(s) ? "bg-[#2E86DE] text-white" : "bg-[#F4F6F9] text-[#6B7C93]"}`}>{s}</span>
                        ))}
                        {c.skills.length > 4 && <span className="text-[10px] text-[#aab8cb]">+{c.skills.length - 4}</span>}
                      </div>
                    </div>

                    {/* Footer actions */}
                    <div className="px-5 pb-4 flex items-center justify-between border-t border-[#F4F6F9] pt-4">
                      <div className="flex items-center gap-2">
                        <button onClick={(e) => { e.stopPropagation(); showToast(`Scheduling interview with ${c.name}…`); }}
                          className="text-[10px] font-semibold bg-emerald-50 text-emerald-600 hover:bg-emerald-500 hover:text-white px-3 py-1.5 rounded-xl transition-all">
                          Schedule
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); showToast(`Messaging ${c.name}…`); }}
                          className="text-[10px] font-semibold bg-[#EBF4FF] text-[#2E86DE] hover:bg-[#2E86DE] hover:text-white px-3 py-1.5 rounded-xl transition-all">
                          Message
                        </button>
                      </div>
                      <span className="text-[10px] text-[#aab8cb]">{c.lastContact}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* ── LIST VIEW ── */}
            {viewMode === "list" && (
              <div className="flex-1 bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden min-w-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#F4F6F9] bg-[#F4F6F9]/60">
                        <th className="px-5 py-3 text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Candidate</th>
                        <th className="px-5 py-3 text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider hidden lg:table-cell">Skills</th>
                        <th className="px-5 py-3 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider hidden md:table-cell">Score</th>
                        <th className="px-5 py-3 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Stage</th>
                        <th className="px-5 py-3 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider hidden xl:table-cell">Availability</th>
                        <th className="px-5 py-3 text-right text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider hidden md:table-cell">Salary Exp.</th>
                        <th className="px-5 py-3 text-right text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F4F6F9]">
                      {loading ? (
                        <tr><td colSpan={7} className="px-5 py-16 text-center">
                          <div className="flex items-center justify-center gap-3 text-sm text-[#6B7C93]">
                            <div className="w-5 h-5 border-2 border-[#2E86DE] border-t-transparent rounded-full animate-spin"></div>
                            Loading candidates…
                          </div>
                        </td></tr>
                      ) : filtered.length === 0 ? (
                        <tr><td colSpan={7} className="px-5 py-16 text-center text-sm text-[#6B7C93]">No candidates match your filters.</td></tr>
                      ) : filtered.map((c) => (
                        <tr key={c.id} onClick={() => setDetailCand(detailCand?.id === c.id ? null : c)}
                          className={`hover:bg-[#F4F6F9]/60 transition-colors cursor-pointer group ${detailCand?.id === c.id ? "bg-[#EBF4FF]/30" : ""}`}>
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 ${c.avatarColor} rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0`}>{c.avatar}</div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-[#1E3A5F] text-sm">{c.name}</span>
                                  {c.saved && <span className="text-[#2E86DE] text-[10px]">💾</span>}
                                  {c.notes && <span className="text-amber-400 text-[10px]">📝</span>}
                                </div>
                                <div className="text-[10px] text-[#6B7C93] truncate">{c.title} · {c.location}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3 hidden lg:table-cell">
                            <div className="flex flex-wrap gap-1">
                              {c.skills.slice(0, 3).map((s) => (
                                <span key={s} className={`text-[9px] font-semibold px-2 py-0.5 rounded-lg ${filterSkills.includes(s) ? "bg-[#2E86DE] text-white" : "bg-[#F4F6F9] text-[#6B7C93]"}`}>{s}</span>
                              ))}
                              {c.skills.length > 3 && <span className="text-[9px] text-[#aab8cb]">+{c.skills.length - 3}</span>}
                            </div>
                          </td>
                          <td className="px-5 py-3 hidden md:table-cell">
                            <div className="flex justify-center"><ScoreBar score={c.score} /></div>
                          </td>
                          <td className="px-5 py-3 text-center"><StageBadge stage={c.stage} /></td>
                          <td className="px-5 py-3 text-center text-xs text-[#6B7C93] hidden xl:table-cell">{c.availability}</td>
                          <td className="px-5 py-3 text-right text-xs text-[#6B7C93] hidden md:table-cell whitespace-nowrap">{c.salary}</td>
                          <td className="px-5 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => { toggleSaved(c.id); }}
                                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${c.saved ? "bg-[#2E86DE] text-white" : "bg-[#F4F6F9] text-[#6B7C93] hover:bg-[#2E86DE] hover:text-white"}`} title={c.saved ? "Unsave" : "Save"}>
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill={c.saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                                </svg>
                              </button>
                              <button onClick={() => setStageModal(c)}
                                className="w-7 h-7 bg-[#EBF4FF] hover:bg-[#2E86DE] text-[#2E86DE] hover:text-white rounded-lg flex items-center justify-center transition-all" title="Move stage">
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" />
                                  <polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" />
                                </svg>
                              </button>
                              <button onClick={() => showToast(`Scheduling interview with ${c.name}…`)}
                                className="w-7 h-7 bg-emerald-50 hover:bg-emerald-500 text-emerald-600 hover:text-white rounded-lg flex items-center justify-center transition-all" title="Schedule interview">
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
                                </svg>
                              </button>
                              <button onClick={() => { setNoteText(c.notes || ""); setNoteModal(c); }}
                                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${c.notes ? "bg-amber-50 text-amber-500 hover:bg-amber-500 hover:text-white" : "bg-[#F4F6F9] text-[#6B7C93] hover:bg-[#2E86DE] hover:text-white"}`} title="Note">
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="9" y1="13" x2="15" y2="13" /><line x1="9" y1="17" x2="15" y2="17" />
                                </svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ══ DETAIL PANEL ══════════════════════════════════════ */}
            {detailCand && (
              <div className="w-80 shrink-0 bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden self-start sticky top-24">
                <div className="px-5 py-4 border-b border-[#D8E2EE] flex items-center justify-between">
                  <span className="text-sm font-bold text-[#1E3A5F]">Candidate Profile</span>
                  <button onClick={() => setDetailCand(null)} className="w-7 h-7 bg-[#F4F6F9] hover:bg-[#D8E2EE] rounded-lg flex items-center justify-center text-[#6B7C93] transition-all">
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                  </button>
                </div>
                <div className="p-5 space-y-4 max-h-[calc(100vh-10rem)] overflow-y-auto">
                  {/* Avatar + name */}
                  <div className="flex flex-col items-center text-center gap-2">
                    <div className={`w-16 h-16 ${detailCand.avatarColor} rounded-full flex items-center justify-center text-white text-2xl font-bold`}>{detailCand.avatar}</div>
                    <div>
                      <div className="font-bold text-[#1E3A5F] text-base">{detailCand.name}</div>
                      <div className="text-xs text-[#6B7C93]">{detailCand.title}</div>
                      <div className="text-[10px] text-[#aab8cb] mt-0.5">{detailCand.education}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StageBadge stage={detailCand.stage} />
                      <button onClick={() => toggleSaved(detailCand.id)}
                        className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all border ${detailCand.saved ? "bg-[#2E86DE] text-white border-[#2E86DE]" : "bg-[#F4F6F9] text-[#aab8cb] border-transparent hover:border-[#D8E2EE] hover:text-[#2E86DE]"}`}>
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill={detailCand.saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Score */}
                  <div className="bg-[#F4F6F9] rounded-xl p-4 text-center">
                    <div className={`text-3xl font-bold ${detailCand.score >= 90 ? "text-emerald-500" : detailCand.score >= 75 ? "text-[#2E86DE]" : "text-amber-500"}`}>{detailCand.score}</div>
                    <div className="text-[10px] text-[#6B7C93] mt-0.5">Match Score</div>
                    <div className="w-full h-2 bg-white rounded-full mt-2 overflow-hidden">
                      <div className={`h-full rounded-full ${detailCand.score >= 90 ? "bg-emerald-400" : detailCand.score >= 75 ? "bg-[#2E86DE]" : "bg-amber-400"}`} style={{ width: `${detailCand.score}%` }} />
                    </div>
                  </div>

                  {/* Meta grid */}
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { icon: "📍", label: "Location",     value: detailCand.location     },
                      { icon: "💼", label: "Experience",   value: detailCand.exp          },
                      { icon: "⏱",  label: "Available",    value: detailCand.availability },
                      { icon: "💰", label: "Salary",       value: detailCand.salary       },
                      { icon: "🔗",  label: "Source",       value: detailCand.source       },
                      { icon: "📅", label: "Last Contact", value: detailCand.lastContact  },
                    ].map(({ icon, label, value }) => (
                      <div key={label} className="bg-[#F4F6F9] rounded-xl p-3">
                        <div className="text-[10px] text-[#6B7C93] mb-0.5">{icon} {label}</div>
                        <div className="text-xs font-semibold text-[#1E3A5F] truncate">{value}</div>
                      </div>
                    ))}
                  </div>

                  {/* Contact */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-[#6B7C93]">
                      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>
                      <span className="truncate">{detailCand.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#6B7C93]">
                      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.95 12a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 3.83 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l.99-.99a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                      <span>{detailCand.phone}</span>
                    </div>
                  </div>

                  {/* Skills */}
                  <div>
                    <div className="text-xs font-bold text-[#1E3A5F] mb-2">Skills</div>
                    <div className="flex flex-wrap gap-1.5">
                      {detailCand.skills.map((s) => (
                        <span key={s} className={`text-[10px] font-semibold px-2.5 py-1 rounded-lg ${filterSkills.includes(s) ? "bg-[#2E86DE] text-white" : "bg-[#F4F6F9] text-[#6B7C93]"}`}>{s}</span>
                      ))}
                    </div>
                  </div>

                  {/* Applied jobs */}
                  <div>
                    <div className="text-xs font-bold text-[#1E3A5F] mb-2">Applied For</div>
                    <div className="space-y-1.5">
                      {detailCand.applied.map((j) => (
                        <div key={j} className="bg-[#EBF4FF] rounded-xl px-3 py-2.5 text-xs font-semibold text-[#1E3A5F]">{j}</div>
                      ))}
                    </div>
                  </div>

                  {/* Note */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-[#1E3A5F]">Recruiter Note</span>
                      <button onClick={() => { setNoteText(detailCand.notes || ""); setNoteModal(detailCand); }} className="text-[10px] text-[#2E86DE] font-semibold hover:underline">
                        {detailCand.notes ? "Edit" : "+ Add"}
                      </button>
                    </div>
                    {detailCand.notes
                      ? <p className="text-xs text-[#6B7C93] bg-amber-50 border border-amber-100 rounded-xl px-3 py-2.5 leading-relaxed">{detailCand.notes}</p>
                      : <p className="text-xs text-[#aab8cb] italic">No note yet.</p>
                    }
                  </div>

                  {/* Action buttons */}
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => setStageModal(detailCand)}
                      className="py-2.5 text-xs font-semibold bg-[#EBF4FF] text-[#2E86DE] hover:bg-[#2E86DE] hover:text-white rounded-xl transition-all">
                      Move Stage
                    </button>
                    <button onClick={() => showToast(`Scheduling interview with ${detailCand.name}…`)}
                      className="py-2.5 text-xs font-semibold bg-emerald-50 text-emerald-600 hover:bg-emerald-500 hover:text-white rounded-xl transition-all">
                      Schedule
                    </button>
                    <button onClick={() => showToast(`Messaging ${detailCand.name}…`)}
                      className="py-2.5 text-xs font-semibold bg-purple-50 text-purple-600 hover:bg-purple-500 hover:text-white rounded-xl transition-all">
                      Message
                    </button>
                    <button onClick={() => showToast("Opening resume…")}
                      className="py-2.5 text-xs font-semibold bg-[#F4F6F9] text-[#1E3A5F] hover:bg-[#1E3A5F] hover:text-white rounded-xl transition-all">
                      📄 Resume
                    </button>
                  </div>

                  {/* Social */}
                  <div className="flex gap-2">
                    <button onClick={() => showToast("Opening LinkedIn…")}
                      className="flex-1 py-2 text-[10px] font-bold bg-[#0A66C2] text-white hover:opacity-90 rounded-xl transition-all">LinkedIn</button>
                    <button onClick={() => showToast("Opening portfolio…")}
                      className="flex-1 py-2 text-[10px] font-bold bg-[#1E3A5F] text-white hover:opacity-90 rounded-xl transition-all">Portfolio</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* ── Footer ── */}
        <footer className="bg-white border-t border-[#D8E2EE] px-6 py-4 flex items-center justify-between text-xs text-[#6B7C93]">
          <span>© 2026 TalentBridge · Recruiter Portal · All rights reserved</span>
          <div className="flex items-center gap-4">
            <a href="#" className="hover:text-[#2E86DE] transition-colors">Help</a>
            <a href="#" className="hover:text-[#2E86DE] transition-colors">Privacy</a>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full inline-block animate-pulse" />
              All systems operational
            </span>
          </div>
        </footer>
      </div>

      {/* ══ STAGE CHANGE MODAL ═══════════════════════════════════════ */}
      {stageModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setStageModal(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xs p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-[#1E3A5F]">Move to Stage</h3>
              <button onClick={() => setStageModal(null)} className="w-7 h-7 bg-[#F4F6F9] hover:bg-[#D8E2EE] rounded-lg flex items-center justify-center text-[#6B7C93] transition-all">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <p className="text-xs text-[#6B7C93] mb-4">
              Moving <span className="font-semibold text-[#1E3A5F]">{stageModal.name}</span>
            </p>
            <div className="space-y-2">
              {["Applied", "Reviewing", "Shortlisted", "Interview", "Offer", "Hired"].map((stage) => (
                <button key={stage} onClick={() => changeStage(stageModal, stage)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition-all border
                    ${stageModal.stage === stage
                      ? "bg-[#2E86DE] text-white border-[#2E86DE] shadow-md shadow-[#2E86DE]/20"
                      : "bg-[#F4F6F9] text-[#1E3A5F] border-transparent hover:border-[#D8E2EE] hover:bg-white"}`}>
                  <span>{stage}</span>
                  {stageModal.stage === stage && (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ══ NOTE MODAL ═══════════════════════════════════════════════ */}
      {noteModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setNoteModal(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#1E3A5F]">Recruiter Note</h3>
                <p className="text-xs text-[#6B7C93] mt-0.5">For {noteModal.name}</p>
              </div>
              <button onClick={() => setNoteModal(null)} className="w-7 h-7 bg-[#F4F6F9] hover:bg-[#D8E2EE] rounded-lg flex items-center justify-center text-[#6B7C93] transition-all">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <textarea value={noteText} onChange={(e) => setNoteText(e.target.value)} rows={5}
              placeholder="Add observations, feedback, or next steps…"
              className="w-full border border-[#D8E2EE] rounded-xl px-4 py-3 text-sm text-[#1E3A5F] placeholder-[#aab8cb] outline-none focus:border-[#2E86DE] transition-colors resize-none mb-4" />
            <div className="flex gap-3">
              <button onClick={() => setNoteModal(null)} className="flex-1 border border-[#D8E2EE] text-[#6B7C93] hover:bg-[#F4F6F9] text-sm font-semibold py-2.5 rounded-xl transition-all">Cancel</button>
              <button onClick={saveNote} className="flex-1 bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold py-2.5 rounded-xl transition-all shadow-md shadow-[#2E86DE]/20">Save Note</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecruiterCandidates;

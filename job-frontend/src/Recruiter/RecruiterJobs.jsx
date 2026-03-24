import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
  setJobsSearch, setJobsFilterCat, setJobsFilterType, setJobsFilterStatus, resetJobsFilters,
} from "../store/slices/recruiterSlice";
import { getRecruiterJobsAPI, createJobAPI, updateJobAPI, deleteJobAPI, updateJobStatusAPI } from "../services/allAPIs";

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
const INITIAL_JOBS = [
  {
    id: 1, title: "Senior Frontend Developer", type: "Full-time", category: "Engineering",
    location: "San Francisco, CA", remote: true, salary: "$130k – $160k",
    applications: 48, new: 6, views: 1240, status: "Active",
    posted: "Feb 21, 2026", deadline: "Mar 10, 2026",
    description: "We're looking for a Senior Frontend Developer to join our product team and help build world-class user experiences.",
    requirements: ["5+ years React experience", "TypeScript proficiency", "Experience with design systems"],
    logo: "S", logoColor: "bg-[#635BFF]",
    pipeline: { applied: 48, reviewing: 20, shortlisted: 9, interview: 5, offer: 2,  hired: 1 },
  },
  {
    id: 2, title: "Product Manager", type: "Full-time", category: "Product",
    location: "New York, NY", remote: false, salary: "$120k – $150k",
    applications: 34, new: 3, views: 890, status: "Active",
    posted: "Feb 18, 2026", deadline: "Mar 15, 2026",
    description: "Own the product roadmap and collaborate cross-functionally to ship features that delight customers.",
    requirements: ["3+ years PM experience", "Technical background preferred", "Strong analytical skills"],
    logo: "S", logoColor: "bg-[#635BFF]",
    pipeline: { applied: 34, reviewing: 14, shortlisted: 6, interview: 3, offer: 1,  hired: 0 },
  },
  {
    id: 3, title: "Data Scientist", type: "Full-time", category: "Data",
    location: "Remote", remote: true, salary: "$140k – $170k",
    applications: 61, new: 11, views: 1580, status: "Active",
    posted: "Feb 17, 2026", deadline: "Mar 5, 2026",
    description: "Use machine learning and statistical analysis to drive product and business insights.",
    requirements: ["Python / SQL expert", "ML/DL experience", "Prior startup experience a plus"],
    logo: "S", logoColor: "bg-[#635BFF]",
    pipeline: { applied: 61, reviewing: 28, shortlisted: 12, interview: 7, offer: 3,  hired: 2 },
  },
  {
    id: 4, title: "UX Designer", type: "Full-time", category: "Design",
    location: "Austin, TX", remote: true, salary: "$100k – $125k",
    applications: 27, new: 0, views: 740, status: "Paused",
    posted: "Feb 15, 2026", deadline: "Mar 20, 2026",
    description: "Design intuitive, accessible interfaces and own the end-to-end design process for key product areas.",
    requirements: ["Figma expert", "Portfolio of shipped products", "User research experience"],
    logo: "S", logoColor: "bg-[#635BFF]",
    pipeline: { applied: 27, reviewing: 10, shortlisted: 4, interview: 2, offer: 0,  hired: 0 },
  },
  {
    id: 5, title: "DevOps Engineer", type: "Full-time", category: "Engineering",
    location: "Seattle, WA", remote: false, salary: "$125k – $155k",
    applications: 19, new: 2, views: 620, status: "Active",
    posted: "Feb 10, 2026", deadline: "Feb 28, 2026",
    description: "Build and maintain the infrastructure that powers millions of transactions per day.",
    requirements: ["Kubernetes & Docker", "AWS / GCP proficiency", "CI/CD pipelines"],
    logo: "S", logoColor: "bg-[#635BFF]",
    pipeline: { applied: 19, reviewing: 8, shortlisted: 3, interview: 2, offer: 1,  hired: 0 },
  },
  {
    id: 6, title: "Backend Engineer (Node.js)", type: "Contract", category: "Engineering",
    location: "Remote", remote: true, salary: "$90–$120/hr",
    applications: 12, new: 2, views: 490, status: "Active",
    posted: "Feb 20, 2026", deadline: "Mar 8, 2026",
    description: "Join our backend team to design and build scalable APIs and microservices.",
    requirements: ["Node.js / Express", "PostgreSQL & Redis", "REST & GraphQL APIs"],
    logo: "S", logoColor: "bg-[#635BFF]",
    pipeline: { applied: 12, reviewing: 5, shortlisted: 2, interview: 1, offer: 0,  hired: 0 },
  },
  {
    id: 7, title: "Growth Marketing Manager", type: "Full-time", category: "Marketing",
    location: "New York, NY", remote: true, salary: "$95k – $115k",
    applications: 0, new: 0, views: 0, status: "Draft",
    posted: "—", deadline: "—",
    description: "Lead growth initiatives across paid, organic, and partnership channels.",
    requirements: ["5+ years growth/marketing", "Analytics-fluent", "B2B SaaS preferred"],
    logo: "S", logoColor: "bg-[#635BFF]",
    pipeline: { applied: 0, reviewing: 0, shortlisted: 0, interview: 0, offer: 0,  hired: 0 },
  },
  {
    id: 8, title: "Compliance Lead", type: "Full-time", category: "Legal",
    location: "San Francisco, CA", remote: false, salary: "$115k – $135k",
    applications: 9, new: 0, views: 310, status: "Closed",
    posted: "Jan 20, 2026", deadline: "Feb 15, 2026",
    description: "Oversee regulatory compliance programs and partner with legal on risk management.",
    requirements: ["Legal / compliance background", "Fintech experience preferred", "CIPP certification a plus"],
    logo: "S", logoColor: "bg-[#635BFF]",
    pipeline: { applied: 9, reviewing: 4, shortlisted: 2, interview: 1, offer: 1,  hired: 1 },
  },
];

const CATEGORIES  = ["All", "Engineering", "Product", "Design", "Data", "Marketing", "Legal"];
const TYPES       = ["All Types", "Full-time", "Part-time", "Contract", "Internship"];
const STATUSES    = ["All Status", "Active", "Paused", "Draft", "Closed"];

const EMPTY_FORM = {
  title: "", company: "", category: "Engineering", type: "Full-time",
  experienceLevel: "Mid", location: "", remote: false, salary: "",
  description: "", deadline: "", req1: "", req2: "", req3: "",
};

// Maps backend job document → UI shape
const mapJob = (j) => ({
  id: j._id,
  title: j.title,
  company: j.company || "",
  category: j.jobType || "Engineering",
  type: j.jobType || "Full-time",
  location: j.location || "",
  remote: (j.location || "").toLowerCase() === "remote",
  salary: j.salary || "",
  description: j.description || "",
  deadline: j.applicationDeadline
    ? new Date(j.applicationDeadline).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "—",
  requirements: j.skills || [],
  status: j.status === "Open" ? "Active" : j.status,
  applications: j.applicants?.length || 0,
  new: 0,
  views: 0,
  posted: j.postedAt
    ? new Date(j.postedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "—",
  logo: (j.company || "J")[0].toUpperCase(),
  logoColor: "bg-[#2E86DE]",
  pipeline: { applied: j.applicants?.length || 0, reviewing: 0, shortlisted: 0, interview: 0, offer: 0, hired: 0 },
  experienceLevel: j.experienceLevel || "Mid",
});

// ── Helpers ────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const styles = {
    Active:  "bg-emerald-50 text-emerald-600 border border-emerald-200",
    Paused:  "bg-amber-50 text-amber-600 border border-amber-200",
    Draft:   "bg-[#F4F6F9] text-[#6B7C93] border border-[#D8E2EE]",
    Closed:  "bg-red-50 text-red-500 border border-red-200",
  };
  return <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${styles[status] || styles.Draft}`}>{status}</span>;
};

const PipelineMini = ({ p }) => {
  const total = p.applied || 1;
  const stages = [
    { key: "applied",     color: "#D8E2EE" },
    { key: "reviewing",   color: "#F59E0B" },
    { key: "shortlisted", color: "#8B5CF6" },
    { key: "interview",   color: "#2E86DE" },
    { key: "offer",       color: "#10B981" },
    { key: "hired",       color: "#1E3A5F" },
  ];
  return (
    <div className="flex h-1.5 rounded-full overflow-hidden w-full gap-px">
      {stages.map(({ key, color }) => (
        <div key={key} className="h-full transition-all" style={{ width: `${(p[key] / total) * 100}%`, backgroundColor: color, minWidth: p[key] > 0 ? 2 : 0 }} />
      ))}
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════
const RecruiterJobs = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeNav,   setActiveNav]   = useState("My Jobs");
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

  const [jobs,         setJobs]         = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [saving,       setSaving]       = useState(false);
  const dispatch = useDispatch();
  const search       = useSelector((s) => s.recruiter.jobsSearch);
  const filterCat    = useSelector((s) => s.recruiter.jobsFilterCat);
  const filterType   = useSelector((s) => s.recruiter.jobsFilterType);
  const filterStatus = useSelector((s) => s.recruiter.jobsFilterStatus);
  const setSearch       = (v) => dispatch(setJobsSearch(v));
  const setFilterCat    = (v) => dispatch(setJobsFilterCat(v));
  const setFilterType   = (v) => dispatch(setJobsFilterType(v));
  const setFilterStatus = (v) => dispatch(setJobsFilterStatus(v));
  const [sortBy,       setSortBy]       = useState("Newest");
  const [viewMode,     setViewMode]     = useState("list"); // "list" | "grid"

  const [detailJob,    setDetailJob]    = useState(null);
  const [modalOpen,    setModalOpen]    = useState(false);
  const [editJob,      setEditJob]      = useState(null); // null = create
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form,         setForm]         = useState(EMPTY_FORM);

  // Fetch recruiter's jobs on mount
  useEffect(() => {
    getRecruiterJobsAPI()
      .then((res) => { if (res?.data?.jobs) setJobs(res.data.jobs.map(mapJob)); })
      .catch((err) => { console.error("Fetch jobs error:", err); showToast("Failed to load jobs.", "error"); })
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Filter + sort
  const filtered = jobs
    .filter((j) => {
      const q = search.toLowerCase();
      const matchQ = !q || j.title.toLowerCase().includes(q) || j.category.toLowerCase().includes(q) || j.location.toLowerCase().includes(q);
      const matchCat    = filterCat === "All" || j.category === filterCat;
      const matchType   = filterType === "All Types" || j.type === filterType;
      const matchStatus = filterStatus === "All Status" || j.status === filterStatus;
      return matchQ && matchCat && matchType && matchStatus;
    })
    .sort((a, b) => {
      if (sortBy === "Most Applications") return b.applications - a.applications;
      if (sortBy === "Most Views")        return b.views - a.views;
      if (sortBy === "Deadline")          return (a.deadline === "—" ? 1 : -1);
      return b.id - a.id; // Newest first
    });

  const stats = {
    active:  jobs.filter((j) => j.status === "Active").length,
    paused:  jobs.filter((j) => j.status === "Paused").length,
    draft:   jobs.filter((j) => j.status === "Draft").length,
    closed:  jobs.filter((j) => j.status === "Closed").length,
    totalApps: jobs.reduce((s, j) => s + j.applications, 0),
    totalViews: jobs.reduce((s, j) => s + j.views, 0),
  };

  const openCreate = () => { setForm(EMPTY_FORM); setEditJob(null); setModalOpen(true); };
  const openEdit   = (j) => {
    const reqs = j.requirements || [];
    setForm({ title: j.title, company: j.company || "", category: j.category, type: j.type, experienceLevel: j.experienceLevel || "Mid", location: j.location, remote: j.remote, salary: j.salary, description: j.description, deadline: j.deadline === "\u2014" ? "" : j.deadline, req1: reqs[0] || "", req2: reqs[1] || "", req3: reqs[2] || "" });
    setEditJob(j);
    setModalOpen(true);
    setDetailJob(null);
  };

  const saveJob = async (mode = "draft") => {
    if (!form.title.trim()) { showToast("Job title is required.", "error"); return; }
    if (!form.company.trim()) { showToast("Company name is required.", "error"); return; }
    if (!form.location.trim()) { showToast("Location is required.", "error"); return; }
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      company: form.company.trim(),
      description: form.description,
      location: form.location,
      salary: form.salary,
      jobType: form.type,
      experienceLevel: form.experienceLevel,
      skills: [form.req1, form.req2, form.req3].filter(Boolean),
      applicationDeadline: form.deadline || undefined,
      status: mode === "publish" ? "Open" : "Draft",
    };
    try {
      if (editJob) {
        const res = await updateJobAPI(editJob.id, payload);
        if (res?.data?.job) {
          const updated = mapJob(res.data.job);
          setJobs((prev) => prev.map((j) => j.id === editJob.id ? updated : j));
          if (detailJob?.id === editJob.id) setDetailJob(updated);
          showToast("Job updated successfully.");
        }
      } else {
        const res = await createJobAPI(payload);
        if (res?.data?.job) {
          setJobs((prev) => [mapJob(res.data.job), ...prev]);
          showToast(mode === "publish" ? "Job published successfully!" : "Job saved as draft.");
        }
      }
      setModalOpen(false);
    } catch (err) {
      console.error("Save job error:", err?.response?.data || err);
      showToast(err?.response?.data?.message || "Failed to save job.", "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (job) => {
    const apiStatus = job.status === "Active" ? "Paused" : "Open";
    const uiStatus  = job.status === "Active" ? "Paused" : "Active";
    try {
      await updateJobStatusAPI(job.id, apiStatus);
      setJobs((prev) => prev.map((j) => j.id === job.id ? { ...j, status: uiStatus } : j));
      if (detailJob?.id === job.id) setDetailJob((d) => ({ ...d, status: uiStatus }));
      showToast(`Job ${uiStatus === "Active" ? "activated" : "paused"}.`);
    } catch (err) {
      console.error(err);
      showToast("Failed to update job status.", "error");
    }
  };

  const publishDraft = async (job) => {
    try {
      await updateJobStatusAPI(job.id, "Open");
      setJobs((prev) => prev.map((j) => j.id === job.id ? { ...j, status: "Active" } : j));
      if (detailJob?.id === job.id) setDetailJob((d) => ({ ...d, status: "Active" }));
      showToast("Job published successfully.");
    } catch (err) {
      console.error(err);
      showToast("Failed to publish job.", "error");
    }
  };

  const confirmDelete = async () => {
    try {
      await deleteJobAPI(deleteTarget.id);
      setJobs((prev) => prev.filter((j) => j.id !== deleteTarget.id));
      if (detailJob?.id === deleteTarget.id) setDetailJob(null);
      showToast("Job deleted.");
    } catch (err) {
      console.error(err);
      showToast("Failed to delete job.", "error");
    } finally {
      setDeleteTarget(null);
    }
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
              <span className="font-semibold text-[#1E3A5F]">My Jobs</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 bg-[#F4F6F9] border border-[#D8E2EE] rounded-xl px-3 py-2 w-52">
              <svg className="w-4 h-4 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input value={search} onChange={(e) => setSearch(e.target.value)} type="text" placeholder="Search jobs…" className="bg-transparent outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] w-full" />
            </div>
            <button onClick={openCreate}
              className="flex items-center gap-2 bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold px-4 py-2 rounded-xl transition-all shadow-md shadow-[#2E86DE]/20 hover:-translate-y-0.5">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Post a Job
            </button>
            <div className="relative">
              <button onClick={() => setNotifOpen(!notifOpen)} className="relative w-9 h-9 flex items-center justify-center rounded-xl border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] transition-all">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#2E86DE] text-white text-[9px] font-bold rounded-full flex items-center justify-center">7</span>
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-12 w-72 bg-white border border-[#D8E2EE] rounded-2xl shadow-xl shadow-black/10 z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#D8E2EE] flex items-center justify-between">
                    <span className="text-sm font-bold text-[#1E3A5F]">Notifications</span>
                    <span className="text-xs text-[#2E86DE] font-medium cursor-pointer hover:underline">Mark all read</span>
                  </div>
                  {[
                    { icon: "📋", text: "6 new applications for Frontend Dev",  time: "5m ago",  color: "bg-[#EBF4FF]" },
                    { icon: "📅", text: "Interview reminder: Aisha @ 10:00 AM", time: "30m ago", color: "bg-emerald-50" },
                    { icon: "⚠️", text: "DevOps Engineer deadline in 5 days",   time: "2h ago",  color: "bg-amber-50"   },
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
              <h1 className="text-2xl font-bold text-[#1E3A5F]">My Job Postings</h1>
              <p className="text-[#6B7C93] text-sm mt-0.5">Manage and track all your job listings in one place.</p>
            </div>
          </div>

          {/* ── Stats ── */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
            {[
              { label: "Active",       value: stats.active,                      color: "text-emerald-600", bg: "bg-emerald-50"   },
              { label: "Paused",       value: stats.paused,                      color: "text-amber-600",   bg: "bg-amber-50"     },
              { label: "Drafts",       value: stats.draft,                       color: "text-[#6B7C93]",   bg: "bg-[#F4F6F9]"   },
              { label: "Closed",       value: stats.closed,                      color: "text-red-500",     bg: "bg-red-50"       },
              { label: "Total Apps",   value: stats.totalApps.toLocaleString(),  color: "text-[#2E86DE]",   bg: "bg-[#EBF4FF]"   },
              { label: "Total Views",  value: stats.totalViews.toLocaleString(), color: "text-purple-600",  bg: "bg-purple-50"    },
            ].map(({ label, value, color, bg }) => (
              <div key={label} className="bg-white rounded-2xl border border-[#D8E2EE] p-4 text-center hover:shadow-md hover:shadow-[#2E86DE]/5 transition-all">
                <div className={`text-2xl font-bold ${color}`}>{value}</div>
                <div className="text-[11px] text-[#6B7C93] mt-1">{label}</div>
              </div>
            ))}
          </div>

          {/* ── Filter bar ── */}
          <div className="flex flex-wrap items-center gap-3 mb-5">
            {/* Mobile search */}
            <div className="flex md:hidden items-center gap-2 bg-white border border-[#D8E2EE] rounded-xl px-3 py-2 flex-1 min-w-48">
              <svg className="w-4 h-4 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input value={search} onChange={(e) => setSearch(e.target.value)} type="text" placeholder="Search jobs…" className="bg-transparent outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] w-full" />
            </div>

            <div className="flex flex-wrap items-center gap-2 flex-1">
              {/* Category tabs */}
              <div className="flex gap-1 bg-white border border-[#D8E2EE] rounded-xl p-1 flex-wrap">
                {CATEGORIES.map((c) => (
                  <button key={c} onClick={() => setFilterCat(c)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${filterCat === c ? "bg-[#2E86DE] text-white shadow-md shadow-[#2E86DE]/20" : "text-[#6B7C93] hover:text-[#1E3A5F]"}`}>
                    {c}
                  </button>
                ))}
              </div>

              <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
                className="bg-white border border-[#D8E2EE] rounded-xl px-3 py-2 text-sm text-[#1E3A5F] outline-none cursor-pointer">
                {TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>

              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
                className="bg-white border border-[#D8E2EE] rounded-xl px-3 py-2 text-sm text-[#1E3A5F] outline-none cursor-pointer">
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>

              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}
                className="bg-white border border-[#D8E2EE] rounded-xl px-3 py-2 text-sm text-[#1E3A5F] outline-none cursor-pointer">
                {["Newest", "Most Applications", "Most Views", "Deadline"].map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>

            {/* View toggle */}
            <div className="flex bg-white border border-[#D8E2EE] rounded-xl p-1 gap-1">
              <button onClick={() => setViewMode("list")} className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${viewMode === "list" ? "bg-[#2E86DE] text-white" : "text-[#6B7C93] hover:text-[#1E3A5F]"}`}>
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" />
                  <line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" />
                </svg>
              </button>
              <button onClick={() => setViewMode("grid")} className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${viewMode === "grid" ? "bg-[#2E86DE] text-white" : "text-[#6B7C93] hover:text-[#1E3A5F]"}`}>
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
                  <rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
                </svg>
              </button>
            </div>

            <span className="text-xs text-[#6B7C93]">{filtered.length} job{filtered.length !== 1 ? "s" : ""}</span>
          </div>

          {/* ── Main content + detail panel ── */}
          <div className={`flex gap-5 ${detailJob ? "xl:flex-row" : ""}`}>

            {/* ── LIST VIEW ── */}
            {viewMode === "list" && (
              <div className={`flex-1 bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden min-w-0`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#F4F6F9] bg-[#F4F6F9]/60">
                        <th className="px-5 py-3 text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Job Title</th>
                        <th className="px-5 py-3 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider hidden lg:table-cell">Type</th>
                        <th className="px-5 py-3 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider hidden md:table-cell">Views</th>
                        <th className="px-5 py-3 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Apps</th>
                        <th className="px-5 py-3 text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider hidden xl:table-cell">Pipeline</th>
                        <th className="px-5 py-3 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider hidden md:table-cell">Deadline</th>
                        <th className="px-5 py-3 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Status</th>
                        <th className="px-5 py-3 text-right text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F4F6F9]">
                      {filtered.length === 0 ? (
                        <tr><td colSpan={8} className="px-5 py-16 text-center text-sm text-[#6B7C93]">No jobs match your filters.</td></tr>
                      ) : filtered.map((j) => (
                        <tr key={j.id} onClick={() => setDetailJob(detailJob?.id === j.id ? null : j)}
                          className={`hover:bg-[#F4F6F9]/60 transition-colors cursor-pointer group ${detailJob?.id === j.id ? "bg-[#EBF4FF]/40" : ""}`}>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 ${j.logoColor} rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0`}>{j.logo}</div>
                              <div className="min-w-0">
                                <div className="font-semibold text-[#1E3A5F] text-sm truncate max-w-[180px]">{j.title}</div>
                                <div className="text-[10px] text-[#6B7C93]">{j.category} · {j.location}{j.remote && " · Remote"}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-center hidden lg:table-cell">
                            <span className="text-xs text-[#6B7C93] bg-[#F4F6F9] px-2 py-0.5 rounded-lg">{j.type}</span>
                          </td>
                          <td className="px-5 py-3.5 text-center text-sm text-[#6B7C93] hidden md:table-cell">{j.views.toLocaleString()}</td>
                          <td className="px-5 py-3.5 text-center">
                            <div className="flex flex-col items-center">
                              <span className="text-sm font-bold text-[#1E3A5F]">{j.applications}</span>
                              {j.new > 0 && <span className="text-[9px] font-bold text-emerald-600">+{j.new} new</span>}
                            </div>
                          </td>
                          <td className="px-5 py-3.5 hidden xl:table-cell min-w-[120px]">
                            <PipelineMini p={j.pipeline} />
                          </td>
                          <td className="px-5 py-3.5 text-center text-xs text-[#6B7C93] hidden md:table-cell">{j.deadline}</td>
                          <td className="px-5 py-3.5 text-center"><StatusBadge status={j.status} /></td>
                          <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => openEdit(j)} className="w-7 h-7 bg-[#EBF4FF] hover:bg-[#2E86DE] text-[#2E86DE] hover:text-white rounded-lg flex items-center justify-center transition-all" title="Edit">
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                                </svg>
                              </button>
                              {(j.status === "Active" || j.status === "Paused") && (
                                <button onClick={() => toggleStatus(j)} className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${j.status === "Active" ? "bg-amber-50 hover:bg-amber-500 text-amber-500 hover:text-white" : "bg-emerald-50 hover:bg-emerald-500 text-emerald-500 hover:text-white"}`} title={j.status === "Active" ? "Pause" : "Activate"}>
                                  {j.status === "Active" ? (
                                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg>
                                  ) : (
                                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3" /></svg>
                                  )}
                                </button>
                              )}
                              {j.status === "Draft" && (
                                <button onClick={() => publishDraft(j)} className="w-7 h-7 bg-emerald-50 hover:bg-emerald-500 text-emerald-600 hover:text-white rounded-lg flex items-center justify-center transition-all" title="Publish">
                                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="20 6 9 17 4 12" />
                                  </svg>
                                </button>
                              )}
                              <button onClick={() => setDeleteTarget(j)} className="w-7 h-7 bg-red-50 hover:bg-red-500 text-red-400 hover:text-white rounded-lg flex items-center justify-center transition-all" title="Delete">
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4h6v2" />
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

            {/* ── GRID VIEW ── */}
            {viewMode === "grid" && (
              <div className={`flex-1 grid grid-cols-1 sm:grid-cols-2 ${detailJob ? "xl:grid-cols-2" : "xl:grid-cols-3"} gap-4`}>
                {filtered.length === 0 ? (
                  <div className="col-span-full bg-white rounded-2xl border border-[#D8E2EE] py-16 text-center text-sm text-[#6B7C93]">No jobs match your filters.</div>
                ) : filtered.map((j) => (
                  <div key={j.id} onClick={() => setDetailJob(detailJob?.id === j.id ? null : j)}
                    className={`bg-white rounded-2xl border cursor-pointer transition-all hover:shadow-md hover:shadow-[#2E86DE]/5 hover:-translate-y-0.5 group ${detailJob?.id === j.id ? "border-[#2E86DE] shadow-md shadow-[#2E86DE]/10" : "border-[#D8E2EE]"}`}>
                    <div className="p-5">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 ${j.logoColor} rounded-xl flex items-center justify-center text-white font-bold text-base shrink-0`}>{j.logo}</div>
                          <div>
                            <div className="font-bold text-[#1E3A5F] text-sm leading-tight">{j.title}</div>
                            <div className="text-[10px] text-[#6B7C93] mt-0.5">{j.category}</div>
                          </div>
                        </div>
                        <StatusBadge status={j.status} />
                      </div>
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        <span className="text-[10px] bg-[#F4F6F9] text-[#6B7C93] px-2 py-0.5 rounded-full">{j.type}</span>
                        <span className="text-[10px] bg-[#F4F6F9] text-[#6B7C93] px-2 py-0.5 rounded-full">{j.location}</span>
                        {j.remote && <span className="text-[10px] bg-[#EBF4FF] text-[#2E86DE] px-2 py-0.5 rounded-full">Remote</span>}
                        {j.salary && <span className="text-[10px] bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full">{j.salary}</span>}
                      </div>
                      <div className="mb-3">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] text-[#6B7C93]">Pipeline progress</span>
                          <span className="text-[10px] font-bold text-[#1E3A5F]">{j.pipeline.hired} hired</span>
                        </div>
                        <PipelineMini p={j.pipeline} />
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-[#F4F6F9] rounded-xl py-2">
                          <div className="text-sm font-bold text-[#1E3A5F]">{j.applications}{j.new > 0 && <span className="text-[9px] text-emerald-600 ml-0.5">+{j.new}</span>}</div>
                          <div className="text-[9px] text-[#6B7C93]">Apps</div>
                        </div>
                        <div className="bg-[#F4F6F9] rounded-xl py-2">
                          <div className="text-sm font-bold text-[#1E3A5F]">{j.views.toLocaleString()}</div>
                          <div className="text-[9px] text-[#6B7C93]">Views</div>
                        </div>
                        <div className="bg-[#F4F6F9] rounded-xl py-2">
                          <div className="text-[10px] font-bold text-[#1E3A5F] truncate px-1">{j.deadline === "—" ? "—" : j.deadline.replace(", 2026", "")}</div>
                          <div className="text-[9px] text-[#6B7C93]">Deadline</div>
                        </div>
                      </div>
                    </div>
                    <div className="border-t border-[#F4F6F9] px-5 py-3 flex items-center justify-between" onClick={(e) => e.stopPropagation()}>
                      <span className="text-[10px] text-[#aab8cb]">Posted {j.posted}</span>
                      <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => openEdit(j)} className="w-6 h-6 bg-[#EBF4FF] hover:bg-[#2E86DE] text-[#2E86DE] hover:text-white rounded-lg flex items-center justify-center transition-all">
                          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                          </svg>
                        </button>
                        {j.status === "Draft" && (
                          <button onClick={() => publishDraft(j)} className="w-6 h-6 bg-emerald-50 hover:bg-emerald-500 text-emerald-600 hover:text-white rounded-lg flex items-center justify-center transition-all">
                            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                          </button>
                        )}
                        <button onClick={() => setDeleteTarget(j)} className="w-6 h-6 bg-red-50 hover:bg-red-500 text-red-400 hover:text-white rounded-lg flex items-center justify-center transition-all">
                          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4h6v2" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* ══ DETAIL PANEL ══════════════════════════════════════ */}
            {detailJob && (
              <div className="w-80 shrink-0 bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden self-start sticky top-24">
                <div className="px-5 py-4 border-b border-[#D8E2EE] flex items-center justify-between">
                  <span className="text-sm font-bold text-[#1E3A5F]">Job Details</span>
                  <button onClick={() => setDetailJob(null)} className="w-7 h-7 bg-[#F4F6F9] hover:bg-[#D8E2EE] rounded-lg flex items-center justify-center text-[#6B7C93] transition-all">
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                  </button>
                </div>
                <div className="p-5 space-y-5">
                  {/* Hero */}
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 ${detailJob.logoColor} rounded-xl flex items-center justify-center text-white font-bold text-lg shrink-0`}>{detailJob.logo}</div>
                    <div>
                      <div className="font-bold text-[#1E3A5F] leading-tight">{detailJob.title}</div>
                      <div className="text-xs text-[#6B7C93] mt-0.5">{detailJob.category} · {detailJob.type}</div>
                      <div className="mt-1"><StatusBadge status={detailJob.status} /></div>
                    </div>
                  </div>

                  {/* Meta */}
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { icon: "📍", label: "Location", value: detailJob.location },
                      { icon: "💰", label: "Salary",   value: detailJob.salary || "—" },
                      { icon: "📅", label: "Posted",   value: detailJob.posted },
                      { icon: "⏰", label: "Deadline", value: detailJob.deadline },
                    ].map(({ icon, label, value }) => (
                      <div key={label} className="bg-[#F4F6F9] rounded-xl p-3">
                        <div className="text-[10px] text-[#6B7C93] mb-0.5">{icon} {label}</div>
                        <div className="text-xs font-semibold text-[#1E3A5F] truncate">{value}</div>
                      </div>
                    ))}
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-[#EBF4FF] rounded-xl p-3 text-center">
                      <div className="text-lg font-bold text-[#2E86DE]">{detailJob.applications}</div>
                      <div className="text-[9px] text-[#6B7C93]">Applications</div>
                    </div>
                    <div className="bg-purple-50 rounded-xl p-3 text-center">
                      <div className="text-lg font-bold text-purple-600">{detailJob.views.toLocaleString()}</div>
                      <div className="text-[9px] text-[#6B7C93]">Views</div>
                    </div>
                    <div className="bg-emerald-50 rounded-xl p-3 text-center">
                      <div className="text-lg font-bold text-emerald-600">{detailJob.pipeline.hired}</div>
                      <div className="text-[9px] text-[#6B7C93]">Hired</div>
                    </div>
                  </div>

                  {/* Pipeline breakdown */}
                  <div>
                    <div className="text-xs font-bold text-[#1E3A5F] mb-3">Pipeline Breakdown</div>
                    <div className="space-y-2">
                      {[
                        { label: "Applied",     key: "applied",     color: "bg-[#D8E2EE]", textColor: "text-[#6B7C93]"  },
                        { label: "Reviewing",   key: "reviewing",   color: "bg-amber-400", textColor: "text-amber-700"  },
                        { label: "Shortlisted", key: "shortlisted", color: "bg-purple-400",textColor: "text-purple-700" },
                        { label: "Interview",   key: "interview",   color: "bg-[#2E86DE]", textColor: "text-[#2E86DE]"  },
                        { label: "Offer",       key: "offer",       color: "bg-emerald-400",textColor: "text-emerald-700"},
                        { label: "Hired",       key: "hired",       color: "bg-[#1E3A5F]", textColor: "text-[#1E3A5F]"  },
                      ].map(({ label, key, color, textColor }) => (
                        <div key={key} className="flex items-center gap-2">
                          <span className="text-[10px] text-[#6B7C93] w-20 shrink-0">{label}</span>
                          <div className="flex-1 h-2 bg-[#F4F6F9] rounded-full overflow-hidden">
                            <div className={`h-full ${color} rounded-full`} style={{ width: `${detailJob.pipeline.applied > 0 ? (detailJob.pipeline[key] / detailJob.pipeline.applied) * 100 : 0}%` }} />
                          </div>
                          <span className={`text-xs font-bold ${textColor} w-5 text-right shrink-0`}>{detailJob.pipeline[key]}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Description */}
                  {detailJob.description && (
                    <div>
                      <div className="text-xs font-bold text-[#1E3A5F] mb-2">Description</div>
                      <p className="text-xs text-[#6B7C93] leading-relaxed">{detailJob.description}</p>
                    </div>
                  )}

                  {/* Requirements */}
                  {detailJob.requirements?.length > 0 && (
                    <div>
                      <div className="text-xs font-bold text-[#1E3A5F] mb-2">Requirements</div>
                      <ul className="space-y-1.5">
                        {detailJob.requirements.map((r, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-[#6B7C93]">
                            <span className="w-1.5 h-1.5 bg-[#2E86DE] rounded-full mt-1.5 shrink-0" />
                            {r}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="space-y-2 pt-1">
                    <button onClick={() => openEdit(detailJob)} className="w-full bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold py-2.5 rounded-xl transition-all shadow-md shadow-[#2E86DE]/20">Edit Job</button>
                    <div className="grid grid-cols-2 gap-2">
                      {(detailJob.status === "Active" || detailJob.status === "Paused") && (
                        <button onClick={() => toggleStatus(detailJob)} className={`text-xs font-semibold py-2.5 rounded-xl transition-all border ${detailJob.status === "Active" ? "bg-amber-50 border-amber-200 text-amber-600 hover:bg-amber-500 hover:text-white hover:border-amber-500" : "bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-emerald-500 hover:text-white hover:border-emerald-500"}`}>
                          {detailJob.status === "Active" ? "Pause Job" : "Activate"}
                        </button>
                      )}
                      {detailJob.status === "Draft" && (
                        <button onClick={() => publishDraft(detailJob)} className="text-xs font-semibold py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 hover:bg-emerald-500 hover:text-white hover:border-emerald-500 transition-all">
                          Publish
                        </button>
                      )}
                      <button onClick={() => { showToast("Opening applications…"); }} className="text-xs font-semibold py-2.5 rounded-xl bg-[#EBF4FF] text-[#2E86DE] hover:bg-[#2E86DE] hover:text-white transition-all border border-[#2E86DE]/20">
                        View Apps
                      </button>
                    </div>
                    <button onClick={() => setDeleteTarget(detailJob)} className="w-full bg-red-50 border border-red-100 hover:bg-red-500 hover:text-white text-red-500 text-xs font-semibold py-2.5 rounded-xl transition-all">
                      Delete Job
                    </button>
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

      {/* ══ CREATE / EDIT MODAL ══════════════════════════════════════ */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setModalOpen(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-[#D8E2EE] flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-base font-bold text-[#1E3A5F]">{editJob ? "Edit Job" : "Post a New Job"}</h2>
                <p className="text-xs text-[#6B7C93] mt-0.5">{editJob ? "Update the job details below." : "Fill in the details to create a new listing."}</p>
              </div>
              <button onClick={() => setModalOpen(false)} className="w-8 h-8 bg-[#F4F6F9] hover:bg-[#D8E2EE] rounded-xl flex items-center justify-center text-[#6B7C93] transition-all">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-[#1E3A5F] block mb-1.5">Job Title <span className="text-red-400">*</span></label>
                  <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Senior Frontend Developer" className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] placeholder-[#aab8cb] outline-none focus:border-[#2E86DE] transition-colors" />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#1E3A5F] block mb-1.5">Company <span className="text-red-400">*</span></label>
                  <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="e.g. Stripe Inc." className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] placeholder-[#aab8cb] outline-none focus:border-[#2E86DE] transition-colors" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-[#1E3A5F] block mb-1.5">Employment Type</label>
                  <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] outline-none focus:border-[#2E86DE] bg-white cursor-pointer">
                    {["Full-time", "Part-time", "Contract", "Internship", "Temporary"].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#1E3A5F] block mb-1.5">Experience Level</label>
                  <select value={form.experienceLevel} onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })} className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] outline-none focus:border-[#2E86DE] bg-white cursor-pointer">
                    {["Entry", "Mid", "Senior", "Director"].map((l) => <option key={l}>{l}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-[#1E3A5F] block mb-1.5">Location</label>
                  <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. San Francisco, CA" className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] placeholder-[#aab8cb] outline-none focus:border-[#2E86DE] transition-colors" />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#1E3A5F] block mb-1.5">Salary Range</label>
                  <input value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} placeholder="e.g. $120k – $150k" className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] placeholder-[#aab8cb] outline-none focus:border-[#2E86DE] transition-colors" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-[#1E3A5F] block mb-1.5">Application Deadline</label>
                  <input value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} placeholder="e.g. Mar 15, 2026" className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] placeholder-[#aab8cb] outline-none focus:border-[#2E86DE] transition-colors" />
                </div>
                <div className="flex flex-col justify-end pb-0.5">
                  <label className="flex items-center gap-3 cursor-pointer px-4 py-2.5 border border-[#D8E2EE] rounded-xl hover:border-[#2E86DE] transition-colors">
                    <div onClick={() => setForm({ ...form, remote: !form.remote })} className={`w-10 h-6 rounded-full relative transition-colors ${form.remote ? "bg-[#2E86DE]" : "bg-[#D8E2EE]"}`}>
                      <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.remote ? "translate-x-5" : "translate-x-1"}`} />
                    </div>
                    <span className="text-sm font-semibold text-[#1E3A5F]">Remote</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#1E3A5F] block mb-1.5">Job Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} placeholder="Describe the role, team, and expectations…" className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] placeholder-[#aab8cb] outline-none focus:border-[#2E86DE] transition-colors resize-none" />
              </div>

              <div>
                <label className="text-xs font-bold text-[#1E3A5F] block mb-1.5">Requirements (up to 3)</label>
                <div className="space-y-2">
                  {[["req1", "e.g. 5+ years React experience"], ["req2", "e.g. TypeScript proficiency"], ["req3", "e.g. Experience with design systems"]].map(([key, ph]) => (
                    <input key={key} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} placeholder={ph} className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] placeholder-[#aab8cb] outline-none focus:border-[#2E86DE] transition-colors" />
                  ))}
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-[#D8E2EE] flex gap-3">
              <button onClick={() => setModalOpen(false)} disabled={saving} className="flex-1 border border-[#D8E2EE] text-[#6B7C93] hover:bg-[#F4F6F9] text-sm font-semibold py-2.5 rounded-xl transition-all">Cancel</button>
              <button onClick={() => saveJob(editJob ? "publish" : "draft")} disabled={saving} className="flex-1 bg-[#2E86DE] hover:bg-[#1a6cbf] disabled:opacity-60 text-white text-sm font-semibold py-2.5 rounded-xl transition-all shadow-md shadow-[#2E86DE]/20 flex items-center justify-center gap-2">
                {saving && <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                {editJob ? "Save Changes" : "Save as Draft"}
              </button>
              {!editJob && (
                <button onClick={() => saveJob("publish")} disabled={saving} className="flex-1 bg-[#1E3A5F] hover:bg-[#162d4a] disabled:opacity-60 text-white text-sm font-semibold py-2.5 rounded-xl transition-all">
                  Publish Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ══ DELETE MODAL ═════════════════════════════════════════════ */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setDeleteTarget(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
            <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center mb-4 mx-auto">
              <svg className="w-6 h-6 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4h6v2" />
              </svg>
            </div>
            <h3 className="text-base font-bold text-[#1E3A5F] text-center mb-2">Delete Job Posting?</h3>
            <p className="text-sm text-[#6B7C93] text-center mb-6">
              <span className="font-semibold text-[#1E3A5F]">"{deleteTarget.title}"</span> and all its data will be permanently removed. This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTarget(null)} className="flex-1 border border-[#D8E2EE] text-[#6B7C93] hover:bg-[#F4F6F9] text-sm font-semibold py-2.5 rounded-xl transition-all">Cancel</button>
              <button onClick={confirmDelete} className="flex-1 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold py-2.5 rounded-xl transition-all shadow-md shadow-red-500/20">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecruiterJobs;

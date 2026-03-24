import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
  setJobsSearch, setJobsFilterCat, setJobsFilterStatus, setJobsFilterType, resetJobsFilters,
} from "../store/slices/adminSlice";
import { getAdminJobsAPI, deleteAdminJobAPI, updateAdminJobStatusAPI, createJobAPI, updateJobAPI } from "../services/allAPIs";

// ── Sidebar nav items ──────────────────────────────────────────────
const SIDEBAR_ITEMS = [
  { icon: "📊", label: "Dashboard",    path: "/admin"              },
  { icon: "💼", label: "Job Listings", path: "/admin/jobs"         },
  { icon: "👥", label: "Users",        path: "/admin/users"        },
  { icon: "🏢", label: "Companies",    path: "/admin/companies"    },
  { icon: "📋", label: "Applications", path: "/admin/applications" },
  { icon: "📈", label: "Analytics",    path: "/admin/analytics"    },
  { icon: "⚙️", label: "Settings",     path: "/admin/settings"     },
];

// ── Mock Data ──────────────────────────────────────────────────────
const INITIAL_JOBS = [
  { id: 1,  title: "Senior Frontend Developer", company: "Stripe",      logo: "S", logoColor: "bg-[#635BFF]", category: "Technology", type: "Full-time", location: "Remote",              salary: "$120k–$160k", applications: 48, status: "Active",  posted: "Feb 21, 2026", featured: true  },
  { id: 2,  title: "Product Manager",           company: "Notion",      logo: "N", logoColor: "bg-[#000000]", category: "Management", type: "Full-time", location: "San Francisco, CA",  salary: "$130k–$170k", applications: 34, status: "Active",  posted: "Feb 20, 2026", featured: true  },
  { id: 3,  title: "UX Designer",               company: "Figma",       logo: "F", logoColor: "bg-[#F24E1E]", category: "Design",     type: "Full-time", location: "New York, NY",       salary: "$100k–$140k", applications: 27, status: "Paused", posted: "Feb 19, 2026", featured: false },
  { id: 4,  title: "Data Scientist",            company: "Airbnb",      logo: "A", logoColor: "bg-[#FF5A5F]", category: "Technology", type: "Full-time", location: "Hybrid · Austin TX", salary: "$140k–$180k", applications: 61, status: "Active",  posted: "Feb 18, 2026", featured: true  },
  { id: 5,  title: "DevOps Engineer",           company: "Vercel",      logo: "V", logoColor: "bg-[#000000]", category: "Technology", type: "Contract",  location: "Remote",              salary: "$110k–$150k", applications: 19, status: "Active",  posted: "Feb 17, 2026", featured: false },
  { id: 6,  title: "Marketing Lead",            company: "Linear",      logo: "L", logoColor: "bg-[#5E6AD2]", category: "Marketing",  type: "Full-time", location: "Remote",              salary: "$90k–$120k",  applications: 22, status: "Active",  posted: "Feb 16, 2026", featured: false },
  { id: 7,  title: "Backend Engineer",          company: "PlanetScale", logo: "P", logoColor: "bg-[#0ea5e9]", category: "Technology", type: "Full-time", location: "Remote",              salary: "$130k–$165k", applications: 39, status: "Active",  posted: "Feb 15, 2026", featured: false },
  { id: 8,  title: "Brand Designer",           company: "Loom",        logo: "L", logoColor: "bg-[#625DF5]", category: "Design",     type: "Full-time", location: "San Francisco, CA",  salary: "$95k–$125k",  applications: 15, status: "Paused", posted: "Feb 14, 2026", featured: false },
  { id: 9,  title: "Content Strategist",        company: "Buffer",      logo: "B", logoColor: "bg-[#168EEA]", category: "Marketing",  type: "Part-time", location: "Remote",              salary: "$60k–$80k",   applications: 11, status: "Closed", posted: "Feb 12, 2026", featured: false },
  { id: 10, title: "Financial Analyst",         company: "Brex",        logo: "B", logoColor: "bg-[#1a1a1a]", category: "Finance",    type: "Full-time", location: "New York, NY",       salary: "$100k–$130k", applications: 28, status: "Active",  posted: "Feb 10, 2026", featured: false },
  { id: 11, title: "iOS Developer",             company: "Superwall",   logo: "S", logoColor: "bg-[#FF6B35]", category: "Technology", type: "Full-time", location: "Remote",              salary: "$120k–$155k", applications: 33, status: "Active",  posted: "Feb 8, 2026",  featured: false },
  { id: 12, title: "HR Manager",               company: "Remote.com",  logo: "R", logoColor: "bg-[#14B8A6]", category: "Management", type: "Full-time", location: "Remote",              salary: "$85k–$110k",  applications: 17, status: "Closed", posted: "Feb 5, 2026",  featured: false },
];

const CATEGORIES = ["All", "Technology", "Design", "Marketing", "Finance", "Management"];
const STATUSES   = ["All", "Active", "Paused", "Closed"];
const JOB_TYPES  = ["All", "Full-time", "Part-time", "Contract"];
const JOB_LOGO_COLORS = ["bg-[#635BFF]","bg-[#FF5A5F]","bg-[#14B8A6]","bg-[#F24E1E]","bg-[#5E6AD2]","bg-[#0ea5e9]","bg-[#8B5CF6]","bg-[#F59E0B]"];
const STATUS_TO_BACKEND = { Active: "Open", Paused: "Paused", Closed: "Closed" };
const mapJob = (j, i) => ({
  id: j._id,
  title: j.title,
  company: j.company || "—",
  logo: (j.company || j.title || "J")[0].toUpperCase(),
  logoColor: JOB_LOGO_COLORS[i % JOB_LOGO_COLORS.length],
  category: "Technology",
  type: j.jobType || "Full-time",
  location: j.location || "—",
  salary: j.salary || "N/A",
  applications: j.applicants?.length || 0,
  status: j.status === "Open" ? "Active" : (j.status || "Active"),
  posted: j.createdAt ? new Date(j.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—",
  featured: false,
});

// ── Helpers ────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const s = {
    Active:  "bg-emerald-50 text-emerald-600 border border-emerald-200",
    Paused:  "bg-amber-50 text-amber-600 border border-amber-200",
    Closed:  "bg-red-50 text-red-500 border border-red-200",
  };
  return (
    <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${s[status] ?? ""}`}>
      {status}
    </span>
  );
};

const EMPTY_FORM = {
  title: "", company: "", category: "Technology", type: "Full-time",
  location: "", salary: "", status: "Active", featured: false,
};

// ══════════════════════════════════════════════════════════════════
const AdminJobListings = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen]   = useState(true);
  const [activeNav, setActiveNav]       = useState("Job Listings");
  const [jobs, setJobs]                 = useState([]);
  const [loading, setLoading]           = useState(true);
  const dispatch = useDispatch();
  const search       = useSelector((s) => s.admin.jobsSearch);
  const filterCat    = useSelector((s) => s.admin.jobsFilterCat);
  const filterStatus = useSelector((s) => s.admin.jobsFilterStatus);
  const filterType   = useSelector((s) => s.admin.jobsFilterType);
  const setSearch       = (v) => dispatch(setJobsSearch(v));
  const setFilterCat    = (v) => dispatch(setJobsFilterCat(v));
  const setFilterStatus = (v) => dispatch(setJobsFilterStatus(v));
  const setFilterType   = (v) => dispatch(setJobsFilterType(v));
  const [sortBy, setSortBy]             = useState("Newest");
  const [selected, setSelected]         = useState([]);
  const [modalOpen, setModalOpen]       = useState(false);
  const [editJob, setEditJob]           = useState(null);
  const [form, setForm]                 = useState(EMPTY_FORM);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [notifOpen, setNotifOpen]       = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [toast, setToast]               = useState(null);

  const adminUser = JSON.parse(sessionStorage.getItem("user") || "null");
  const adminName = adminUser?.name || "Admin";
  const adminInitials = adminName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/");
  };

  // ── Fetch jobs from backend ──────────────────────────────────────
  useEffect(() => {
    setLoading(true);
    getAdminJobsAPI()
      .then((res) => {
        const list = res?.data?.jobs || res?.data || [];
        setJobs(Array.isArray(list) ? list.map(mapJob) : []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // ── Filtering & sorting ──────────────────────────────────────────
  const filtered = jobs
    .filter((j) => {
      const s = search.toLowerCase();
      return (
        (j.title.toLowerCase().includes(s) || j.company.toLowerCase().includes(s)) &&
        (filterCat === "All"    || j.category === filterCat) &&
        (filterStatus === "All" || j.status === filterStatus) &&
        (filterType === "All"   || j.type === filterType)
      );
    })
    .sort((a, b) => {
      if (sortBy === "Newest")       return b.id - a.id;
      if (sortBy === "Most Applied") return b.applications - a.applications;
      if (sortBy === "A – Z")        return a.title.localeCompare(b.title);
      return 0;
    });

  // ── Toast helper ─────────────────────────────────────────────────
  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // ── Select all ───────────────────────────────────────────────────
  const allSelected = filtered.length > 0 && filtered.every((j) => selected.includes(j.id));
  const toggleSelectAll = () =>
    setSelected(allSelected ? [] : filtered.map((j) => j.id));
  const toggleSelect = (id) =>
    setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);

  // ── Open modal ───────────────────────────────────────────────────
  const openAdd = () => { setEditJob(null); setForm(EMPTY_FORM); setModalOpen(true); };
  const openEdit = (job) => {
    setEditJob(job);
    setForm({ title: job.title, company: job.company, category: job.category, type: job.type, location: job.location, salary: job.salary, status: job.status, featured: job.featured });
    setModalOpen(true);
  };

  // ── Save ─────────────────────────────────────────────────────────
  const handleSave = () => {
    if (!form.title || !form.company || !form.location || !form.salary) return;
    const payload = {
      title: form.title,
      company: form.company,
      jobType: form.type,
      location: form.location,
      salary: form.salary,
      status: STATUS_TO_BACKEND[form.status] || "Open",
    };
    if (editJob) {
      updateJobAPI(editJob.id, payload)
        .then((res) => {
          const updated = res?.data?.job;
          setJobs((prev) => prev.map((j) =>
            j.id === editJob.id
              ? { ...j, ...form, ...(updated ? mapJob(updated, prev.findIndex((x) => x.id === editJob.id)) : {}) }
              : j
          ));
          showToast("Job updated successfully.");
          setModalOpen(false);
        })
        .catch(() => {
          // Optimistic update fallback
          setJobs((prev) => prev.map((j) => j.id === editJob.id ? { ...j, ...form } : j));
          showToast("Job updated successfully.");
          setModalOpen(false);
        });
    } else {
      createJobAPI(payload)
        .then((res) => {
          const created = res?.data?.job;
          const newJob = created
            ? mapJob(created, jobs.length)
            : { id: Date.now(), ...form, logo: form.company[0]?.toUpperCase() ?? "?", logoColor: "bg-[#2E86DE]", applications: 0, posted: "Just now" };
          setJobs((prev) => [newJob, ...prev]);
          showToast("Job posted successfully.");
          setModalOpen(false);
        })
        .catch(() => {
          showToast("Failed to post job.", "error");
        });
    }
  };

  // ── Delete ───────────────────────────────────────────────────────
  const handleDelete = (id) => {
    deleteAdminJobAPI(id)
      .then(() => { setJobs((prev) => prev.filter((j) => j.id !== id)); setDeleteConfirm(null); showToast("Job removed.", "error"); })
      .catch(() => showToast("Failed to delete job.", "error"));
  };
  const handleBulkDelete = () => {
    Promise.all(selected.map((id) => deleteAdminJobAPI(id)))
      .then(() => { setJobs((prev) => prev.filter((j) => !selected.includes(j.id))); setSelected([]); showToast(`${selected.length} jobs removed.`, "error"); })
      .catch(() => showToast("Bulk delete failed.", "error"));
  };

  // ── Toggle status ─────────────────────────────────────────────────
  const toggleStatus = (id) => {
    const job = jobs.find((j) => j.id === id);
    if (!job) return;
    const nextUI = job.status === "Active" ? "Paused" : "Active";
    updateAdminJobStatusAPI(id, STATUS_TO_BACKEND[nextUI])
      .then(() => setJobs((prev) => prev.map((j) => j.id === id ? { ...j, status: nextUI } : j)))
      .catch(() => showToast("Failed to update status.", "error"));
  };

  // ── Toggle featured ───────────────────────────────────────────────
  const toggleFeatured = (id) => {
    setJobs((prev) => prev.map((j) => j.id === id ? { ...j, featured: !j.featured } : j));
  };

  // ── Stats ─────────────────────────────────────────────────────────
  const totalActive   = jobs.filter((j) => j.status === "Active").length;
  const totalPaused   = jobs.filter((j) => j.status === "Paused").length;
  const totalClosed   = jobs.filter((j) => j.status === "Closed").length;
  const totalApps     = jobs.reduce((s, j) => s + j.applications, 0);

  return (
    <div className="min-h-screen bg-[#F4F6F9] font-sans text-[#1E3A5F] flex">

      {/* ══ SIDEBAR ══════════════════════════════════════════════════ */}
      <aside className={`${sidebarOpen ? "w-56" : "w-16"} bg-gradient-to-b from-[#1E3A5F] to-[#0f2240] flex-shrink-0 flex flex-col transition-all duration-300 relative z-20 min-h-screen`}>
        <div className="h-16 flex items-center px-4 border-b border-white/10 gap-3 overflow-hidden">
          <div className="w-8 h-8 bg-[#2E86DE] rounded-lg flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
              <path d="M20 6h-2.18c.07-.44.18-.88.18-1.35C18 2.99 16.54 1.5 14.72 1.5c-1.22 0-2.3.72-2.97 1.8L12 4.35l-.75-1.05C10.58 2.22 9.5 1.5 8.28 1.5 6.46 1.5 5 2.99 5 4.65c0 .47.11.91.18 1.35H3c-1.1 0-2 .9-2 2v13c0 1.1.9 2 2 2h17c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z" />
            </svg>
          </div>
          {sidebarOpen && <span className="text-white font-bold text-sm tracking-wide whitespace-nowrap">TalentBridge</span>}
        </div>
        <nav className="flex-1 py-4 space-y-1 px-2">
          {SIDEBAR_ITEMS.map(({ icon, label, path }) => (
            <button
              key={label}
              onClick={() => navigate(path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150
                ${activeNav === label ? "bg-[#2E86DE] text-white shadow-lg shadow-[#2E86DE]/30" : "text-white/50 hover:bg-white/10 hover:text-white"}`}
            >
              <span className="text-base flex-shrink-0">{icon}</span>
              {sidebarOpen && <span className="text-sm font-medium whitespace-nowrap">{label}</span>}
            </button>
          ))}
        </nav>
        <div className={`p-3 border-t border-white/10 ${sidebarOpen ? "flex items-center gap-3" : "flex justify-center"}`}>
          <div className="w-8 h-8 bg-[#2E86DE] rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">{adminInitials}</div>
          {sidebarOpen && (
            <div className="min-w-0">
              <div className="text-white text-xs font-semibold truncate">{adminName}</div>
              <div className="text-white/40 text-[10px] truncate">{adminUser?.email || "admin"}</div>
            </div>
          )}
        </div>
      </aside>

      {/* ══ MAIN AREA ════════════════════════════════════════════════ */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* ── Top Bar ── */}
        <header className="h-16 bg-white border-b border-[#D8E2EE] flex items-center justify-between px-6 sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-[#6B7C93] hover:text-[#1E3A5F] transition-colors">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
              </svg>
            </button>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-[#6B7C93]">Admin</span>
              <svg className="w-3.5 h-3.5 text-[#D8E2EE]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
              <span className="font-semibold text-[#1E3A5F]">Job Listings</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 bg-[#F4F6F9] border border-[#D8E2EE] rounded-xl px-3 py-2 w-52">
              <svg className="w-4 h-4 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input type="text" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} className="bg-transparent outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] w-full" />
            </div>
            <div className="relative">
              <button onClick={() => setNotifOpen(!notifOpen)} className="relative w-9 h-9 flex items-center justify-center rounded-xl border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] transition-all">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                </svg>
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#2E86DE] text-white text-[9px] font-bold rounded-full flex items-center justify-center">3</span>
              </button>
            </div>
            {/* Profile dropdown */}
            <div className="relative">
              <button
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className="w-9 h-9 bg-[#2E86DE] rounded-xl flex items-center justify-center text-white text-xs font-bold cursor-pointer hover:bg-[#1a6cbf] transition-colors"
              >
                {adminInitials}
              </button>
              {profileMenuOpen && (
                <div className="absolute right-0 top-12 w-48 bg-white rounded-xl border border-[#D8E2EE] shadow-lg shadow-black/10 py-1 z-50">
                  <div className="px-4 py-2.5 border-b border-[#D8E2EE]">
                    <p className="text-xs font-semibold text-[#1E3A5F] truncate">{adminName}</p>
                    <p className="text-[10px] text-[#6B7C93] truncate">Administrator</p>
                  </div>
                  <button
                    onClick={() => { setProfileMenuOpen(false); navigate("/admin/settings"); }}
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

        {/* ── Page Content ── */}
        <main className="flex-1 p-6 overflow-y-auto">

          {/* Toast */}
          {toast && (
            <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-semibold transition-all duration-300
              ${toast.type === "error" ? "bg-red-500 text-white" : "bg-emerald-500 text-white"}`}>
              <span>{toast.type === "error" ? "🗑" : "✓"}</span>
              {toast.msg}
            </div>
          )}

          {/* Page Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-[#1E3A5F]">Job Listings</h1>
              <p className="text-[#6B7C93] text-sm mt-0.5">Manage all posted jobs across the platform</p>
            </div>
          </div>

          {/* Loading state */}
          {loading && (
            <div className="flex items-center justify-center py-16">
              <div className="w-8 h-8 border-4 border-[#2E86DE] border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {/* ── Stats Row ── */}
          {!loading && <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[
              { label: "Total Jobs",    value: jobs.length,  icon: "💼", color: "bg-[#EBF4FF] text-[#2E86DE]"  },
              { label: "Active",        value: totalActive,  icon: "✅", color: "bg-emerald-50 text-emerald-600" },
              { label: "Paused",        value: totalPaused,  icon: "⏸", color: "bg-amber-50 text-amber-600"    },
              { label: "Total Applies", value: totalApps,    icon: "📋", color: "bg-purple-50 text-purple-600"  },
            ].map(({ label, value, icon, color }) => (
              <div key={label} className="bg-white rounded-2xl border border-[#D8E2EE] p-4 flex items-center gap-4">
                <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center text-lg flex-shrink-0`}>{icon}</div>
                <div>
                  <div className="text-xl font-bold text-[#1E3A5F]">{value.toLocaleString()}</div>
                  <div className="text-xs text-[#6B7C93]">{label}</div>
                </div>
              </div>
            ))}
          </div>}

          {/* ── Filters ── */}
          <div className="bg-white rounded-2xl border border-[#D8E2EE] p-4 mb-5 flex flex-wrap gap-3 items-center">
            {/* Search */}
            <div className="flex items-center gap-2 bg-[#F4F6F9] border border-[#D8E2EE] rounded-xl px-3 py-2 flex-1 min-w-48">
              <svg className="w-4 h-4 text-[#6B7C93] flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input
                type="text"
                placeholder="Search title or company…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-transparent outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] w-full"
              />
              {search && (
                <button onClick={() => setSearch("")} className="text-[#6B7C93] hover:text-[#1E3A5F]">
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              )}
            </div>

            {/* Category */}
            <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)} className="text-sm text-[#6B7C93] border border-[#D8E2EE] rounded-xl px-3 py-2 outline-none bg-white hover:border-[#2E86DE] transition-colors cursor-pointer">
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>

            {/* Status */}
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="text-sm text-[#6B7C93] border border-[#D8E2EE] rounded-xl px-3 py-2 outline-none bg-white hover:border-[#2E86DE] transition-colors cursor-pointer">
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>

            {/* Type */}
            <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="text-sm text-[#6B7C93] border border-[#D8E2EE] rounded-xl px-3 py-2 outline-none bg-white hover:border-[#2E86DE] transition-colors cursor-pointer">
              {JOB_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>

            {/* Sort */}
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="text-sm text-[#6B7C93] border border-[#D8E2EE] rounded-xl px-3 py-2 outline-none bg-white hover:border-[#2E86DE] transition-colors cursor-pointer">
              {["Newest", "Most Applied", "A – Z"].map((s) => <option key={s}>{s}</option>)}
            </select>

            {/* Clear */}
            {(search || filterCat !== "All" || filterStatus !== "All" || filterType !== "All") && (
              <button onClick={() => dispatch(resetJobsFilters())} className="text-xs text-red-400 hover:text-red-600 font-medium border border-red-200 hover:border-red-400 px-3 py-2 rounded-xl transition-all">
                ✕ Clear
              </button>
            )}
          </div>

          {/* ── Bulk Actions Bar ── */}
          {selected.length > 0 && (
            <div className="bg-[#1E3A5F] text-white rounded-2xl px-5 py-3 mb-4 flex items-center justify-between">
              <span className="text-sm font-medium">{selected.length} job{selected.length > 1 ? "s" : ""} selected</span>
              <div className="flex gap-2">
                <button onClick={() => { setJobs((p) => p.map((j) => selected.includes(j.id) ? { ...j, status: "Active" } : j)); showToast("Jobs activated."); }} className="text-xs font-semibold bg-emerald-500 hover:bg-emerald-600 px-3 py-1.5 rounded-lg transition-colors">Activate</button>
                <button onClick={() => { setJobs((p) => p.map((j) => selected.includes(j.id) ? { ...j, status: "Paused" } : j)); showToast("Jobs paused.", "error"); }} className="text-xs font-semibold bg-amber-400 hover:bg-amber-500 text-[#1E3A5F] px-3 py-1.5 rounded-lg transition-colors">Pause</button>
                <button onClick={handleBulkDelete} className="text-xs font-semibold bg-red-500 hover:bg-red-600 px-3 py-1.5 rounded-lg transition-colors">Delete Selected</button>
                <button onClick={() => setSelected([])} className="text-xs font-semibold bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors">Cancel</button>
              </div>
            </div>
          )}

          {/* ── Table ── */}
          <div className="bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden">
            {/* Result count */}
            <div className="px-5 py-3.5 border-b border-[#F4F6F9] flex items-center justify-between">
              <span className="text-xs text-[#6B7C93]">Showing <span className="font-semibold text-[#1E3A5F]">{filtered.length}</span> of <span className="font-semibold text-[#1E3A5F]">{jobs.length}</span> jobs</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead>
                  <tr className="bg-[#F4F6F9]">
                    <th className="px-5 py-3">
                      <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} className="accent-[#2E86DE] w-4 h-4 cursor-pointer" />
                    </th>
                    {["Job", "Category", "Type", "Location", "Salary", "Applications", "Featured", "Status", "Posted", "Actions"].map((h) => (
                      <th key={h} className="text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider px-3 py-3 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F6F9]">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="text-center py-20">
                        <div className="text-4xl mb-3">💼</div>
                        <p className="text-sm font-semibold text-[#1E3A5F] mb-1">No jobs found</p>
                        <p className="text-xs text-[#6B7C93]">Try adjusting your filters.</p>
                      </td>
                    </tr>
                  ) : filtered.map((job) => (
                    <tr key={job.id} className={`hover:bg-[#F8FBFF] transition-colors ${selected.includes(job.id) ? "bg-[#EBF4FF]" : ""}`}>
                      {/* Checkbox */}
                      <td className="px-5 py-3.5">
                        <input type="checkbox" checked={selected.includes(job.id)} onChange={() => toggleSelect(job.id)} className="accent-[#2E86DE] w-4 h-4 cursor-pointer" />
                      </td>

                      {/* Job */}
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 ${job.logoColor} rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>{job.logo}</div>
                          <div>
                            <div className="text-xs font-semibold text-[#1E3A5F] max-w-[160px] truncate">{job.title}</div>
                            <div className="text-[10px] text-[#6B7C93]">{job.company}</div>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-3 py-3.5">
                        <span className="text-xs text-[#6B7C93] bg-[#F4F6F9] px-2 py-0.5 rounded-lg">{job.category}</span>
                      </td>

                      {/* Type */}
                      <td className="px-3 py-3.5">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full
                          ${job.type === "Full-time" ? "bg-[#EBF4FF] text-[#2E86DE]" : job.type === "Contract" ? "bg-purple-50 text-purple-600" : "bg-amber-50 text-amber-600"}`}>
                          {job.type}
                        </span>
                      </td>

                      {/* Location */}
                      <td className="px-3 py-3.5 text-xs text-[#6B7C93] max-w-[120px] truncate">{job.location}</td>

                      {/* Salary */}
                      <td className="px-3 py-3.5 text-xs font-semibold text-[#1E3A5F] whitespace-nowrap">{job.salary}</td>

                      {/* Applications */}
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-[#1E3A5F]">{job.applications}</span>
                          <div className="h-1.5 w-12 bg-[#F4F6F9] rounded-full overflow-hidden">
                            <div className="h-full bg-[#2E86DE] rounded-full" style={{ width: `${Math.min((job.applications / 65) * 100, 100)}%` }} />
                          </div>
                        </div>
                      </td>

                      {/* Featured toggle */}
                      <td className="px-3 py-3.5">
                        <button onClick={() => toggleFeatured(job.id)} className={`w-8 h-4 rounded-full relative transition-colors duration-200 ${job.featured ? "bg-[#2E86DE]" : "bg-[#D8E2EE]"}`}>
                          <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full shadow transition-all duration-200 ${job.featured ? "left-4" : "left-0.5"}`} />
                        </button>
                      </td>

                      {/* Status */}
                      <td className="px-3 py-3.5"><StatusBadge status={job.status} /></td>

                      {/* Posted */}
                      <td className="px-3 py-3.5 text-[10px] text-[#6B7C93] whitespace-nowrap">{job.posted}</td>

                      {/* Actions */}
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-1.5">
                          {/* Edit */}
                          <button onClick={() => openEdit(job)} title="Edit" className="w-7 h-7 flex items-center justify-center rounded-lg border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] hover:bg-[#EBF4FF] transition-all">
                            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                          </button>
                          {/* Pause / Activate */}
                          <button onClick={() => toggleStatus(job.id)} title={job.status === "Active" ? "Pause" : "Activate"} className={`w-7 h-7 flex items-center justify-center rounded-lg border transition-all
                            ${job.status === "Active"
                              ? "border-amber-200 text-amber-500 hover:bg-amber-50"
                              : "border-emerald-200 text-emerald-500 hover:bg-emerald-50"}`}>
                            {job.status === "Active"
                              ? <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                              : <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>}
                          </button>
                          {/* Delete */}
                          <button onClick={() => setDeleteConfirm(job.id)} title="Delete" className="w-7 h-7 flex items-center justify-center rounded-lg border border-red-200 text-red-400 hover:bg-red-50 hover:text-red-600 transition-all">
                            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {filtered.length > 0 && (
              <div className="px-5 py-4 border-t border-[#F4F6F9] flex items-center justify-between">
                <span className="text-xs text-[#6B7C93]">Page 1 of 1</span>
                <div className="flex gap-1.5">
                  <button className="w-8 h-8 flex items-center justify-center rounded-lg border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] transition-all">
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
                  </button>
                  <button className="w-8 h-8 rounded-lg text-xs font-semibold bg-[#2E86DE] text-white">1</button>
                  <button className="w-8 h-8 flex items-center justify-center rounded-lg border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] transition-all">
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* ══ ADD / EDIT MODAL ═════════════════════════════════════════ */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setModalOpen(false)} />

          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden">
            {/* Modal header */}
            <div className="bg-gradient-to-r from-[#1E3A5F] to-[#16304f] px-6 py-5 flex items-center justify-between">
              <div>
                <h2 className="text-white font-bold text-base">{editJob ? "Edit Job Listing" : "Post New Job"}</h2>
                <p className="text-white/50 text-xs mt-0.5">{editJob ? "Update the job details below." : "Fill in the details to publish a new role."}</p>
              </div>
              <button onClick={() => setModalOpen(false)} className="text-white/60 hover:text-white transition-colors">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            {/* Form */}
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-[#1E3A5F] mb-1.5">Job Title *</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Senior Frontend Developer"
                  className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] placeholder-[#aab8cb] outline-none focus:border-[#2E86DE] focus:ring-2 focus:ring-[#2E86DE]/20 transition-all" />
              </div>

              {/* Company */}
              <div>
                <label className="block text-xs font-semibold text-[#1E3A5F] mb-1.5">Company Name *</label>
                <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })}
                  placeholder="e.g. Stripe"
                  className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] placeholder-[#aab8cb] outline-none focus:border-[#2E86DE] focus:ring-2 focus:ring-[#2E86DE]/20 transition-all" />
              </div>

              {/* Category + Type */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E3A5F] mb-1.5">Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] outline-none focus:border-[#2E86DE] focus:ring-2 focus:ring-[#2E86DE]/20 transition-all bg-white cursor-pointer">
                    {CATEGORIES.filter((c) => c !== "All").map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E3A5F] mb-1.5">Job Type</label>
                  <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] outline-none focus:border-[#2E86DE] focus:ring-2 focus:ring-[#2E86DE]/20 transition-all bg-white cursor-pointer">
                    {["Full-time", "Part-time", "Contract", "Internship"].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              {/* Location + Salary */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E3A5F] mb-1.5">Location *</label>
                  <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="e.g. Remote"
                    className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] placeholder-[#aab8cb] outline-none focus:border-[#2E86DE] focus:ring-2 focus:ring-[#2E86DE]/20 transition-all" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E3A5F] mb-1.5">Salary Range *</label>
                  <input value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })}
                    placeholder="e.g. $80k–$120k"
                    className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] placeholder-[#aab8cb] outline-none focus:border-[#2E86DE] focus:ring-2 focus:ring-[#2E86DE]/20 transition-all" />
                </div>
              </div>

              {/* Status + Featured */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E3A5F] mb-1.5">Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] outline-none focus:border-[#2E86DE] focus:ring-2 focus:ring-[#2E86DE]/20 transition-all bg-white cursor-pointer">
                    {["Active", "Paused", "Closed"].map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className="flex flex-col justify-end">
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <div onClick={() => setForm({ ...form, featured: !form.featured })}
                      className={`w-10 h-5 rounded-full relative transition-colors duration-200 cursor-pointer flex-shrink-0 ${form.featured ? "bg-[#2E86DE]" : "bg-[#D8E2EE]"}`}>
                      <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all duration-200 ${form.featured ? "left-5" : "left-0.5"}`} />
                    </div>
                    <span className="text-xs font-semibold text-[#1E3A5F]">Featured</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Modal footer */}
            <div className="px-6 py-4 border-t border-[#D8E2EE] flex justify-end gap-3">
              <button onClick={() => setModalOpen(false)} className="text-sm font-semibold text-[#6B7C93] border border-[#D8E2EE] px-5 py-2.5 rounded-xl hover:border-[#1E3A5F] hover:text-[#1E3A5F] transition-all">
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={!form.title || !form.company || !form.location || !form.salary}
                className="text-sm font-semibold bg-[#2E86DE] hover:bg-[#1a6cbf] text-white px-6 py-2.5 rounded-xl transition-all shadow-md shadow-[#2E86DE]/30 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {editJob ? "Save Changes" : "Post Job"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══ DELETE CONFIRM MODAL ═════════════════════════════════════ */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setDeleteConfirm(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 text-center">
            <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">🗑</div>
            <h3 className="text-base font-bold text-[#1E3A5F] mb-2">Delete Job Listing?</h3>
            <p className="text-sm text-[#6B7C93] mb-6">This action cannot be undone. The listing and all its applications will be permanently removed.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 text-sm font-semibold text-[#6B7C93] border border-[#D8E2EE] py-2.5 rounded-xl hover:border-[#1E3A5F] transition-all">Cancel</button>
              <button onClick={() => handleDelete(deleteConfirm)} className="flex-1 text-sm font-semibold bg-red-500 hover:bg-red-600 text-white py-2.5 rounded-xl transition-all shadow-md">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminJobListings;
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
  setApplicationsSearch, setApplicationsFilterStatus, setApplicationsFilterType, resetApplicationsFilters,
} from "../store/slices/adminSlice";
import { getAdminApplicationsAPI, deleteAdminApplicationAPI, updateAdminApplicationStatusAPI } from "../services/allAPIs";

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

// ── Mock Applications ──────────────────────────────────────────────
const INITIAL_APPLICATIONS = [
  { id: 1,  applicant: "Sarah Johnson",  avatar: "SJ", avatarColor: "bg-[#635BFF]", email: "sarah@email.com",   job: "Senior Frontend Developer", company: "Stripe",      companyLogo: "S", companyColor: "bg-[#635BFF]", status: "Reviewing",   date: "Feb 22, 2026", type: "Full-time", location: "Remote",              score: 92, note: "" },
  { id: 2,  applicant: "Marcus Lee",     avatar: "ML", avatarColor: "bg-[#FF5A5F]", email: "marcus@email.com",  job: "Product Manager",           company: "Notion",      companyLogo: "N", companyColor: "bg-[#000000]", status: "Shortlisted", date: "Feb 22, 2026", type: "Full-time", location: "San Francisco, CA",  score: 88, note: "" },
  { id: 3,  applicant: "Aisha Patel",    avatar: "AP", avatarColor: "bg-[#14B8A6]", email: "aisha@email.com",   job: "Data Scientist",            company: "Airbnb",      companyLogo: "A", companyColor: "bg-[#FF5A5F]", status: "Hired",       date: "Feb 21, 2026", type: "Full-time", location: "Hybrid · Austin TX", score: 96, note: "Exceptional candidate" },
  { id: 4,  applicant: "Tom Nguyen",     avatar: "TN", avatarColor: "bg-[#F24E1E]", email: "tom@email.com",     job: "UX Designer",               company: "Figma",       companyLogo: "F", companyColor: "bg-[#F24E1E]", status: "Rejected",    date: "Feb 21, 2026", type: "Full-time", location: "New York, NY",       score: 61, note: "Not enough experience" },
  { id: 5,  applicant: "Lily Chen",      avatar: "LC", avatarColor: "bg-[#5E6AD2]", email: "lily@email.com",    job: "DevOps Engineer",           company: "Vercel",      companyLogo: "V", companyColor: "bg-[#171717]", status: "Applied",     date: "Feb 20, 2026", type: "Contract",  location: "Remote",              score: 79, note: "" },
  { id: 6,  applicant: "James Rivera",   avatar: "JR", avatarColor: "bg-[#0ea5e9]", email: "james@email.com",   job: "Marketing Lead",            company: "Linear",      companyLogo: "L", companyColor: "bg-[#5E6AD2]", status: "Reviewing",   date: "Feb 20, 2026", type: "Full-time", location: "Remote",              score: 84, note: "" },
  { id: 7,  applicant: "Nina Patel",     avatar: "NP", avatarColor: "bg-[#FF6B35]", email: "nina@email.com",    job: "Backend Engineer",          company: "PlanetScale", companyLogo: "P", companyColor: "bg-[#0ea5e9]", status: "Shortlisted", date: "Feb 19, 2026", type: "Full-time", location: "Remote",              score: 91, note: "" },
  { id: 8,  applicant: "Derek Hall",     avatar: "DH", avatarColor: "bg-[#96BF48]", email: "derek@email.com",   job: "Brand Designer",            company: "Loom",        companyLogo: "L", companyColor: "bg-[#625DF5]", status: "Applied",     date: "Feb 18, 2026", type: "Full-time", location: "San Francisco, CA",  score: 73, note: "" },
  { id: 9,  applicant: "Priya Mehta",    avatar: "PM", avatarColor: "bg-[#EC4899]", email: "priya@email.com",   job: "Content Strategist",        company: "Buffer",      companyLogo: "B", companyColor: "bg-[#168EEA]", status: "Rejected",    date: "Feb 17, 2026", type: "Part-time", location: "Remote",              score: 58, note: "Portfolio didn't match" },
  { id: 10, applicant: "Lucas Ferreira", avatar: "LF", avatarColor: "bg-[#8B5CF6]", email: "lucas@email.com",   job: "Financial Analyst",         company: "Brex",        companyLogo: "B", companyColor: "bg-[#1a1a1a]", status: "Hired",       date: "Feb 16, 2026", type: "Full-time", location: "New York, NY",       score: 94, note: "Strong background in FP&A" },
  { id: 11, applicant: "Chloe Martin",   avatar: "CM", avatarColor: "bg-[#F59E0B]", email: "chloe@email.com",   job: "iOS Developer",             company: "Superwall",   companyLogo: "S", companyColor: "bg-[#FF6B35]", status: "Reviewing",   date: "Feb 15, 2026", type: "Full-time", location: "Remote",              score: 81, note: "" },
  { id: 12, applicant: "Omar Hassan",    avatar: "OH", avatarColor: "bg-[#1E3A5F]", email: "omar@email.com",    job: "HR Manager",                company: "Remote.com",  companyLogo: "R", companyColor: "bg-[#14B8A6]", status: "Shortlisted", date: "Feb 14, 2026", type: "Full-time", location: "Remote",              score: 87, note: "" },
];

const STATUSES  = ["All", "Applied", "Reviewing", "Shortlisted", "Hired", "Rejected"];
const JOB_TYPES = ["All", "Full-time", "Part-time", "Contract"];
const APP_AVATAR_COLORS = ["bg-[#635BFF]","bg-[#FF5A5F]","bg-[#14B8A6]","bg-[#F24E1E]","bg-[#5E6AD2]","bg-[#0ea5e9]","bg-[#8B5CF6]","bg-[#F59E0B]","bg-[#EC4899]","bg-[#96BF48]"];
const COMP_COLORS = ["bg-[#635BFF]","bg-[#000000]","bg-[#FF5A5F]","bg-[#F24E1E]","bg-[#5E6AD2]","bg-[#168EEA]"];
const BACKEND_TO_UI = { Pending:"Applied", Reviewed:"Reviewing", Shortlisted:"Shortlisted", Interviewed:"Shortlisted", Offered:"Hired", Hired:"Hired", Rejected:"Rejected", Withdrawn:"Rejected" };
const UI_TO_BACKEND = { Applied:"Pending", Reviewing:"Reviewed", Shortlisted:"Shortlisted", Hired:"Offered", Rejected:"Rejected" };
const mapApplication = (a, i) => ({
  id: a._id,
  applicant: a.applicant?.name || "Unknown",
  avatar: (a.applicant?.name || "?").split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2),
  avatarColor: APP_AVATAR_COLORS[i % APP_AVATAR_COLORS.length],
  email: a.applicant?.email || "",
  job: a.job?.title || "N/A",
  company: a.job?.company || "—",
  companyLogo: (a.job?.company || "J")[0].toUpperCase(),
  companyColor: COMP_COLORS[i % COMP_COLORS.length],
  status: BACKEND_TO_UI[a.status] || "Applied",
  date: a.appliedAt ? new Date(a.appliedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—",
  type: a.job?.jobType || "Full-time",
  location: a.applicant?.address || a.job?.location || "—",
  score: 0,
  note: a.notes || "",
});

// ── Status Badge ───────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const s = {
    Applied:     "bg-[#F4F6F9] text-[#6B7C93] border border-[#D8E2EE]",
    Reviewing:   "bg-[#EBF4FF] text-[#2E86DE] border border-[#2E86DE]/20",
    Shortlisted: "bg-purple-50 text-purple-600 border border-purple-200",
    Hired:       "bg-emerald-50 text-emerald-600 border border-emerald-200",
    Rejected:    "bg-red-50 text-red-500 border border-red-200",
  };
  return (
    <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${s[status] ?? s.Applied}`}>
      {status}
    </span>
  );
};

// ── Score Bar ──────────────────────────────────────────────────────
const ScoreBar = ({ score }) => {
  const color =
    score >= 90 ? "bg-emerald-500" :
    score >= 75 ? "bg-[#2E86DE]" :
    score >= 60 ? "bg-amber-400" :
    "bg-red-400";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-[#D8E2EE] rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all duration-500`} style={{ width: `${score}%` }} />
      </div>
      <span className="text-xs font-bold text-[#1E3A5F] w-7 text-right">{score}</span>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════
const AdminApplications = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen]     = useState(true);
  const [activeNav, setActiveNav]         = useState("Applications");
  const [applications, setApplications]   = useState([]);
  const [loading, setLoading]             = useState(true);
  const dispatch = useDispatch();
  const search       = useSelector((s) => s.admin.applicationsSearch);
  const filterStatus = useSelector((s) => s.admin.applicationsFilterStatus);
  const filterType   = useSelector((s) => s.admin.applicationsFilterType);
  const setSearch       = (v) => dispatch(setApplicationsSearch(v));
  const setFilterStatus = (v) => dispatch(setApplicationsFilterStatus(v));
  const setFilterType   = (v) => dispatch(setApplicationsFilterType(v));
  const [sortBy, setSortBy]               = useState("Newest");
  const [selected, setSelected]           = useState([]);
  const [detailApp, setDetailApp]         = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [notifOpen, setNotifOpen]         = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [toast, setToast]                 = useState(null);

  const adminUser = JSON.parse(sessionStorage.getItem("user") || "null");
  const adminName = adminUser?.name || "Admin";
  const adminInitials = adminName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/");
  };
  const [statusModal, setStatusModal]     = useState(null); // { id, current }
  const [noteModal, setNoteModal]         = useState(null); // { id, note }
  const [noteText, setNoteText]           = useState("");

  // ── Load applications ────────────────────────────────────────────
  useEffect(() => {
    getAdminApplicationsAPI()
      .then((res) => { if (res?.data?.applications) setApplications(res.data.applications.map(mapApplication)); })
      .catch(() => showToast("Failed to load applications.", "error"))
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Filter & sort ────────────────────────────────────────────────
  const filtered = applications
    .filter((a) => {
      const s = search.toLowerCase();
      return (
        (a.applicant.toLowerCase().includes(s) ||
          a.job.toLowerCase().includes(s) ||
          a.company.toLowerCase().includes(s) ||
          a.email.toLowerCase().includes(s)) &&
        (filterStatus === "All" || a.status === filterStatus) &&
        (filterType   === "All" || a.type   === filterType)
      );
    })
    .sort((a, b) => {
      if (sortBy === "Newest")    return b.id - a.id;
      if (sortBy === "Oldest")    return a.id - b.id;
      if (sortBy === "Top Score") return b.score - a.score;
      if (sortBy === "A – Z")     return a.applicant.localeCompare(b.applicant);
      return 0;
    });

  // ── Toast ─────────────────────────────────────────────────────────
  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // ── Select ────────────────────────────────────────────────────────
  const allSelected = filtered.length > 0 && filtered.every((a) => selected.includes(a.id));
  const toggleAll   = () => setSelected(allSelected ? [] : filtered.map((a) => a.id));
  const toggleOne   = (id) =>
    setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  // ── Delete ────────────────────────────────────────────────────────
  const handleDelete = (id) => {
    deleteAdminApplicationAPI(id)
      .then(() => { setApplications((p) => p.filter((a) => a.id !== id)); setDeleteConfirm(null); if (detailApp?.id === id) setDetailApp(null); showToast("Application removed.", "error"); })
      .catch(() => showToast("Failed to delete.", "error"));
  };
  const handleBulkDelete = () => {
    Promise.all(selected.map((id) => deleteAdminApplicationAPI(id)))
      .then(() => { setApplications((p) => p.filter((a) => !selected.includes(a.id))); showToast(`${selected.length} application${selected.length > 1 ? "s" : ""} removed.`, "error"); setSelected([]); })
      .catch(() => showToast("Bulk delete failed.", "error"));
  };

  // ── Change status ─────────────────────────────────────────────────
  const handleStatusChange = (id, newStatus) => {
    updateAdminApplicationStatusAPI(id, { status: UI_TO_BACKEND[newStatus] || newStatus })
      .then(() => {
        setApplications((p) => p.map((a) => (a.id === id ? { ...a, status: newStatus } : a)));
        setStatusModal(null);
        showToast(`Status updated to ${newStatus}.`);
        if (detailApp?.id === id) setDetailApp((prev) => ({ ...prev, status: newStatus }));
      })
      .catch(() => showToast("Failed to update status.", "error"));
  };

  // ── Save note ─────────────────────────────────────────────────────
  const handleSaveNote = (id) => {
    setApplications((p) => p.map((a) => (a.id === id ? { ...a, note: noteText } : a)));
    setNoteModal(null);
    showToast("Note saved.");
    if (detailApp?.id === id) setDetailApp((prev) => ({ ...prev, note: noteText }));
  };

  // ── Stats ─────────────────────────────────────────────────────────
  const totalApplied     = applications.filter((a) => a.status === "Applied").length;
  const totalReviewing   = applications.filter((a) => a.status === "Reviewing").length;
  const totalShortlisted = applications.filter((a) => a.status === "Shortlisted").length;
  const totalHired       = applications.filter((a) => a.status === "Hired").length;

  return (
    <div className="min-h-screen bg-[#F4F6F9] font-sans text-[#1E3A5F] flex">

      {/* ══ SIDEBAR ══════════════════════════════════════════════════ */}
      <aside className={`${sidebarOpen ? "w-56" : "w-16"} bg-gradient-to-b from-[#1E3A5F] to-[#0f2240] flex-shrink-0 flex flex-col transition-all duration-300 z-20 min-h-screen`}>
        {/* Logo */}
        <div className="h-16 flex items-center px-4 border-b border-white/10 gap-3 overflow-hidden">
          <div className="w-8 h-8 bg-[#2E86DE] rounded-lg flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
              <path d="M20 6h-2.18c.07-.44.18-.88.18-1.35C18 2.99 16.54 1.5 14.72 1.5c-1.22 0-2.3.72-2.97 1.8L12 4.35l-.75-1.05C10.58 2.22 9.5 1.5 8.28 1.5 6.46 1.5 5 2.99 5 4.65c0 .47.11.91.18 1.35H3c-1.1 0-2 .9-2 2v13c0 1.1.9 2 2 2h17c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z" />
            </svg>
          </div>
          {sidebarOpen && <span className="text-white font-bold text-sm tracking-wide whitespace-nowrap">TalentBridge</span>}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 space-y-1 px-2">
          {SIDEBAR_ITEMS.map(({ icon, label, path }) => (
            <button
              key={label}
              onClick={() => navigate(path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150
                ${activeNav === label
                  ? "bg-[#2E86DE] text-white shadow-lg shadow-[#2E86DE]/30"
                  : "text-white/50 hover:bg-white/10 hover:text-white"}`}
            >
              <span className="text-base flex-shrink-0">{icon}</span>
              {sidebarOpen && <span className="text-sm font-medium whitespace-nowrap">{label}</span>}
            </button>
          ))}
        </nav>

        {/* Admin profile */}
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

      {/* ══ MAIN ═════════════════════════════════════════════════════ */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* ── Top Bar ── */}
        <header className="h-16 bg-white border-b border-[#D8E2EE] flex items-center justify-between px-6 sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="text-[#6B7C93] hover:text-[#1E3A5F] transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-[#6B7C93]">Admin</span>
              <svg className="w-3.5 h-3.5 text-[#D8E2EE]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>
              <span className="font-semibold text-[#1E3A5F]">Applications</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 bg-[#F4F6F9] border border-[#D8E2EE] rounded-xl px-3 py-2 w-52">
              <svg className="w-4 h-4 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input type="text" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} className="bg-transparent outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] w-full" />
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative w-9 h-9 flex items-center justify-center rounded-xl border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] transition-all"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#2E86DE] text-white text-[9px] font-bold rounded-full flex items-center justify-center">5</span>
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-12 w-72 bg-white border border-[#D8E2EE] rounded-2xl shadow-xl shadow-black/10 z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#D8E2EE] flex items-center justify-between">
                    <span className="text-sm font-bold text-[#1E3A5F]">Notifications</span>
                    <span className="text-xs text-[#2E86DE] font-medium cursor-pointer hover:underline">Mark all read</span>
                  </div>
                  {[
                    { icon: "📋", text: "New application from Sarah Johnson", time: "5m ago",  color: "bg-[#EBF4FF]" },
                    { icon: "✅", text: "Aisha Patel marked as Hired",         time: "1h ago",  color: "bg-emerald-50" },
                    { icon: "📋", text: "New application for Backend Engineer", time: "2h ago",  color: "bg-[#EBF4FF]" },
                    { icon: "⚠️", text: "Application flagged for review",       time: "3h ago",  color: "bg-red-50" },
                    { icon: "📋", text: "Lucas Ferreira hired at Brex",         time: "5h ago",  color: "bg-emerald-50" },
                  ].map((n, i) => (
                    <div key={i} className="px-4 py-3 flex items-start gap-3 hover:bg-[#F4F6F9] transition-colors cursor-pointer border-b border-[#F4F6F9] last:border-0">
                      <div className={`w-8 h-8 ${n.color} rounded-lg flex items-center justify-center flex-shrink-0 text-sm`}>{n.icon}</div>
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

        {/* ── Content ── */}
        <main className="flex-1 p-6 overflow-y-auto">

          {/* Toast */}
          {toast && (
            <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-semibold transition-all duration-300
              ${toast.type === "error" ? "bg-red-500 text-white" : "bg-emerald-500 text-white"}`}>
              <span>{toast.type === "error" ? "🗑" : "✓"}</span>
              {toast.msg}
            </div>
          )}

          {/* Page header */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-[#1E3A5F]">Application Tracker</h1>
              <p className="text-[#6B7C93] text-sm mt-0.5">Review and manage all job applications across the platform</p>
            </div>
            <button className="flex items-center gap-2 bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-all duration-200 shadow-md shadow-[#2E86DE]/30 hover:-translate-y-0.5">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Export CSV
            </button>
          </div>

          {/* ── Stats ── */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[
              { label: "Total",       value: applications.length, icon: "📋", change: `+${applications.length}`, color: "bg-[#EBF4FF] text-[#2E86DE]",   badgeColor: "bg-[#EBF4FF] text-[#2E86DE]"   },
              { label: "Reviewing",   value: totalReviewing,      icon: "🔍", change: `+${totalReviewing}`,      color: "bg-amber-50 text-amber-500",      badgeColor: "bg-amber-50 text-amber-600"      },
              { label: "Shortlisted", value: totalShortlisted,    icon: "⭐", change: `+${totalShortlisted}`,   color: "bg-purple-50 text-purple-600",    badgeColor: "bg-purple-50 text-purple-600"    },
              { label: "Hired",       value: totalHired,          icon: "✅", change: `+${totalHired}`,         color: "bg-emerald-50 text-emerald-600",  badgeColor: "bg-emerald-50 text-emerald-600"  },
            ].map(({ label, value, icon, color }) => (
              <div key={label} className="bg-white rounded-2xl border border-[#D8E2EE] p-4 flex items-center gap-4 hover:shadow-md hover:shadow-[#2E86DE]/5 transition-all">
                <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center text-lg flex-shrink-0`}>{icon}</div>
                <div>
                  <div className="text-xl font-bold text-[#1E3A5F]">{value}</div>
                  <div className="text-xs text-[#6B7C93]">{label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* ── Pipeline Overview ── */}
          <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5 mb-5">
            <h2 className="text-sm font-bold text-[#1E3A5F] mb-4">Application Pipeline</h2>
            <div className="flex items-center gap-2">
              {[
                { label: "Applied",     count: totalApplied,     color: "bg-[#D8E2EE]",    textColor: "text-[#6B7C93]"    },
                { label: "Reviewing",   count: totalReviewing,   color: "bg-amber-400",    textColor: "text-amber-700"    },
                { label: "Shortlisted", count: totalShortlisted, color: "bg-purple-500",   textColor: "text-purple-700"   },
                { label: "Hired",       count: totalHired,       color: "bg-emerald-500",  textColor: "text-emerald-700"  },
                { label: "Rejected",    count: applications.filter((a) => a.status === "Rejected").length, color: "bg-red-400", textColor: "text-red-600" },
              ].map(({ label, count, color, textColor }, i, arr) => (
                <div key={label} className="flex items-center flex-1 min-w-0">
                  <div className="flex-1 flex flex-col items-center gap-1.5">
                    <div className={`w-full h-2 ${color} rounded-full`} style={{ opacity: count === 0 ? 0.3 : 1 }} />
                    <div className="text-center">
                      <div className={`text-xs font-bold ${textColor}`}>{count}</div>
                      <div className="text-[10px] text-[#6B7C93] whitespace-nowrap hidden sm:block">{label}</div>
                    </div>
                  </div>
                  {i < arr.length - 1 && (
                    <svg className="w-4 h-4 text-[#D8E2EE] flex-shrink-0 mx-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* ── Filters ── */}
          <div className="bg-white rounded-2xl border border-[#D8E2EE] p-4 mb-5 flex flex-wrap gap-3 items-center">
            <div className="flex items-center gap-2 bg-[#F4F6F9] border border-[#D8E2EE] rounded-xl px-3 py-2 flex-1 min-w-48">
              <svg className="w-4 h-4 text-[#6B7C93] flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text" placeholder="Search applicant, job or company…"
                value={search} onChange={(e) => setSearch(e.target.value)}
                className="bg-transparent outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] w-full"
              />
              {search && (
                <button onClick={() => setSearch("")} className="text-[#6B7C93] hover:text-[#1E3A5F]">
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </div>

            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
              className="text-sm text-[#6B7C93] border border-[#D8E2EE] rounded-xl px-3 py-2 outline-none bg-white hover:border-[#2E86DE] transition-colors cursor-pointer">
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>

            <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
              className="text-sm text-[#6B7C93] border border-[#D8E2EE] rounded-xl px-3 py-2 outline-none bg-white hover:border-[#2E86DE] transition-colors cursor-pointer">
              {JOB_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>

            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}
              className="text-sm text-[#6B7C93] border border-[#D8E2EE] rounded-xl px-3 py-2 outline-none bg-white hover:border-[#2E86DE] transition-colors cursor-pointer">
              {["Newest", "Oldest", "Top Score", "A – Z"].map((s) => <option key={s}>{s}</option>)}
            </select>

            {(search || filterStatus !== "All" || filterType !== "All") && (
              <button
                onClick={() => dispatch(resetApplicationsFilters())}
                className="text-xs text-red-400 hover:text-red-600 font-medium border border-red-200 hover:border-red-400 px-3 py-2 rounded-xl transition-all"
              >
                ✕ Clear
              </button>
            )}
          </div>

          {/* ── Bulk Bar ── */}
          {selected.length > 0 && (
            <div className="bg-[#1E3A5F] text-white rounded-2xl px-5 py-3 mb-4 flex items-center justify-between shadow-lg shadow-[#1E3A5F]/20">
              <span className="text-sm font-semibold">
                {selected.length} application{selected.length > 1 ? "s" : ""} selected
              </span>
              <div className="flex items-center gap-2">
                <button onClick={() => setSelected([])} className="text-xs text-white/60 hover:text-white px-3 py-1.5 rounded-lg hover:bg-white/10 transition-all">
                  Deselect
                </button>
                <button onClick={handleBulkDelete} className="text-xs text-white bg-red-500 hover:bg-red-600 px-3 py-1.5 rounded-lg font-semibold transition-all">
                  🗑 Delete Selected
                </button>
              </div>
            </div>
          )}

          {/* ── Table ── */}
          <div className="bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#D8E2EE] bg-[#F4F6F9]">
                    <th className="px-4 py-3 text-left w-10">
                      <input type="checkbox" checked={allSelected} onChange={toggleAll}
                        className="rounded border-[#D8E2EE] accent-[#2E86DE] cursor-pointer" />
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-[#6B7C93] uppercase tracking-wider">Applicant</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-[#6B7C93] uppercase tracking-wider">Position</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-[#6B7C93] uppercase tracking-wider hidden md:table-cell">Company</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-[#6B7C93] uppercase tracking-wider hidden lg:table-cell">Match Score</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-[#6B7C93] uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-[#6B7C93] uppercase tracking-wider hidden xl:table-cell">Applied</th>
                    <th className="px-4 py-3 text-right text-xs font-bold text-[#6B7C93] uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F6F9]">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-6 py-16 text-center">
                        <div className="flex flex-col items-center gap-3">
                          <div className="w-14 h-14 bg-[#F4F6F9] rounded-2xl flex items-center justify-center text-2xl">📋</div>
                          <p className="text-[#6B7C93] text-sm font-medium">No applications found</p>
                          <p className="text-[#aab8cb] text-xs">Try adjusting your search or filters</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filtered.map((a) => (
                      <tr
                        key={a.id}
                        className={`hover:bg-[#F4F6F9]/60 transition-colors group ${selected.includes(a.id) ? "bg-[#EBF4FF]" : ""}`}
                      >
                        {/* Checkbox */}
                        <td className="px-4 py-3.5">
                          <input type="checkbox" checked={selected.includes(a.id)} onChange={() => toggleOne(a.id)}
                            className="rounded border-[#D8E2EE] accent-[#2E86DE] cursor-pointer" />
                        </td>

                        {/* Applicant */}
                        <td className="px-4 py-3.5">
                          <button className="flex items-center gap-3 text-left hover:opacity-80 transition-opacity" onClick={() => setDetailApp(a)}>
                            <div className={`w-9 h-9 ${a.avatarColor} rounded-xl flex items-center justify-center text-white font-bold text-xs flex-shrink-0`}>
                              {a.avatar}
                            </div>
                            <div>
                              <div className="font-semibold text-[#1E3A5F] text-sm">{a.applicant}</div>
                              <div className="text-xs text-[#6B7C93]">{a.email}</div>
                            </div>
                          </button>
                        </td>

                        {/* Position */}
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-[#1E3A5F] text-sm">{a.job}</div>
                          <div className="text-xs text-[#6B7C93] flex items-center gap-1 mt-0.5">
                            <span className="bg-[#F4F6F9] text-[#6B7C93] px-1.5 py-0.5 rounded text-[10px]">{a.type}</span>
                            <span className="hidden sm:block">· {a.location}</span>
                          </div>
                        </td>

                        {/* Company */}
                        <td className="px-4 py-3.5 hidden md:table-cell">
                          <div className="flex items-center gap-2">
                            <div className={`w-7 h-7 ${a.companyColor} rounded-lg flex items-center justify-center text-white font-bold text-xs flex-shrink-0`}>
                              {a.companyLogo}
                            </div>
                            <span className="text-sm text-[#1E3A5F] font-medium">{a.company}</span>
                          </div>
                        </td>

                        {/* Score */}
                        <td className="px-4 py-3.5 hidden lg:table-cell w-36">
                          <ScoreBar score={a.score} />
                        </td>

                        {/* Status */}
                        <td className="px-4 py-3.5">
                          <button onClick={() => setStatusModal({ id: a.id, current: a.status })} className="hover:opacity-80 transition-opacity">
                            <StatusBadge status={a.status} />
                          </button>
                        </td>

                        {/* Date */}
                        <td className="px-4 py-3.5 hidden xl:table-cell text-xs text-[#6B7C93]">{a.date}</td>

                        {/* Actions */}
                        <td className="px-4 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {/* View */}
                            <button
                              onClick={() => setDetailApp(a)}
                              title="View Details"
                              className="w-8 h-8 flex items-center justify-center rounded-lg text-[#6B7C93] hover:bg-[#EBF4FF] hover:text-[#2E86DE] transition-all"
                            >
                              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                              </svg>
                            </button>

                            {/* Change Status */}
                            <button
                              onClick={() => setStatusModal({ id: a.id, current: a.status })}
                              title="Change Status"
                              className="w-8 h-8 flex items-center justify-center rounded-lg text-[#6B7C93] hover:bg-[#EBF4FF] hover:text-[#2E86DE] transition-all"
                            >
                              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>
                              </svg>
                            </button>

                            {/* Note */}
                            <button
                              onClick={() => { setNoteModal({ id: a.id }); setNoteText(a.note); }}
                              title="Add Note"
                              className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${a.note ? "text-amber-500 hover:bg-amber-50" : "text-[#6B7C93] hover:bg-[#EBF4FF] hover:text-[#2E86DE]"}`}
                            >
                              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                              </svg>
                            </button>

                            {/* Delete */}
                            <button
                              onClick={() => setDeleteConfirm(a.id)}
                              title="Delete"
                              className="w-8 h-8 flex items-center justify-center rounded-lg text-[#6B7C93] hover:bg-red-50 hover:text-red-500 transition-all"
                            >
                              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                              </svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Table footer */}
            {filtered.length > 0 && (
              <div className="px-5 py-3 border-t border-[#D8E2EE] flex items-center justify-between bg-[#F4F6F9]/50">
                <span className="text-xs text-[#6B7C93]">
                  Showing <span className="font-semibold text-[#1E3A5F]">{filtered.length}</span> of{" "}
                  <span className="font-semibold text-[#1E3A5F]">{applications.length}</span> applications
                </span>
                <div className="flex items-center gap-1">
                  <button className="w-7 h-7 rounded-lg text-xs font-semibold bg-[#2E86DE] text-white">1</button>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* ── Footer ── */}
        <footer className="bg-white border-t border-[#D8E2EE] px-6 py-4 flex items-center justify-between text-xs text-[#6B7C93]">
          <span>© 2026 TalentBridge Admin · All rights reserved</span>
          <div className="flex items-center gap-4">
            <a href="#" className="hover:text-[#2E86DE] transition-colors">Privacy</a>
            <a href="#" className="hover:text-[#2E86DE] transition-colors">Terms</a>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full inline-block animate-pulse" />
              All systems operational
            </span>
          </div>
        </footer>
      </div>

      {/* ══ DETAIL PANEL ═════════════════════════════════════════════ */}
      {detailApp && (
        <div className="fixed inset-0 z-40 flex justify-end" onClick={() => setDetailApp(null)}>
          <div
            className="w-full max-w-sm bg-white h-full shadow-2xl shadow-black/20 flex flex-col overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#D8E2EE]">
              <span className="font-bold text-[#1E3A5F] text-sm">Application Details</span>
              <button onClick={() => setDetailApp(null)} className="w-8 h-8 flex items-center justify-center rounded-xl text-[#6B7C93] hover:bg-[#F4F6F9] hover:text-[#1E3A5F] transition-all">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Body */}
            <div className="p-5 flex-1">
              {/* Applicant header */}
              <div className="flex flex-col items-center gap-3 mb-6 pt-2">
                <div className={`w-16 h-16 ${detailApp.avatarColor} rounded-2xl flex items-center justify-center text-white text-xl font-bold shadow-lg`}>
                  {detailApp.avatar}
                </div>
                <div className="text-center">
                  <h2 className="text-lg font-bold text-[#1E3A5F]">{detailApp.applicant}</h2>
                  <p className="text-xs text-[#6B7C93]">{detailApp.email}</p>
                  <div className="mt-2 flex items-center justify-center gap-2">
                    <StatusBadge status={detailApp.status} />
                  </div>
                </div>
              </div>

              {/* Match score */}
              <div className="bg-[#F4F6F9] rounded-2xl p-4 mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[#1E3A5F]">Match Score</span>
                  <span className={`text-sm font-bold ${detailApp.score >= 90 ? "text-emerald-600" : detailApp.score >= 75 ? "text-[#2E86DE]" : detailApp.score >= 60 ? "text-amber-500" : "text-red-500"}`}>
                    {detailApp.score} / 100
                  </span>
                </div>
                <ScoreBar score={detailApp.score} />
              </div>

              {/* Details */}
              <div className="space-y-3">
                {[
                  { label: "Applied For",   value: detailApp.job,      icon: "💼" },
                  { label: "Company",       value: detailApp.company,   icon: "🏢" },
                  { label: "Job Type",      value: detailApp.type,      icon: "🗂" },
                  { label: "Location",      value: detailApp.location,  icon: "📍" },
                  { label: "Applied On",    value: detailApp.date,      icon: "📅" },
                ].map(({ label, value, icon }) => (
                  <div key={label} className="flex items-center gap-3 p-3 bg-[#F4F6F9] rounded-xl">
                    <span className="text-base w-6 text-center flex-shrink-0">{icon}</span>
                    <div>
                      <div className="text-[10px] text-[#6B7C93] uppercase tracking-wider font-semibold">{label}</div>
                      <div className="text-sm text-[#1E3A5F] font-medium mt-0.5">{value}</div>
                    </div>
                  </div>
                ))}

                {/* Note */}
                {detailApp.note && (
                  <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-100 rounded-xl">
                    <span className="text-base w-6 text-center flex-shrink-0">📝</span>
                    <div>
                      <div className="text-[10px] text-amber-600 uppercase tracking-wider font-semibold">Admin Note</div>
                      <div className="text-sm text-[#1E3A5F] font-medium mt-0.5">{detailApp.note}</div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Quick status actions */}
            <div className="px-5 pb-6 flex flex-col gap-2">
              <p className="text-xs font-bold text-[#6B7C93] mb-1 uppercase tracking-wider">Quick Actions</p>
              <div className="grid grid-cols-2 gap-2">
                {["Reviewing", "Shortlisted", "Hired", "Rejected"].map((s) => (
                  <button
                    key={s}
                    onClick={() => handleStatusChange(detailApp.id, s)}
                    className={`py-2 text-xs font-semibold rounded-xl border transition-all
                      ${detailApp.status === s
                        ? "bg-[#2E86DE] text-white border-[#2E86DE]"
                        : "border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] bg-white"
                      }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <button
                onClick={() => { setNoteModal({ id: detailApp.id }); setNoteText(detailApp.note); setDetailApp(null); }}
                className="w-full mt-1 flex items-center justify-center gap-2 border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] text-sm font-semibold py-2.5 rounded-xl transition-all"
              >
                ✏️ {detailApp.note ? "Edit Note" : "Add Note"}
              </button>
              <button
                onClick={() => { setDeleteConfirm(detailApp.id); setDetailApp(null); }}
                className="w-full flex items-center justify-center gap-2 border border-red-200 text-red-500 hover:bg-red-50 text-sm font-semibold py-2.5 rounded-xl transition-all"
              >
                Delete Application
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══ STATUS CHANGE MODAL ══════════════════════════════════════ */}
      {statusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-[#1E3A5F]">Change Status</h3>
              <button onClick={() => setStatusModal(null)} className="w-8 h-8 flex items-center justify-center rounded-xl text-[#6B7C93] hover:bg-[#F4F6F9] transition-all">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {STATUSES.filter((s) => s !== "All").map((s) => (
                <button
                  key={s}
                  onClick={() => handleStatusChange(statusModal.id, s)}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl border transition-all text-sm font-semibold
                    ${statusModal.current === s
                      ? "bg-[#2E86DE] text-white border-[#2E86DE] shadow-md shadow-[#2E86DE]/20"
                      : "border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] bg-white"
                    }`}
                >
                  <span>{s}</span>
                  {statusModal.current === s && (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ══ NOTE MODAL ═══════════════════════════════════════════════ */}
      {noteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-[#1E3A5F]">Admin Note</h3>
              <button onClick={() => setNoteModal(null)} className="w-8 h-8 flex items-center justify-center rounded-xl text-[#6B7C93] hover:bg-[#F4F6F9] transition-all">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Add a note about this applicant…"
              rows={4}
              className="w-full border border-[#D8E2EE] rounded-xl px-4 py-3 text-sm text-[#1E3A5F] placeholder-[#aab8cb] outline-none focus:border-[#2E86DE] focus:ring-2 focus:ring-[#2E86DE]/20 resize-none transition-all mb-4"
            />
            <div className="flex gap-3">
              <button onClick={() => setNoteModal(null)} className="flex-1 py-2.5 text-sm font-semibold text-[#6B7C93] border border-[#D8E2EE] rounded-xl hover:bg-[#F4F6F9] transition-all">
                Cancel
              </button>
              <button
                onClick={() => handleSaveNote(noteModal.id)}
                className="flex-1 py-2.5 text-sm font-semibold text-white bg-[#2E86DE] hover:bg-[#1a6cbf] rounded-xl shadow-md shadow-[#2E86DE]/30 transition-all"
              >
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══ DELETE CONFIRM ═══════════════════════════════════════════ */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className="w-14 h-14 bg-red-50 rounded-2xl flex items-center justify-center text-2xl mx-auto mb-4">🗑</div>
            <h3 className="font-bold text-[#1E3A5F] mb-2">Delete Application?</h3>
            <p className="text-sm text-[#6B7C93] mb-6">
              This will permanently remove the application record. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 py-2.5 text-sm font-semibold text-[#6B7C93] border border-[#D8E2EE] rounded-xl hover:bg-[#F4F6F9] transition-all">
                Cancel
              </button>
              <button onClick={() => handleDelete(deleteConfirm)} className="flex-1 py-2.5 text-sm font-semibold text-white bg-red-500 hover:bg-red-600 rounded-xl shadow-md shadow-red-200 transition-all">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminApplications;

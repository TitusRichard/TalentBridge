import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getAdminUsersAPI, getAdminJobsAPI, getAdminApplicationsAPI, deleteAdminJobAPI, deleteAdminUserAPI, exportAdminDataAPI } from "../services/allAPIs";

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


// ── Status badge ───────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const styles = {
    Active:      "bg-emerald-50 text-emerald-600 border border-emerald-200",
    Paused:      "bg-amber-50 text-amber-600 border border-amber-200",
    Reviewing:   "bg-[#EBF4FF] text-[#2E86DE] border border-[#2E86DE]/20",
    Shortlisted: "bg-purple-50 text-purple-600 border border-purple-200",
    Hired:       "bg-emerald-50 text-emerald-600 border border-emerald-200",
    Rejected:    "bg-red-50 text-red-500 border border-red-200",
    Applied:     "bg-[#F4F6F9] text-[#6B7C93] border border-[#D8E2EE]",
  };
  return (
    <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${styles[status] ?? styles.Applied}`}>
      {status}
    </span>
  );
};

// ── Helpers ────────────────────────────────────────────────────────
const ROLE_MAP = { admin: "Admin", recruiter: "Recruiter", user: "Job Seeker", jobseeker: "Job Seeker" };

const BACKEND_TO_UI_STATUS = {
  Pending: "Applied", Reviewed: "Reviewing", Shortlisted: "Shortlisted",
  Interviewed: "Shortlisted", Offered: "Hired", Hired: "Hired",
  Rejected: "Rejected", Withdrawn: "Rejected",
};

const AVATAR_COLORS_D = [
  "bg-[#635BFF]", "bg-[#FF5A5F]", "bg-[#14B8A6]", "bg-[#F24E1E]",
  "bg-[#5E6AD2]", "bg-[#0ea5e9]", "bg-[#f59e0b]", "bg-[#10b981]",
];

const ACTIVITY_COLORS_D = [
  "bg-[#EBF4FF]", "bg-emerald-50", "bg-purple-50",
  "bg-amber-50",  "bg-red-50",     "bg-[#F4F6F9]",
];

const fmtDate = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const fmtRel = (iso) => {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)   return "just now";
  if (m < 60)  return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24)  return `${h}h ago`;
  const day = Math.floor(h / 24);
  if (day < 30) return `${day}d ago`;
  return fmtDate(iso);
};

// ══════════════════════════════════════════════════════════════════
const AdminDashboard = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [jobs, setJobs]           = useState([]);
  const [users, setUsers]         = useState([]);
  const [applications, setApplications] = useState([]);

  const adminUser = JSON.parse(sessionStorage.getItem("user") || "null");
  const adminName = adminUser?.name || "Admin";
  const adminInitials = adminName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast]             = useState(null); // { msg, type: "success"|"error"|"info" }
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);
  const showToast = (msg, type = "success") => setToast({ msg, type });

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/");
  };

  const handleRemoveJob = async (id, title) => {
    if (!window.confirm(`Remove "${title}"? This cannot be undone.`)) return;
    const res = await deleteAdminJobAPI(id).catch(() => null);
    if (res?.status === 200 || res?.status === 204) {
      setJobs((prev) => prev.filter((j) => j._id !== id));
      showToast(`Job "${title}" removed.`);
    } else {
      showToast("Failed to remove job.", "error");
    }
  };

  const handleBanUser = async (id, name) => {
    if (!window.confirm(`Ban user "${name}"? This will permanently delete their account.`)) return;
    const res = await deleteAdminUserAPI(id).catch(() => null);
    if (res?.status === 200 || res?.status === 204) {
      setUsers((prev) => prev.filter((u) => u._id !== id));
      showToast(`User "${name}" banned.`);
    } else {
      showToast("Failed to ban user.", "error");
    }
  };

  const handleExport = async () => {
    showToast("Preparing export…", "info");
    const res = await exportAdminDataAPI().catch(() => null);
    if (res?.data) {
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href = url; a.download = "admin-export.json"; a.click();
      URL.revokeObjectURL(url);
      showToast("Export downloaded!");
    } else {
      showToast("Export failed.", "error");
    }
  };

  useEffect(() => {
    getAdminUsersAPI().then((res) => { if (res?.data?.users) setUsers(res.data.users); }).catch(() => {});
    getAdminJobsAPI().then((res) => { if (res?.data?.jobs) setJobs(res.data.jobs); }).catch(() => {});
    getAdminApplicationsAPI().then((res) => { if (res?.data?.applications) setApplications(res.data.applications); }).catch(() => {});
  }, []);

  // ── Computed values ──────────────────────────────────────────────────
  const stats = [
    { label: "Total Jobs",        value: String(jobs.length),          change: `${jobs.filter(j=>j.status==="Open").length} active`,      positive: true, icon: "💼", color: "bg-[#EBF4FF] text-[#2E86DE]" },
    { label: "Total Users",       value: String(users.length),         change: `${users.filter(u=>u.role==="recruiter").length} recruiters`, positive: true, icon: "👥", color: "bg-emerald-50 text-emerald-600" },
    { label: "Total Applications",value: String(applications.length),  change: `${applications.filter(a=>a.status==="Pending").length} pending`,    positive: true, icon: "📋", color: "bg-purple-50 text-purple-600" },
    { label: "Hired",             value: String(applications.filter(a=>a.status==="Offered").length), change: "total offers", positive: true, icon: "🎯", color: "bg-amber-50 text-amber-600" },
  ];
  const recentApps = applications.slice(0, 6).map((a, i) => ({
    id: a._id, name: a.applicant?.name || "Unknown",
    avatar: (a.applicant?.name||"U").split(" ").map(w=>w[0]).join("").toUpperCase().slice(0,2),
    avatarColor: AVATAR_COLORS_D[i % AVATAR_COLORS_D.length],
    job: a.job?.title || "N/A", company: a.job?.company || "—",
    status: BACKEND_TO_UI_STATUS[a.status] || "Applied",
    date: fmtDate(a.appliedAt),
  }));
  const recentJobs = jobs.slice(0, 5).map((j, i) => ({
    id: j._id, title: j.title, company: j.company || "—",
    logo: (j.company || j.title || "J")[0].toUpperCase(),
    logoColor: AVATAR_COLORS_D[i % AVATAR_COLORS_D.length],
    applications: j.applicants?.length || 0,
    status: j.status === "Open" ? "Active" : (j.status||"Active"),
    posted: fmtRel(j.createdAt),
  }));
  const recentUsers = users.slice(0, 4).map((u, i) => ({
    id: u._id, name: u.name || u.email, email: u.email,
    role: ROLE_MAP[u.role] || "Job Seeker",
    joined: fmtDate(u.createdAt),
    avatar: (u.name||u.email||"U").split(" ").map(w=>w[0]).join("").toUpperCase().slice(0,2),
    avatarColor: AVATAR_COLORS_D[i % AVATAR_COLORS_D.length],
    verified: !!u.email,
  }));
  const activity = applications.slice(0, 7).map((a, i) => ({
    icon: "📋",
    text: `${a.applicant?.name||"Someone"} applied for ${a.job?.title||"a job"}`,
    time: fmtRel(a.appliedAt),
    color: ACTIVITY_COLORS_D[i % ACTIVITY_COLORS_D.length],
  }));

  // ── Search-filtered table views ──────────────────────────────────
  const q = searchQuery.toLowerCase();
  const filteredApps  = q ? recentApps.filter( a => a.name.toLowerCase().includes(q) || a.job.toLowerCase().includes(q))  : recentApps;
  const filteredJobs  = q ? recentJobs.filter( j => j.title.toLowerCase().includes(q) || j.company.toLowerCase().includes(q)) : recentJobs;
  const filteredUsers = q ? recentUsers.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)) : recentUsers;

  // ── Adaptive bar chart ────────────────────────────────────────────
  const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const today = new Date();

  // Try last 7 days first
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - 6 + i);
    const dateStr = d.toDateString();
    return {
      day: DAY_LABELS[d.getDay()],
      apps: applications.filter((a) => a.appliedAt && new Date(a.appliedAt).toDateString() === dateStr).length,
      jobs: jobs.filter((j) => j.createdAt && new Date(j.createdAt).toDateString() === dateStr).length,
    };
  });
  const hasRecentData = last7Days.some((d) => d.apps > 0 || d.jobs > 0);

  // Fall back to last 7 weeks if no activity in last 7 days
  const last7Weeks = Array.from({ length: 7 }, (_, i) => {
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - (6 - i) * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    const label = `W${i + 1}`;
    return {
      day: label,
      apps: applications.filter((a) => {
        if (!a.appliedAt) return false;
        const t = new Date(a.appliedAt).getTime();
        return t >= weekStart.getTime() && t <= weekEnd.getTime() + 86400000;
      }).length,
      jobs: jobs.filter((j) => {
        if (!j.createdAt) return false;
        const t = new Date(j.createdAt).getTime();
        return t >= weekStart.getTime() && t <= weekEnd.getTime() + 86400000;
      }).length,
    };
  });
  const hasWeeklyData = last7Weeks.some((d) => d.apps > 0 || d.jobs > 0);

  // If weekly is also empty, show total spread across 7 buckets by month
  const last7Months = Array.from({ length: 7 }, (_, i) => {
    const target = new Date(today.getFullYear(), today.getMonth() - 6 + i, 1);
    const y = target.getFullYear(), m = target.getMonth();
    const label = target.toLocaleDateString("en-US", { month: "short" });
    return {
      day: label,
      apps: applications.filter((a) => {
        if (!a.appliedAt) return false;
        const d = new Date(a.appliedAt);
        return d.getFullYear() === y && d.getMonth() === m;
      }).length,
      jobs: jobs.filter((j) => {
        if (!j.createdAt) return false;
        const d = new Date(j.createdAt);
        return d.getFullYear() === y && d.getMonth() === m;
      }).length,
    };
  });

  const barData = hasRecentData ? last7Days : hasWeeklyData ? last7Weeks : last7Months;
  const barLabel = hasRecentData ? "Applications & job posts — last 7 days" : hasWeeklyData ? "Applications & job posts — last 7 weeks" : "Applications & job posts — last 7 months";
  const maxApp = Math.max(...barData.map((d) => d.apps + d.jobs), 1);

  // ── Today's date label ───────────────────────────────────────────
  const todayLabel = today.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", year: "numeric" });

  return (
    <div className="min-h-screen bg-[#F4F6F9] font-sans text-[#1E3A5F] flex">

      {/* ══ SIDEBAR ══════════════════════════════════════════════════ */}
      <aside className={`${sidebarOpen ? "w-56" : "w-16"} bg-gradient-to-b from-[#1E3A5F] to-[#0f2240] flex-shrink-0 flex flex-col transition-all duration-300 relative z-20 min-h-screen`}>

        {/* Logo */}
        <div className="h-16 flex items-center px-4 border-b border-white/10 gap-3 overflow-hidden">
          <div className="w-8 h-8 bg-[#2E86DE] rounded-lg flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
              <path d="M20 6h-2.18c.07-.44.18-.88.18-1.35C18 2.99 16.54 1.5 14.72 1.5c-1.22 0-2.3.72-2.97 1.8L12 4.35l-.75-1.05C10.58 2.22 9.5 1.5 8.28 1.5 6.46 1.5 5 2.99 5 4.65c0 .47.11.91.18 1.35H3c-1.1 0-2 .9-2 2v13c0 1.1.9 2 2 2h17c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z" />
            </svg>
          </div>
          {sidebarOpen && <span className="text-white font-bold text-sm tracking-wide whitespace-nowrap">TalentBridge</span>}
        </div>

        {/* Nav Items */}
        <nav className="flex-1 py-4 space-y-1 px-2">
          {SIDEBAR_ITEMS.map(({ icon, label, path }) => (
            <button
              key={label}
              onClick={() => { navigate(path); setActiveNav(label); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 group
                ${activeNav === label
                  ? "bg-[#2E86DE] text-white shadow-lg shadow-[#2E86DE]/30"
                  : "text-white/50 hover:bg-white/10 hover:text-white"
                }`}
            >
              <span className="text-base flex-shrink-0">{icon}</span>
              {sidebarOpen && <span className="text-sm font-medium whitespace-nowrap">{label}</span>}
            </button>
          ))}
        </nav>

        {/* Admin profile at bottom */}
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
            {/* Collapse toggle */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="text-[#6B7C93] hover:text-[#1E3A5F] transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
              </svg>
            </button>

            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-sm">
              <span className="text-[#6B7C93]">Admin</span>
              <svg className="w-3.5 h-3.5 text-[#D8E2EE]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
              <span className="font-semibold text-[#1E3A5F]">{activeNav}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="hidden md:flex items-center gap-2 bg-[#F4F6F9] border border-[#D8E2EE] rounded-xl px-3 py-2 w-52">
              <svg className="w-4 h-4 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input type="text" placeholder="Search…" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="bg-transparent outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] w-full" />
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative w-9 h-9 flex items-center justify-center rounded-xl border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] transition-all"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                </svg>
                {activity.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#2E86DE] text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                    {activity.length > 9 ? "9+" : activity.length}
                  </span>
                )}
              </button>

              {/* Notification dropdown */}
              {notifOpen && (
                <div className="absolute right-0 top-12 w-72 bg-white border border-[#D8E2EE] rounded-2xl shadow-xl shadow-black/10 z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#D8E2EE] flex items-center justify-between">
                    <span className="text-sm font-bold text-[#1E3A5F]">Notifications</span>
                    <span onClick={() => setNotifOpen(false)} className="text-xs text-[#2E86DE] font-medium cursor-pointer hover:underline">Mark all read</span>
                  </div>
            {activity.slice(0, 3).map((a, i) => (
                    <div key={i} className="px-4 py-3 flex items-start gap-3 hover:bg-[#F4F6F9] transition-colors cursor-pointer border-b border-[#F4F6F9] last:border-0">
                      <div className={`w-8 h-8 ${a.color} rounded-lg flex items-center justify-center flex-shrink-0 text-sm`}>{a.icon}</div>
                      <div>
                        <p className="text-xs text-[#1E3A5F] leading-snug">{a.text}</p>
                        <p className="text-[10px] text-[#6B7C93] mt-0.5">{a.time}</p>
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

        {/* ── Page Content ── */}
        <main className="flex-1 p-6 overflow-y-auto">

          {/* Page title */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-[#1E3A5F]">Dashboard Overview</h1>
            <p className="text-[#6B7C93] text-sm mt-0.5">Welcome back, {adminName} · {todayLabel}</p>
          </div>

          {/* ── Stats Row ── */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
            {stats.map(({ label, value, change, positive, icon, color }) => (
              <div key={label} className="bg-white rounded-2xl border border-[#D8E2EE] p-5 hover:shadow-md hover:shadow-[#2E86DE]/5 transition-all duration-200">
                <div className="flex items-start justify-between mb-3">
                  <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center text-lg`}>{icon}</div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${positive ? "text-emerald-600 bg-emerald-50" : "text-red-500 bg-red-50"}`}>
                    {positive ? "↑" : "↓"} {change}
                  </span>
                </div>
                <div className="text-2xl font-bold text-[#1E3A5F]">{value}</div>
                <div className="text-xs text-[#6B7C93] mt-1">{label}</div>
              </div>
            ))}
          </div>

          {/* ── Chart + Activity Row ── */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-6">

            {/* Bar Chart */}
            <div className="xl:col-span-2 bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-sm font-bold text-[#1E3A5F]">Weekly Activity</h2>
                  <p className="text-xs text-[#6B7C93] mt-0.5">{barLabel}</p>
                </div>
                <div className="flex items-center gap-4 text-xs text-[#6B7C93]">
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-[#2E86DE] inline-block" />Applications</span>
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-[#D8E2EE] inline-block" />Jobs Posted</span>
                </div>
              </div>

              {/* Chart */}
              <div className="flex items-end gap-3 h-44">
                {barData.map(({ day, apps, jobs }) => (
                  <div key={day} className="flex-1 flex flex-col items-center gap-1.5">
                    <div className="w-full flex items-end gap-1 h-36">
                      {/* Applications bar */}
                      <div className="flex-1 flex flex-col justify-end">
                        <div
                          className="w-full bg-[#2E86DE] hover:bg-[#1a6cbf] rounded-t-lg transition-all duration-500 cursor-pointer group relative"
                          style={{ height: `${(apps / maxApp) * 9}rem` }}
                        >
                          <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-[#1E3A5F] text-white text-[10px] font-bold px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                            {apps}
                          </div>
                        </div>
                      </div>
                      {/* Jobs bar */}
                      <div className="flex-1 flex flex-col justify-end">
                        <div
                          className="w-full bg-[#D8E2EE] hover:bg-[#aab8cb] rounded-t-lg transition-all duration-500 cursor-pointer group relative"
                          style={{ height: `${(jobs / maxApp) * 9}rem` }}
                        >
                          <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-[#1E3A5F] text-white text-[10px] font-bold px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                            {jobs}
                          </div>
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] text-[#6B7C93] font-medium">{day}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Activity Feed */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-[#1E3A5F]">Live Activity</h2>
                <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
              </div>
              <div className="space-y-3 flex-1 overflow-y-auto max-h-52">
                {activity.map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className={`w-7 h-7 ${item.color} rounded-lg flex items-center justify-center text-xs flex-shrink-0`}>{item.icon}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-[#1E3A5F] leading-snug">{item.text}</p>
                      <p className="text-[10px] text-[#aab8cb] mt-0.5">{item.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Tables Row ── */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mb-6">

            {/* Recent Applications Table */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#F4F6F9]">
                <h2 className="text-sm font-bold text-[#1E3A5F]">Recent Applications</h2>
                <button onClick={() => navigate("/admin/applications")} className="text-xs text-[#2E86DE] font-semibold hover:underline">View all →</button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-[#F4F6F9]">
                      <th className="text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider px-5 py-2.5">Applicant</th>
                      <th className="text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider px-3 py-2.5">Job</th>
                      <th className="text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider px-3 py-2.5">Status</th>
                      <th className="text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider px-3 py-2.5">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F6F9]">
                    {filteredApps.map((app) => (
                      <tr key={app.id} className="hover:bg-[#F8FBFF] transition-colors group">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-7 h-7 ${app.avatarColor} rounded-full flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0`}>
                              {app.avatar}
                            </div>
                            <span className="text-xs font-semibold text-[#1E3A5F] truncate">{app.name}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="text-xs text-[#1E3A5F] truncate max-w-[120px]">{app.job}</div>
                          <div className="text-[10px] text-[#6B7C93]">{app.company}</div>
                        </td>
                        <td className="px-3 py-3"><StatusBadge status={app.status} /></td>
                        <td className="px-3 py-3 text-xs text-[#6B7C93]">{app.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Recent Job Listings Table */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#F4F6F9]">
                <h2 className="text-sm font-bold text-[#1E3A5F]">Recent Job Listings</h2>
                <button onClick={() => navigate("/admin/jobs")} className="text-xs text-[#2E86DE] font-semibold hover:underline">View all →</button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-[#F4F6F9]">
                      <th className="text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider px-5 py-2.5">Job</th>
                      <th className="text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider px-3 py-2.5">Apps</th>
                      <th className="text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider px-3 py-2.5">Status</th>
                      <th className="text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider px-3 py-2.5">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F6F9]">
                    {filteredJobs.map((job) => (
                      <tr key={job.id} className="hover:bg-[#F8FBFF] transition-colors">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-7 h-7 ${job.logoColor} rounded-lg flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0`}>
                              {job.logo}
                            </div>
                            <div>
                              <div className="text-xs font-semibold text-[#1E3A5F] truncate max-w-[130px]">{job.title}</div>
                              <div className="text-[10px] text-[#6B7C93]">{job.posted}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <span className="text-xs font-bold text-[#1E3A5F]">{job.applications}</span>
                        </td>
                        <td className="px-3 py-3"><StatusBadge status={job.status} /></td>
                        <td className="px-3 py-3">
                          <div className="flex gap-1.5">
                            <button onClick={() => navigate("/admin/jobs")} className="text-[10px] font-semibold text-[#2E86DE] bg-[#EBF4FF] hover:bg-[#2E86DE] hover:text-white px-2 py-1 rounded-lg transition-all duration-150">Edit</button>
                            <button onClick={() => handleRemoveJob(job.id, job.title)} className="text-[10px] font-semibold text-red-500 bg-red-50 hover:bg-red-500 hover:text-white px-2 py-1 rounded-lg transition-all duration-150">Remove</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* ── Recent Users + Quick Actions ── */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

            {/* Recent Users */}
            <div className="xl:col-span-2 bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#F4F6F9]">
                <h2 className="text-sm font-bold text-[#1E3A5F]">Recent Users</h2>
                <button onClick={() => navigate("/admin/users")} className="text-xs text-[#2E86DE] font-semibold hover:underline">View all →</button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-[#F4F6F9]">
                      <th className="text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider px-5 py-2.5">User</th>
                      <th className="text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider px-3 py-2.5">Role</th>
                      <th className="text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider px-3 py-2.5">Verified</th>
                      <th className="text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider px-3 py-2.5">Joined</th>
                      <th className="text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider px-3 py-2.5">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F6F9]">
                    {filteredUsers.map((user, i) => (
                      <tr key={i} className="hover:bg-[#F8FBFF] transition-colors">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-7 h-7 ${user.avatarColor} rounded-full flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0`}>
                              {user.avatar}
                            </div>
                            <div>
                              <div className="text-xs font-semibold text-[#1E3A5F]">{user.name}</div>
                              <div className="text-[10px] text-[#6B7C93]">{user.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${user.role === "Recruiter" ? "bg-purple-50 text-purple-600" : "bg-[#EBF4FF] text-[#2E86DE]"}`}>
                            {user.role}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          {user.verified
                            ? <span className="text-emerald-500 text-sm">✓</span>
                            : <span className="text-[#aab8cb] text-sm">–</span>}
                        </td>
                        <td className="px-3 py-3 text-xs text-[#6B7C93]">{user.joined}</td>
                        <td className="px-3 py-3">
                          <div className="flex gap-1.5">
                            <button onClick={() => navigate("/admin/users")} className="text-[10px] font-semibold text-[#2E86DE] bg-[#EBF4FF] hover:bg-[#2E86DE] hover:text-white px-2 py-1 rounded-lg transition-all duration-150">View</button>
                            <button onClick={() => handleBanUser(user.id, user.name)} className="text-[10px] font-semibold text-red-500 bg-red-50 hover:bg-red-500 hover:text-white px-2 py-1 rounded-lg transition-all duration-150">Ban</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <h2 className="text-sm font-bold text-[#1E3A5F] mb-4">Quick Actions</h2>
              <div className="space-y-2.5">
                {[
                  { icon: "", label: "Export Report",       color: "bg-amber-50 text-amber-600 hover:bg-amber-600 hover:text-white",         action: handleExport },
                  { icon: "⚙️", label: "Site Settings",       color: "bg-[#F4F6F9] text-[#6B7C93] hover:bg-[#1E3A5F] hover:text-white",       action: () => navigate("/admin/settings") },
                  { icon: "📣", label: "Send Announcement",   color: "bg-red-50 text-red-500 hover:bg-red-500 hover:text-white",               action: () => showToast("Announcement feature coming soon.", "info") },
                ].map(({ icon, label, color, action }) => (
                  <button
                    key={label}
                    onClick={action}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${color}`}
                  >
                    <span>{icon}</span>
                    {label}
                  </button>
                ))}
              </div>

              {/* System Status */}
              <div className="mt-5 pt-4 border-t border-[#F4F6F9]">
                <h3 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-3">System Status</h3>
                {[
                  { label: "API", status: "Operational" },
                  { label: "Database", status: "Operational" },
                  { label: "Search", status: "Degraded" },
                ].map(({ label, status }) => (
                  <div key={label} className="flex items-center justify-between mb-2">
                    <span className="text-xs text-[#6B7C93]">{label}</span>
                    <span className={`text-[10px] font-bold flex items-center gap-1 ${status === "Operational" ? "text-emerald-500" : "text-amber-500"}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${status === "Operational" ? "bg-emerald-400" : "bg-amber-400"}`} />
                      {status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </main>
      </div>

      {/* ── Toast notification ── */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-[9999] flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl text-sm font-semibold transition-all ${
          toast.type === "error" ? "bg-red-500 text-white" : toast.type === "info" ? "bg-[#1E3A5F] text-white" : "bg-emerald-500 text-white"
        }`}>
          <span className="text-base">{toast.type === "error" ? "✕" : toast.type === "info" ? "ℹ" : "✓"}</span>
          <span>{toast.msg}</span>
          <button onClick={() => setToast(null)} className="ml-2 opacity-70 hover:opacity-100 text-base leading-none">✕</button>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
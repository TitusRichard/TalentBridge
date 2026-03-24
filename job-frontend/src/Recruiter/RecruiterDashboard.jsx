import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getRecruiterJobsAPI, getRecruiterApplicationsAPI } from "../services/allAPIs";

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

// ── Dashboard helpers ──────────────────────────────────────────────
const JOB_LOGO_COLORS = ["bg-[#635BFF]","bg-[#000000]","bg-[#FF5A5F]","bg-[#F24E1E]","bg-[#5E6AD2]","bg-[#14B8A6]","bg-[#0ea5e9]","bg-[#8B5CF6]"];
const APP_AVATAR_COLORS = ["bg-[#635BFF]","bg-[#FF5A5F]","bg-[#14B8A6]","bg-[#F24E1E]","bg-[#5E6AD2]","bg-[#0ea5e9]","bg-[#8B5CF6]","bg-[#F59E0B]"];
const ACTIVITY_COLORS = ["bg-[#EBF4FF]","bg-emerald-50","bg-purple-50","bg-amber-50"];
const BACKEND_TO_UI = { Pending:"Applied", Reviewed:"Reviewing", Shortlisted:"Shortlisted", Interviewed:"Interview", Offered:"Offer", Rejected:"Rejected", Withdrawn:"Rejected" };
const PIPELINE_STAGES = [
  { stage: "Applied",     backendKey: "Pending",     color: "#D8E2EE", textColor: "#6B7C93"  },
  { stage: "Reviewing",   backendKey: "Reviewed",    color: "#F59E0B", textColor: "#92400e"  },
  { stage: "Shortlisted", backendKey: "Shortlisted", color: "#8B5CF6", textColor: "#5b21b6"  },
  { stage: "Interview",   backendKey: "Interviewed", color: "#2E86DE", textColor: "#1e40af"  },
  { stage: "Offer",       backendKey: "Offered",     color: "#10B981", textColor: "#065f46"  },
  { stage: "Hired",       backendKey: "Hired",       color: "#1E3A5F", textColor: "#ffffff"  },
];
const formatRelative = (dateStr) => {
  if (!dateStr) return "—";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return days === 1 ? "Yesterday" : `${days}d ago`;
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

// ── Helpers ────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const styles = {
    Applied:     "bg-[#F4F6F9] text-[#6B7C93] border border-[#D8E2EE]",
    Reviewing:   "bg-[#EBF4FF] text-[#2E86DE] border border-[#2E86DE]/20",
    Shortlisted: "bg-purple-50 text-purple-600 border border-purple-200",
    Interview:   "bg-amber-50 text-amber-600 border border-amber-200",
    Offer:       "bg-[#EBF4FF] text-[#1E3A5F] border border-[#1E3A5F]/20",
    Hired:       "bg-emerald-50 text-emerald-600 border border-emerald-200",
    Rejected:    "bg-red-50 text-red-500 border border-red-200",
    Active:      "bg-emerald-50 text-emerald-600 border border-emerald-200",
    Paused:      "bg-amber-50 text-amber-600 border border-amber-200",
  };
  return (
    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${styles[status] || styles.Applied}`}>
      {status}
    </span>
  );
};

const ScoreBar = ({ score }) => {
  const color = score >= 90 ? "bg-emerald-400" : score >= 75 ? "bg-[#2E86DE]" : score >= 60 ? "bg-amber-400" : "bg-red-400";
  const text  = score >= 90 ? "text-emerald-600" : score >= 75 ? "text-[#2E86DE]" : score >= 60 ? "text-amber-600" : "text-red-500";
  return (
    <div className="flex items-center gap-2">
      <div className="w-16 h-1.5 bg-[#F4F6F9] rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full`} style={{ width: `${score}%` }} />
      </div>
      <span className={`text-xs font-bold ${text}`}>{score}</span>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════
const RecruiterDashboard = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeNav, setActiveNav]     = useState("Dashboard");
  const [notifOpen, setNotifOpen]       = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [toast, setToast]               = useState(null);
  const [jobs, setJobs]                 = useState([]);
  const [applications, setApplications] = useState([]);

  const user = JSON.parse(sessionStorage.getItem("user") || "null");
  const userName = user?.name || "Recruiter";
  const userInitials = userName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/");
  };

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    getRecruiterJobsAPI()
      .then((res) => { if (res?.data?.jobs) setJobs(res.data.jobs); })
      .catch(() => {});
    getRecruiterApplicationsAPI()
      .then((res) => { if (res?.data?.applications) setApplications(res.data.applications); })
      .catch(() => {});
  }, []);

  // ── Computed dashboard values ──────────────────────────────────
  const appCountByJob = {};
  const newAppByJob   = {};
  applications.forEach((a) => {
    const jid = a.job?._id;
    if (!jid) return;
    appCountByJob[jid] = (appCountByJob[jid] || 0) + 1;
    if (a.status === "Pending") newAppByJob[jid] = (newAppByJob[jid] || 0) + 1;
  });

  const stats = [
    { label: "Active Jobs",          value: String(jobs.filter((j) => j.status === "Open").length),                  change: "currently open",     positive: true, icon: "💼", color: "bg-[#EBF4FF] text-[#2E86DE]"   },
    { label: "Total Applications",   value: String(applications.length),                                              change: "across all jobs",    positive: true, icon: "📋", color: "bg-purple-50 text-purple-600"   },
    { label: "Interviews Scheduled", value: String(applications.filter((a) => a.status === "Interviewed").length),    change: "awaiting feedback",  positive: true, icon: "📅", color: "bg-emerald-50 text-emerald-600" },
    { label: "Offers Extended",      value: String(applications.filter((a) => a.status === "Offered").length),        change: "total offers",       positive: true, icon: "🎯", color: "bg-amber-50 text-amber-600"     },
  ];

  const myJobs = jobs.map((j, i) => ({
    id: j._id,
    title: j.title,
    logo: (j.company || j.title || "J")[0].toUpperCase(),
    logoColor: JOB_LOGO_COLORS[i % JOB_LOGO_COLORS.length],
    applications: appCountByJob[j._id] || 0,
    new: newAppByJob[j._id] || 0,
    status: j.status === "Open" ? "Active" : j.status === "Paused" ? "Paused" : "Closed",
    posted: formatRelative(j.createdAt),
    deadline: j.deadline ? new Date(j.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "N/A",
    views: 0,
  }));

  const recentApps = applications.slice(0, 6).map((a, i) => ({
    id: a._id,
    name: a.applicant?.name || "Unknown",
    avatar: (a.applicant?.name || "?").split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2),
    avatarColor: APP_AVATAR_COLORS[i % APP_AVATAR_COLORS.length],
    job: a.job?.title || "N/A",
    score: 0,
    status: BACKEND_TO_UI[a.status] || "Applied",
    date: formatRelative(a.appliedAt),
    exp: "—",
    location: a.applicant?.address || a.job?.location || "—",
  }));

  const pipeline = (() => {
    const counts = {};
    applications.forEach((a) => { counts[a.status] = (counts[a.status] || 0) + 1; });
    return PIPELINE_STAGES.map((s) => ({ ...s, count: counts[s.backendKey] || 0 }));
  })();

  const activity = applications.slice(0, 7).map((a, i) => ({
    icon: "📋",
    text: `${a.applicant?.name || "Someone"} applied for ${a.job?.title || "a job"}`,
    time: formatRelative(a.appliedAt),
    color: ACTIVITY_COLORS[i % ACTIVITY_COLORS.length],
  }));

  const maxPipeline = Math.max(...pipeline.map((s) => s.count), 1);

  return (
    <div className="min-h-screen bg-[#F4F6F9] font-sans text-[#1E3A5F] flex">

      {/* ══ SIDEBAR ══════════════════════════════════════════════════ */}
      <aside className={`${sidebarOpen ? "w-56" : "w-16"} bg-linear-to-b from-[#1E3A5F] to-[#0f2240] shrink-0 flex flex-col transition-all duration-300 z-20 min-h-screen`}>
        {/* Logo */}
        <div className="h-16 flex items-center px-4 border-b border-white/10 gap-3 overflow-hidden">
          <div className="w-8 h-8 bg-[#2E86DE] rounded-lg flex items-center justify-center shrink-0">
            <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
              <path d="M20 6h-2.18c.07-.44.18-.88.18-1.35C18 2.99 16.54 1.5 14.72 1.5c-1.22 0-2.3.72-2.97 1.8L12 4.35l-.75-1.05C10.58 2.22 9.5 1.5 8.28 1.5 6.46 1.5 5 2.99 5 4.65c0 .47.11.91.18 1.35H3c-1.1 0-2 .9-2 2v13c0 1.1.9 2 2 2h17c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z" />
            </svg>
          </div>
          {sidebarOpen && <span className="text-white font-bold text-sm tracking-wide whitespace-nowrap">TalentBridge</span>}
        </div>

        {/* Company badge */}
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

        {/* Nav */}
        <nav className="flex-1 py-3 space-y-1 px-2">
          {SIDEBAR_ITEMS.map(({ icon, label, badge, path }) => (
            <button key={label} onClick={() => navigate(path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150
                ${activeNav === label ? "bg-[#2E86DE] text-white shadow-lg shadow-[#2E86DE]/30" : "text-white/50 hover:bg-white/10 hover:text-white"}`}>
              <span className="text-base shrink-0">{icon}</span>
              {sidebarOpen && <span className="text-sm font-medium whitespace-nowrap flex-1 text-left">{label}</span>}
              {sidebarOpen && badge && (
                <span className="w-5 h-5 bg-[#2E86DE] text-white text-[9px] font-bold rounded-full flex items-center justify-center shrink-0
                  group-[.active]:bg-white group-[.active]:text-[#2E86DE]">
                  {badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Profile */}
        <div className={`p-3 border-t border-white/10 ${sidebarOpen ? "flex items-center gap-3" : "flex justify-center"}`}>
          <div className="w-8 h-8 bg-[#2E86DE] rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">{userInitials}</div>
          {sidebarOpen && (
            <div className="min-w-0">
              <div className="text-white text-xs font-semibold truncate">{userName}</div>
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
              <span className="font-semibold text-[#1E3A5F]">Dashboard</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 bg-[#F4F6F9] border border-[#D8E2EE] rounded-xl px-3 py-2 w-52">
              <svg className="w-4 h-4 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input type="text" placeholder="Search candidates…" className="bg-transparent outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] w-full" />
            </div>

            {/* Post Job CTA */}
            <button onClick={() => showToast("Redirecting to post a job…")}
              className="hidden sm:flex items-center gap-2 bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold px-4 py-2 rounded-xl transition-all shadow-md shadow-[#2E86DE]/20 hover:-translate-y-0.5">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Post a Job
            </button>

            {/* Notifications */}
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
                    { icon: "📋", text: "Sarah Johnson applied for Frontend Dev",     time: "5m ago",  color: "bg-[#EBF4FF]" },
                    { icon: "📅", text: "Interview reminder: Aisha @ 10:00 AM",       time: "30m ago", color: "bg-emerald-50" },
                    { icon: "💬", text: "New message from Lily Chen",                  time: "1h ago",  color: "bg-purple-50"  },
                    { icon: "🎯", text: "Data Scientist role hit 60 applications",     time: "2h ago",  color: "bg-amber-50"   },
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
            <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-semibold transition-all duration-300 ${toast.type === "success" ? "bg-emerald-500 text-white" : "bg-red-500 text-white"}`}>
              {toast.type === "success" ? "✓" : "✕"} {toast.msg}
            </div>
          )}

          {/* Page header */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-[#1E3A5F]">Good morning, {userName} 👋</h1>
              <p className="text-[#6B7C93] text-sm mt-0.5">You have <span className="font-semibold text-[#2E86DE]">{applications.filter(a => a.status === "Interviewed").length} interviews</span> scheduled and <span className="font-semibold text-[#1E3A5F]">{applications.filter(a => a.status === "Pending").length} new applications</span> to review.</p>
            </div>
            <div className="text-xs text-[#6B7C93] bg-white border border-[#D8E2EE] rounded-xl px-4 py-2.5 font-medium">
              📅 {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
            </div>
          </div>

          {/* ── KPI Cards ── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {stats.map(({ label, value, change, positive, icon, color }) => (
              <div key={label} className="bg-white rounded-2xl border border-[#D8E2EE] p-5 hover:shadow-md hover:shadow-[#2E86DE]/5 transition-all">
                <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center text-lg mb-3`}>{icon}</div>
                <div className="text-2xl font-bold text-[#1E3A5F]">{value}</div>
                <div className="text-xs text-[#6B7C93] mt-0.5">{label}</div>
                <div className={`flex items-center gap-1 text-[11px] font-semibold mt-2 ${positive ? "text-emerald-600" : "text-red-500"}`}>
                  {positive ? "▲" : "▼"} {change}
                </div>
              </div>
            ))}
          </div>

          {/* ── Candidate Pipeline ── */}
          <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5 mb-5">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-sm font-bold text-[#1E3A5F]">Candidate Pipeline</h2>
                <p className="text-xs text-[#6B7C93] mt-0.5">All active jobs combined</p>
              </div>
              <span className="text-xs text-[#2E86DE] font-semibold cursor-pointer hover:underline">View details</span>
            </div>
            <div className="flex items-end gap-2">
              {pipeline.map(({ stage, count, color, textColor }, i) => (
                <div key={stage} className="flex-1 flex flex-col items-center gap-2">
                  {/* Funnel connector */}
                  <div className={`text-xs font-bold px-1 py-0.5 rounded-lg text-center`} style={{ color }}>
                    {count}
                  </div>
                  <div className="w-full rounded-t-xl transition-all duration-700 relative group cursor-pointer hover:opacity-80"
                    style={{ height: `${(count / maxPipeline) * 80 + 16}px`, backgroundColor: color }}>
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-[#1E3A5F] text-white text-[9px] font-bold px-2 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                      {count} candidates
                    </div>
                  </div>
                  <span className="text-[10px] text-[#6B7C93] font-medium text-center">{stage}</span>
                  {i < pipeline.length - 1 && (
                    <svg className="absolute hidden" viewBox="0 0 8 8"><path d="M0 4 L4 0 L8 4" /></svg>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* ── 2-col: Recent Applications + Today's Interviews ── */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-5">

            {/* Recent Applications */}
            <div className="xl:col-span-2 bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#D8E2EE] flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[#1E3A5F]">Recent Applications</h2>
                  <p className="text-xs text-[#6B7C93] mt-0.5">Latest candidates across all jobs</p>
                </div>
                <button className="text-xs text-[#2E86DE] font-semibold hover:underline">View all {applications.length}</button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#F4F6F9] bg-[#F4F6F9]/60">
                      <th className="px-5 py-2.5 text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Candidate</th>
                      <th className="px-5 py-2.5 text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider hidden md:table-cell">Job</th>
                      <th className="px-5 py-2.5 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Score</th>
                      <th className="px-5 py-2.5 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Status</th>
                      <th className="px-5 py-2.5 text-right text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Applied</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F6F9]">
                    {recentApps.length === 0 ? (
                      <tr><td colSpan={5} className="px-5 py-8 text-center text-sm text-[#6B7C93]">No applications yet.</td></tr>
                    ) : recentApps.map((a) => (
                      <tr key={a.id} className="hover:bg-[#F4F6F9]/60 transition-colors cursor-pointer group">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 ${a.avatarColor} rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0`}>{a.avatar}</div>
                            <div className="min-w-0">
                              <div className="font-semibold text-[#1E3A5F] text-sm truncate">{a.name}</div>
                              <div className="text-[10px] text-[#6B7C93]">{a.exp} exp · {a.location}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3 hidden md:table-cell">
                          <span className="text-xs text-[#6B7C93]">{a.job}</span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex justify-center">
                            <ScoreBar score={a.score} />
                          </div>
                        </td>
                        <td className="px-5 py-3 text-center">
                          <StatusBadge status={a.status} />
                        </td>
                        <td className="px-5 py-3 text-right text-xs text-[#6B7C93]">{a.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Today's Interviews */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#D8E2EE] flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[#1E3A5F]">Today's Interviews</h2>
                  <p className="text-xs text-[#6B7C93] mt-0.5">0 scheduled</p>
                </div>
                <button className="text-xs text-[#2E86DE] font-semibold hover:underline">Calendar</button>
              </div>
              <div className="flex flex-col items-center justify-center py-12 px-5 text-center">
                <div className="w-12 h-12 bg-[#EBF4FF] rounded-2xl flex items-center justify-center text-2xl mb-3">📅</div>
                <p className="text-sm font-semibold text-[#1E3A5F]">No interviews scheduled</p>
                <p className="text-xs text-[#6B7C93] mt-1">Interview scheduling coming soon.</p>
              </div>
            </div>
          </div>

          {/* ── My Jobs + Activity ── */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

            {/* My Active Jobs */}
            <div className="xl:col-span-2 bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#D8E2EE] flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[#1E3A5F]">My Job Postings</h2>
                  <p className="text-xs text-[#6B7C93] mt-0.5">Performance overview</p>
                </div>
                <button onClick={() => showToast("Redirecting to post a job…")}
                  className="flex items-center gap-1.5 bg-[#EBF4FF] hover:bg-[#2E86DE] text-[#2E86DE] hover:text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-all">
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  New Job
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#F4F6F9] bg-[#F4F6F9]/60">
                      <th className="px-5 py-2.5 text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Job Title</th>
                      <th className="px-5 py-2.5 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Views</th>
                      <th className="px-5 py-2.5 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Apps</th>
                      <th className="px-5 py-2.5 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider hidden md:table-cell">Deadline</th>
                      <th className="px-5 py-2.5 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Status</th>
                      <th className="px-5 py-2.5 text-right text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F6F9]">
                    {myJobs.length === 0 ? (
                      <tr><td colSpan={6} className="px-5 py-8 text-center text-sm text-[#6B7C93]">No jobs posted yet.</td></tr>
                    ) : myJobs.map((j) => (
                      <tr key={j.id} className="hover:bg-[#F4F6F9]/60 transition-colors group">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 ${j.logoColor} rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0`}>{j.logo}</div>
                            <div>
                              <div className="font-semibold text-[#1E3A5F] text-sm">{j.title}</div>
                              <div className="text-[10px] text-[#6B7C93]">Posted {j.posted}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-center text-sm text-[#6B7C93]">{j.views.toLocaleString()}</td>
                        <td className="px-5 py-3.5 text-center">
                          <div className="flex flex-col items-center">
                            <span className="text-sm font-bold text-[#1E3A5F]">{j.applications}</span>
                            {j.new > 0 && <span className="text-[9px] font-bold text-emerald-600">+{j.new} new</span>}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-center hidden md:table-cell text-xs text-[#6B7C93]">{j.deadline}</td>
                        <td className="px-5 py-3.5 text-center"><StatusBadge status={j.status} /></td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => showToast(`Viewing ${j.title}`)} className="w-7 h-7 bg-[#EBF4FF] hover:bg-[#2E86DE] text-[#2E86DE] hover:text-white rounded-lg flex items-center justify-center transition-all">
                              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
                              </svg>
                            </button>
                            <button onClick={() => showToast(`Editing ${j.title}`)} className="w-7 h-7 bg-[#F4F6F9] hover:bg-[#1E3A5F] text-[#6B7C93] hover:text-white rounded-lg flex items-center justify-center transition-all">
                              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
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

            {/* Activity Feed */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#D8E2EE]">
                <h2 className="text-sm font-bold text-[#1E3A5F]">Recent Activity</h2>
                <p className="text-xs text-[#6B7C93] mt-0.5">Live updates</p>
              </div>
              <div className="divide-y divide-[#F4F6F9]">
                {activity.length === 0 ? (
                  <div className="px-5 py-8 text-center text-sm text-[#6B7C93]">No activity yet.</div>
                ) : activity.map(({ icon, text, time, color }, i) => (
                  <div key={i} className="px-5 py-3.5 flex items-start gap-3 hover:bg-[#F4F6F9]/60 transition-colors">
                    <div className={`w-8 h-8 ${color} rounded-xl flex items-center justify-center text-sm shrink-0 mt-0.5`}>{icon}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-[#1E3A5F] leading-snug">{text}</p>
                      <p className="text-[10px] text-[#aab8cb] mt-0.5">{time}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="px-5 py-3 border-t border-[#F4F6F9]">
                <button className="text-xs text-[#2E86DE] font-semibold hover:underline w-full text-center">View full activity log</button>
              </div>
            </div>
          </div>

          {/* ── Quick Actions ── */}
          <div className="mt-5 bg-white rounded-2xl border border-[#D8E2EE] p-5">
            <h2 className="text-sm font-bold text-[#1E3A5F] mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {[
                { icon: "💼", label: "Post New Job",       color: "bg-[#EBF4FF] text-[#2E86DE]", action: "Job post form opened." },
                { icon: "📋", label: "Review Applications", color: "bg-purple-50 text-purple-600",  action: "Opening applications…"  },
                { icon: "📅", label: "Schedule Interview",  color: "bg-amber-50 text-amber-600",    action: "Opening scheduler…"     },
                { icon: "💬", label: "Message Candidate",   color: "bg-emerald-50 text-emerald-600",action: "Opening messages…"      },
                { icon: "📊", label: "View Analytics",      color: "bg-[#EBF4FF] text-[#1E3A5F]",  action: "Opening analytics…"    },
                { icon: "📤", label: "Export Report",       color: "bg-[#F4F6F9] text-[#6B7C93]",  action: "Report exported."       },
              ].map(({ icon, label, color, action }) => (
                <button key={label} onClick={() => showToast(action)}
                  className="flex flex-col items-center gap-2.5 p-4 bg-[#F4F6F9] hover:bg-white border border-transparent hover:border-[#D8E2EE] rounded-2xl transition-all hover:shadow-md hover:-translate-y-0.5 group">
                  <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center text-xl`}>{icon}</div>
                  <span className="text-xs font-semibold text-[#1E3A5F] text-center leading-tight">{label}</span>
                </button>
              ))}
            </div>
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
    </div>
  );
};

export default RecruiterDashboard;

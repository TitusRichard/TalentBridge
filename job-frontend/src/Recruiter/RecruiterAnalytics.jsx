import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getRecruiterAnalyticsAPI } from "../services/allAPIs";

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

const STATUS_COLORS = {
  Pending:     "#D8E2EE",
  Reviewed:    "#F59E0B",
  Shortlisted: "#8B5CF6",
  Interviewed: "#3B82F6",
  Offered:     "#10B981",
  Rejected:    "#EF4444",
  Withdrawn:   "#6B7C93",
};

const RANGES = ["This Week", "This Month", "Last 6 Months", "This Year"];
const RANGE_MAP = {
  "This Week":     "week",
  "This Month":    "month",
  "Last 6 Months": "6months",
  "This Year":     "year",
};

const Skeleton = ({ className }) => (
  <div className={`animate-pulse bg-[#E8EEF4] rounded-xl ${className}`} />
);

const maxVal = (data, key) => Math.max(1, ...data.map((d) => d[key] || 0));
const allZero = (data, key) => data.every((d) => !d[key]);

// ── Bar chart ──────────────────────────────────────────────────────
const BarChart = ({ data, color, secondKey, secondColor }) => {
  const firstMax  = maxVal(data.length ? data : [{ applications: 0 }], "applications");
  const secondMax = secondKey ? maxVal(data.length ? data : [{ [secondKey]: 0 }], secondKey) : 0;
  const maxV = Math.max(firstMax, secondMax, 1);
  return (
    <div className="flex items-end gap-2 h-44 w-full">
      {data.map((d) => (
        <div key={d.label} className="flex-1 flex flex-col items-center gap-1.5">
          <div className="w-full flex items-end gap-0.5 h-36">
            {/* Applications bar */}
            <div className="flex-1 flex flex-col justify-end h-full">
              <div
                className="w-full rounded-t-md transition-all duration-500 cursor-pointer group relative hover:opacity-80"
                style={{ height: `${(d.applications / maxV) * 100}%`, backgroundColor: color }}
              >
                <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-[#1E3A5F] text-white text-[9px] font-bold px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                  {d.applications.toLocaleString()} apps
                </div>
              </div>
            </div>
            {/* Jobs bar (if secondKey provided) */}
            {secondKey && (
              <div className="flex-1 flex flex-col justify-end h-full">
                <div
                  className="w-full rounded-t-md transition-all duration-500 cursor-pointer group relative hover:opacity-80"
                  style={{ height: `${((d[secondKey] ?? 0) / maxV) * 100}%`, backgroundColor: secondColor }}
                >
                  <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-[#1E3A5F] text-white text-[9px] font-bold px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                    {(d[secondKey] ?? 0).toLocaleString()} jobs
                  </div>
                </div>
              </div>
            )}
          </div>
          <span className="text-[10px] text-[#6B7C93] font-medium">{d.label}</span>
        </div>
      ))}
    </div>
  );
};

// ── Donut chart ────────────────────────────────────────────────────
const DonutChart = ({ data }) => {
  const total = data.reduce((s, d) => s + d.count, 0);
  const size = 140, r = 52, cx = size / 2, cy = size / 2;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          {data.map((d) => {
            const dash = (d.count / total) * circ;
            const gap  = circ - dash;
            const el   = (
              <circle key={d.label} cx={cx} cy={cy} r={r} fill="none"
                stroke={d.color} strokeWidth="20"
                strokeDasharray={`${dash} ${gap}`} strokeDashoffset={-offset} strokeLinecap="butt" />
            );
            offset += dash;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-bold text-[#1E3A5F]">{total >= 1000 ? `${(total/1000).toFixed(1)}k` : total}</span>
          <span className="text-[10px] text-[#6B7C93]">Total</span>
        </div>
      </div>
      <div className="w-full space-y-2">
        {data.map((d) => (
          <div key={d.label} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: d.color }} />
              <span className="text-xs text-[#6B7C93]">{d.label}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-16 h-1.5 bg-[#F4F6F9] rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${d.pct}%`, backgroundColor: d.color }} />
              </div>
              <span className="text-xs font-bold text-[#1E3A5F] w-7 text-right">{d.pct}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════
const RecruiterAnalytics = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen]           = useState(true);
  const [notifOpen, setNotifOpen]               = useState(false);
  const [profileMenuOpen, setProfileMenuOpen]   = useState(false);
  const [range, setRange]                       = useState("This Year");
  const [loading, setLoading]                   = useState(true);
  const [analytics, setAnalytics]               = useState(null);
  const [toast, setToast]                       = useState(null);

  const user         = JSON.parse(sessionStorage.getItem("user") || "null");
  const userName     = user?.name || "Recruiter";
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
    let isCurrent = true;
    setLoading(true);
    getRecruiterAnalyticsAPI(RANGE_MAP[range])
      .then((res) => {
        if (!isCurrent) return;
        if (res?.data) setAnalytics(res.data);
        else showToast("Failed to load analytics.", "error");
      })
      .catch(() => { if (isCurrent) showToast("Failed to load analytics.", "error"); })
      .finally(() => { if (isCurrent) setLoading(false); });
    return () => { isCurrent = false; };
  }, [range]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Derived ───────────────────────────────────────────────────
  const kpi        = analytics?.kpi             || {};
  const chartData  = analytics?.activityData    || [];
  const statusRaw  = analytics?.statusBreakdown || [];
  const topJobs    = analytics?.topJobs         || [];
  const funnel     = analytics?.funnel          || {};

  const statusBreakdown = (() => {
    const total = statusRaw.reduce((s, x) => s + x.count, 0);
    return statusRaw.map((s) => ({
      label: s.label,
      count: s.count,
      color: STATUS_COLORS[s.label] || "#6B7C93",
      pct:   total > 0 ? Math.round((s.count / total) * 100) : 0,
    }));
  })();

  const KPI_CARDS = [
    { label: "Total Jobs Posted",       value: kpi.totalJobs?.toLocaleString()           ?? "—", icon: "💼", color: "bg-[#EBF4FF] text-[#2E86DE]"   },
    { label: "Active Jobs",             value: kpi.activeJobs?.toLocaleString()          ?? "—", icon: "✅", color: "bg-emerald-50 text-emerald-600" },
    { label: "Total Applications",      value: kpi.totalApplications?.toLocaleString()  ?? "—", icon: "📋", color: "bg-purple-50 text-purple-600"   },
    { label: "Offers Extended",         value: kpi.hiredCount?.toLocaleString()          ?? "—", icon: "🎯", color: "bg-amber-50 text-amber-600"     },
    { label: "Hire Rate",               value: kpi.hireRate != null ? `${kpi.hireRate}%` : "—", icon: "📊", color: "bg-rose-50 text-rose-500"       },
    { label: `${range} Applications`,   value: kpi.periodApps != null ? `+${kpi.periodApps}` : "—", icon: "📈", color: "bg-[#EBF4FF] text-[#2E86DE]" },
  ];

  const funnelData = [
    { label: "Applied",    value: funnel.totalApplications || 0, pct: funnel.totalApplications > 0 ? 100 : 0,                                                                                    color: "bg-[#1E3A5F]"   },
    { label: "Reviewed",   value: funnel.reviewed    || 0,       pct: funnel.totalApplications > 0 ? Math.round((funnel.reviewed    / funnel.totalApplications) * 100) : 0,                      color: "bg-[#2E86DE]"   },
    { label: "Shortlisted",value: funnel.shortlisted || 0,       pct: funnel.totalApplications > 0 ? Math.round((funnel.shortlisted / funnel.totalApplications) * 100) : 0,                      color: "bg-amber-400"   },
    { label: "Interviewed",value: funnel.interviewed || 0,       pct: funnel.totalApplications > 0 ? Math.round((funnel.interviewed / funnel.totalApplications) * 100) : 0,                      color: "bg-purple-500"  },
    { label: "Offered",    value: funnel.hired       || 0,       pct: funnel.totalApplications > 0 ? Math.round((funnel.hired       / funnel.totalApplications) * 100) : 0,                      color: "bg-emerald-500" },
  ];

  const today = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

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
        <nav className="flex-1 py-4 space-y-1 px-2">
          {SIDEBAR_ITEMS.map(({ icon, label, badge, path }) => (
            <button key={label} onClick={() => navigate(path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150
                ${label === "Analytics" ? "bg-[#2E86DE] text-white shadow-lg shadow-[#2E86DE]/30" : "text-white/50 hover:bg-white/10 hover:text-white"}`}>
              <span className="text-base shrink-0">{icon}</span>
              {sidebarOpen && <span className="text-sm font-medium whitespace-nowrap flex-1 text-left">{label}</span>}
              {sidebarOpen && badge && (
                <span className="w-5 h-5 bg-white/20 text-white text-[9px] font-bold rounded-full flex items-center justify-center shrink-0">{badge}</span>
              )}
            </button>
          ))}
        </nav>
        <div className={`p-3 border-t border-white/10 ${sidebarOpen ? "flex items-center gap-3" : "flex justify-center"}`}>
          <div className="w-8 h-8 bg-[#2E86DE] rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">{userInitials}</div>
          {sidebarOpen && (
            <div className="min-w-0">
              <div className="text-white text-xs font-semibold truncate">{userName}</div>
              <div className="text-white/40 text-[10px] truncate">Recruiter</div>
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
              <span className="font-semibold text-[#1E3A5F]">Analytics</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Notifications */}
            <div className="relative">
              <button onClick={() => setNotifOpen(!notifOpen)} className="relative w-9 h-9 flex items-center justify-center rounded-xl border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] transition-all">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-12 w-72 bg-white border border-[#D8E2EE] rounded-2xl shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#D8E2EE]">
                    <span className="text-sm font-bold text-[#1E3A5F]">Notifications</span>
                  </div>
                  <div className="px-4 py-8 text-center text-xs text-[#6B7C93]">No new notifications</div>
                </div>
              )}
            </div>
            {/* Profile */}
            <div className="relative">
              <button onClick={() => setProfileMenuOpen(!profileMenuOpen)} className="w-9 h-9 bg-[#2E86DE] rounded-xl flex items-center justify-center text-white text-xs font-bold cursor-pointer hover:bg-[#1a6cbf] transition-colors">
                {userInitials}
              </button>
              {profileMenuOpen && (
                <div className="absolute right-0 top-12 w-48 bg-white rounded-xl border border-[#D8E2EE] shadow-lg py-1 z-50">
                  <div className="px-4 py-2.5 border-b border-[#D8E2EE]">
                    <p className="text-xs font-semibold text-[#1E3A5F] truncate">{userName}</p>
                    <p className="text-[10px] text-[#6B7C93] truncate">Recruiter</p>
                  </div>
                  <button onClick={() => { setProfileMenuOpen(false); navigate("/recruiter/settings"); }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#1E3A5F] hover:bg-[#F4F6F9] transition-colors">
                    <svg className="w-4 h-4 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                    </svg>
                    My Profile
                  </button>
                  <div className="border-t border-[#D8E2EE] my-1" />
                  <button onClick={handleLogout} className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors">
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
            <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-semibold transition-all duration-300 ${
              toast.type === "error" ? "bg-red-500 text-white" : "bg-emerald-500 text-white"
            }`}>
              {toast.type === "error" ? "✕" : "✓"} {toast.msg}
            </div>
          )}

          {/* Page header */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-[#1E3A5F]">Recruitment Analytics</h1>
              <p className="text-[#6B7C93] text-sm mt-0.5">Your hiring performance and pipeline insights — {today}</p>
            </div>
            <div className="flex bg-white border border-[#D8E2EE] rounded-xl p-1 gap-1">
              {RANGES.map((r) => (
                <button key={r} onClick={() => setRange(r)} disabled={loading}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all disabled:opacity-50
                    ${range === r ? "bg-[#2E86DE] text-white shadow-md shadow-[#2E86DE]/20" : "text-[#6B7C93] hover:text-[#1E3A5F]"}`}>
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* ── KPI Cards ── */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
            {loading
              ? Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-28" />)
              : KPI_CARDS.map(({ label, value, icon, color }) => (
                <div key={label} className="bg-white rounded-2xl border border-[#D8E2EE] p-4 hover:shadow-md hover:shadow-[#2E86DE]/5 transition-all">
                  <div className={`w-9 h-9 ${color} rounded-xl flex items-center justify-center text-base mb-3`}>{icon}</div>
                  <div className="text-lg font-bold text-[#1E3A5F] leading-tight">{value}</div>
                  <div className="text-[10px] text-[#6B7C93] mt-0.5">{label}</div>
                </div>
              ))
            }
          </div>

          {/* ── Applications Chart + Status Donut ── */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-5">

            {/* Bar Chart */}
            <div className="xl:col-span-2 bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <div className="mb-5">
                <h2 className="text-sm font-bold text-[#1E3A5F]">Activity Over Time</h2>
                <p className="text-xs text-[#6B7C93] mt-0.5">
                  {range === "This Week" ? "Daily counts this week" : `Monthly counts — ${range}`}
                </p>
              </div>
              <div className="flex items-center gap-4 mb-3 text-xs text-[#6B7C93]">
                <span className="flex items-center gap-1.5"><span className="w-3 h-1.5 rounded-sm inline-block bg-[#2E86DE]" /> Applications</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-1.5 rounded-sm inline-block bg-[#8B5CF6]" /> Jobs Posted</span>
              </div>
              {loading
                ? <Skeleton className="h-44 w-full" />
                : chartData.length === 0
                  ? <div className="h-44 flex flex-col items-center justify-center gap-2">
                      <span className="text-3xl">⚠️</span>
                      <p className="text-sm font-semibold text-[#1E3A5F]">Failed to load chart data</p>
                    </div>
                  : allZero(chartData, "applications") && allZero(chartData, "jobs")
                  ? <div className="h-44 flex flex-col items-center justify-center gap-2">
                      <span className="text-3xl">📊</span>
                      <p className="text-sm font-semibold text-[#1E3A5F]">No activity this period</p>
                      <p className="text-xs text-[#6B7C93]">Try selecting a wider date range</p>
                    </div>
                  : <BarChart data={chartData} color="#2E86DE" secondKey="jobs" secondColor="#8B5CF6" />
              }
            </div>

            {/* Donut */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <h2 className="text-sm font-bold text-[#1E3A5F] mb-1">Application Status</h2>
              <p className="text-xs text-[#6B7C93] mb-5">All-time breakdown by stage</p>
              {loading
                ? <Skeleton className="h-64 w-full" />
                : statusBreakdown.length === 0
                  ? <p className="text-xs text-[#6B7C93] text-center py-10">No application data yet</p>
                  : <DonutChart data={statusBreakdown} />
              }
            </div>
          </div>

          {/* ── Funnel + Top Jobs ── */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mb-5">

            {/* Conversion Funnel */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <h2 className="text-sm font-bold text-[#1E3A5F] mb-1">Hiring Funnel</h2>
              <p className="text-xs text-[#6B7C93] mb-5">All-time conversion across stages</p>
              {loading
                ? <Skeleton className="h-48 w-full" />
                : (funnel.totalApplications || 0) === 0
                  ? <div className="h-48 flex flex-col items-center justify-center gap-2">
                      <span className="text-3xl">🔍</span>
                      <p className="text-sm font-semibold text-[#1E3A5F]">No funnel data yet</p>
                    </div>
                  : <div className="space-y-3">
                      {funnelData.map(({ label, value, pct, color }) => (
                        <div key={label} className="flex items-center gap-3">
                          <div className="w-20 text-xs text-[#6B7C93] font-medium text-right shrink-0">{label}</div>
                          <div className="flex-1 h-7 bg-[#F4F6F9] rounded-lg overflow-hidden">
                            <div className={`h-full ${color} rounded-lg flex items-center justify-end pr-2 transition-all duration-700`}
                              style={{ width: `${Math.max(pct, 2)}%` }}>
                              <span className="text-[10px] font-bold text-white">{value}</span>
                            </div>
                          </div>
                          <div className="w-10 text-xs font-bold text-[#1E3A5F] text-right shrink-0">{pct}%</div>
                        </div>
                      ))}
                    </div>
              }
            </div>

            {/* Top Jobs */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#D8E2EE]">
                <h2 className="text-sm font-bold text-[#1E3A5F]">Top Jobs by Applications</h2>
                <p className="text-xs text-[#6B7C93] mt-0.5">Your most applied-to roles</p>
              </div>
              {loading
                ? <div className="p-5"><Skeleton className="h-48 w-full" /></div>
                : topJobs.length === 0
                  ? <div className="flex flex-col items-center justify-center py-12 text-center px-5">
                      <span className="text-3xl mb-2">💼</span>
                      <p className="text-sm font-semibold text-[#1E3A5F]">No job data yet</p>
                      <p className="text-xs text-[#6B7C93]">Post jobs to see rankings</p>
                    </div>
                  : <div className="divide-y divide-[#F4F6F9]">
                      {topJobs.map((job, i) => (
                        <div key={i} className="flex items-center gap-4 px-5 py-3.5 hover:bg-[#F4F6F9]/60 transition-colors">
                          <div className="w-7 h-7 bg-[#EBF4FF] rounded-lg flex items-center justify-center text-[#2E86DE] font-bold text-xs shrink-0">
                            {i + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold text-[#1E3A5F] text-sm truncate">{job.title}</div>
                            <div className="text-[10px] text-[#6B7C93]">Hire rate: {job.hireRate}</div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-sm font-bold text-[#1E3A5F]">{job.applications}</div>
                            <div className="text-[10px] text-[#6B7C93]">apps</div>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            job.status === "Open" ? "bg-emerald-50 text-emerald-600" :
                            job.status === "Paused" ? "bg-amber-50 text-amber-600" : "bg-[#F4F6F9] text-[#6B7C93]"
                          }`}>{job.status}</span>
                        </div>
                      ))}
                    </div>
              }
            </div>
          </div>

        </main>

        {/* ── Footer ── */}
        <footer className="bg-white border-t border-[#D8E2EE] px-6 py-4 flex items-center justify-between text-xs text-[#6B7C93]">
          <span>© 2026 TalentBridge · Recruiter Portal</span>
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full inline-block animate-pulse" />
            All systems operational
          </span>
        </footer>
      </div>
    </div>
  );
};

export default RecruiterAnalytics;

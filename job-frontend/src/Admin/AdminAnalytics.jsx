import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getAdminAnalyticsAPI } from "../services/allAPIs";

// ── Sidebar ────────────────────────────────────────────────────────
const SIDEBAR_ITEMS = [
  { icon: "📊", label: "Dashboard",    path: "/admin"              },
  { icon: "💼", label: "Job Listings", path: "/admin/jobs"         },
  { icon: "👥", label: "Users",        path: "/admin/users"        },
  { icon: "🏢", label: "Companies",    path: "/admin/companies"    },
  { icon: "📋", label: "Applications", path: "/admin/applications" },
  { icon: "📈", label: "Analytics",    path: "/admin/analytics"    },
  { icon: "⚙️", label: "Settings",     path: "/admin/settings"     },
];

// ── Status colour map & logo colours ─────────────────────────────
const STATUS_COLORS = {
  Pending:     "#D8E2EE",
  Reviewed:    "#F59E0B",
  Shortlisted: "#8B5CF6",
  Interviewed: "#3B82F6",
  Offered:     "#10B981",
  Rejected:    "#EF4444",
  Withdrawn:   "#6B7C93",
};

const LOGO_COLORS = [
  "bg-[#2E86DE]", "bg-[#10B981]", "bg-[#8B5CF6]", "bg-[#F59E0B]", "bg-[#EF4444]",
];

const Skeleton = ({ className }) => (
  <div className={`animate-pulse bg-[#E8EEF4] rounded-xl ${className}`} />
);

const RANGES = ["This Week", "This Month", "Last 6 Months", "This Year"];

// ── Helpers ────────────────────────────────────────────────────────
const maxVal = (data, key) => Math.max(1, ...data.map((d) => d[key] || 0));
const allZero = (data, key) => data.every((d) => !d[key]);

const BarGroup = ({ data, keys, colors, maxV }) => (
  <div className="flex items-end gap-2 h-44 w-full">
    {data.map((d) => (
      <div key={d.label} className="flex-1 flex flex-col items-center gap-1.5">
        <div className="w-full flex items-end gap-0.5 h-36">
          {keys.map((k, ki) => (
            <div key={k} className="flex-1 flex flex-col justify-end h-full">
              <div
                className="w-full rounded-t-md transition-all duration-500 cursor-pointer group relative hover:opacity-80"
                style={{ height: `${(d[k] / maxV) * 100}%`, backgroundColor: colors[ki] }}
              >
                <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-[#1E3A5F] text-white text-[9px] font-bold px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                  {d[k].toLocaleString()}
                </div>
              </div>
            </div>
          ))}
        </div>
        <span className="text-[10px] text-[#6B7C93] font-medium">{d.label}</span>
      </div>
    ))}
  </div>
);

// Donut chart using SVG conic-gradient simulation via stroke-dasharray
const DonutChart = ({ data }) => {
  const total = data.reduce((s, d) => s + d.count, 0);
  const size = 140;
  const r = 52;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          {data.map((d) => {
            const dash = (d.count / total) * circ;
            const gap = circ - dash;
            const el = (
              <circle
                key={d.label}
                cx={cx} cy={cy} r={r}
                fill="none"
                stroke={d.color}
                strokeWidth="20"
                strokeDasharray={`${dash} ${gap}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            );
            offset += dash;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-bold text-[#1E3A5F]">{total >= 1000 ? `${(total / 1000).toFixed(1)}k` : total}</span>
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
const AdminAnalytics = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeNav]                   = useState("Analytics");
  const [notifOpen, setNotifOpen]     = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [range, setRange]             = useState("This Year");

  const adminUser = JSON.parse(sessionStorage.getItem("user") || "null");
  const adminName = adminUser?.name || "Admin";
  const adminInitials = adminName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/");
  };
  const [chartMetric, setChartMetric] = useState("jobs");
  const [toast, setToast]             = useState(null);
  const [loading, setLoading]         = useState(true);
  const [analytics, setAnalytics]     = useState(null);

  const RANGE_MAP = {
    "This Week":     "week",
    "This Month":    "month",
    "Last 6 Months": "6months",
    "This Year":     "year",
  };

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    let isCurrent = true;
    setLoading(true);
    getAdminAnalyticsAPI(RANGE_MAP[range])
      .then((res) => {
        if (!isCurrent) return;
        if (res?.data) setAnalytics(res.data);
        else showToast("Failed to load analytics.", "error");
      })
      .catch(() => {
        if (!isCurrent) return;
        showToast("Failed to load analytics.", "error");
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });
    return () => { isCurrent = false; };
  }, [range]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Derived data ────────────────────────────────────────────────
  const kpi         = analytics?.kpi             || {};
  const chartData   = analytics?.activityData    || [];
  const statusRaw   = analytics?.statusBreakdown || [];
  const topCompanies= analytics?.topCompanies    || [];
  const topJobs     = analytics?.topJobs         || [];
  const geoData     = analytics?.geoDistribution || [];
  const funnel      = analytics?.funnel          || {};

  const maxV = maxVal(chartData.length ? chartData : [{ jobs: 0, users: 0 }], chartMetric);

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
    { label: "Total Applications", value: kpi.totalApplications?.toLocaleString() ?? "—", change: kpi.pctApps,  positive: !kpi.pctApps?.startsWith("-"),  icon: "📋", color: "bg-[#EBF4FF] text-[#2E86DE]"   },
    { label: "Job Seekers",        value: kpi.totalUsers?.toLocaleString()         ?? "—", change: kpi.pctUsers, positive: !kpi.pctUsers?.startsWith("-"), icon: "👥", color: "bg-emerald-50 text-emerald-600" },
    { label: "Jobs Posted",        value: kpi.totalJobs?.toLocaleString()          ?? "—", change: kpi.pctJobs,  positive: !kpi.pctJobs?.startsWith("-"),  icon: "💼", color: "bg-purple-50 text-purple-600"   },
    { label: "Hire Rate",          value: kpi.hireRate != null ? `${kpi.hireRate}%` : "—", change: null,         positive: true,                            icon: "🎯", color: "bg-amber-50 text-amber-600"     },
    { label: "Companies",          value: kpi.totalCompanies?.toLocaleString()     ?? "—", change: null,         positive: true,                            icon: "🏢", color: "bg-rose-50 text-rose-500"       },
    { label: "This Period Apps",   value: kpi.periodApps != null ? `+${kpi.periodApps}` : "—", change: null,    positive: true,                            icon: "📈", color: "bg-[#EBF4FF] text-[#2E86DE]"   },
  ];

  const funnelData = [
    { label: "Total Applied",  value: funnel.totalApplications || 0, pct: funnel.totalApplications > 0 ? 100 : 0, color: "bg-[#1E3A5F]"   },
    { label: "Reviewed",       value: funnel.reviewed    || 0, pct: funnel.totalApplications > 0 ? Math.round((funnel.reviewed    / funnel.totalApplications) * 100) : 0, color: "bg-[#2E86DE]"   },
    { label: "Shortlisted",    value: funnel.shortlisted || 0, pct: funnel.totalApplications > 0 ? Math.round((funnel.shortlisted / funnel.totalApplications) * 100) : 0, color: "bg-amber-400"   },
    { label: "Interviewed",    value: funnel.interviewed || 0, pct: funnel.totalApplications > 0 ? Math.round((funnel.interviewed / funnel.totalApplications) * 100) : 0, color: "bg-purple-500"  },
    { label: "Hired / Offered",value: funnel.hired       || 0, pct: funnel.totalApplications > 0 ? Math.round((funnel.hired       / funnel.totalApplications) * 100) : 0, color: "bg-emerald-500" },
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
          {SIDEBAR_ITEMS.map(({ icon, label, path }) => (
            <button key={label} onClick={() => navigate(path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150
                ${activeNav === label ? "bg-[#2E86DE] text-white shadow-lg shadow-[#2E86DE]/30" : "text-white/50 hover:bg-white/10 hover:text-white"}`}>
              <span className="text-base shrink-0">{icon}</span>
              {sidebarOpen && <span className="text-sm font-medium whitespace-nowrap">{label}</span>}
            </button>
          ))}
        </nav>
        <div className={`p-3 border-t border-white/10 ${sidebarOpen ? "flex items-center gap-3" : "flex justify-center"}`}>
          <div className="w-8 h-8 bg-[#2E86DE] rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">{adminInitials}</div>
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
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-[#6B7C93] hover:text-[#1E3A5F] transition-colors">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-[#6B7C93]">Admin</span>
              <svg className="w-3.5 h-3.5 text-[#D8E2EE]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>
              <span className="font-semibold text-[#1E3A5F]">Analytics</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 bg-[#F4F6F9] border border-[#D8E2EE] rounded-xl px-3 py-2 w-52">
              <svg className="w-4 h-4 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input type="text" placeholder="Search…" className="bg-transparent outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] w-full" />
            </div>
            <div className="relative">
              <button onClick={() => setNotifOpen(!notifOpen)} className="relative w-9 h-9 flex items-center justify-center rounded-xl border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] transition-all">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#2E86DE] text-white text-[9px] font-bold rounded-full flex items-center justify-center">3</span>
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-12 w-72 bg-white border border-[#D8E2EE] rounded-2xl shadow-xl shadow-black/10 z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#D8E2EE] flex items-center justify-between">
                    <span className="text-sm font-bold text-[#1E3A5F]">Notifications</span>
                    <span className="text-xs text-[#2E86DE] font-medium cursor-pointer hover:underline">Mark all read</span>
                  </div>
                  {[
                    { icon: "📈", text: "Applications up 18% this week",    time: "1h ago",  color: "bg-emerald-50" },
                    { icon: "📋", text: "Weekly analytics report ready",     time: "3h ago",  color: "bg-[#EBF4FF]" },
                    { icon: "⚠️", text: "Hire rate dropped below 12%",       time: "1d ago",  color: "bg-red-50"    },
                  ].map((n, i) => (
                    <div key={i} className="px-4 py-3 flex items-start gap-3 hover:bg-[#F4F6F9] transition-colors cursor-pointer border-b border-[#F4F6F9] last:border-0">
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
            <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-semibold transition-all duration-300 ${
              toast.type === "error" ? "bg-red-500 text-white" : "bg-emerald-500 text-white"
            }`}>
              {toast.type === "error" ? "✕" : "✓"} {toast.msg}
            </div>
          )}

          {/* Page header */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-[#1E3A5F]">Analytics Overview</h1>
              <p className="text-[#6B7C93] text-sm mt-0.5">Platform performance and growth insights — {today}</p>
            </div>
            <div className="flex items-center gap-3">
              {/* Date range tabs */}
              <div className="flex bg-white border border-[#D8E2EE] rounded-xl p-1 gap-1">
                {RANGES.map((r) => (
                  <button key={r} onClick={() => setRange(r)} disabled={loading}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all disabled:opacity-50
                      ${range === r ? "bg-[#2E86DE] text-white shadow-md shadow-[#2E86DE]/20" : "text-[#6B7C93] hover:text-[#1E3A5F]"}`}>
                    {r}
                  </button>
                ))}
              </div>
              <button onClick={() => showToast("Report exported.")}
                className="flex items-center gap-2 bg-[#1E3A5F] hover:bg-[#162d4a] text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-all shadow-md hover:-translate-y-0.5">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                Export
              </button>
            </div>
          </div>

          {/* ── KPI Cards ── */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
            {loading
              ? Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-28" />)
              : KPI_CARDS.map(({ label, value, change, positive, icon, color }) => (
                <div key={label} className="bg-white rounded-2xl border border-[#D8E2EE] p-4 hover:shadow-md hover:shadow-[#2E86DE]/5 transition-all">
                  <div className={`w-9 h-9 ${color} rounded-xl flex items-center justify-center text-base mb-3`}>{icon}</div>
                  <div className="text-lg font-bold text-[#1E3A5F] leading-tight">{value}</div>
                  <div className="text-[10px] text-[#6B7C93] mt-0.5">{label}</div>
                  {change && (
                    <div className={`text-[10px] font-bold mt-1.5 ${positive ? "text-emerald-600" : "text-red-500"}`}>
                      {positive ? "▲" : "▼"} {change} vs last period
                    </div>
                  )}
                </div>
              ))
            }
          </div>

          {/* ── Main Chart + Donut ── */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-5">

            {/* Bar Chart */}
            <div className="xl:col-span-2 bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-sm font-bold text-[#1E3A5F]">Activity Breakdown</h2>
                  <p className="text-xs text-[#6B7C93] mt-0.5">
                    {range === "This Week" ? "Daily totals this week" : `Monthly totals — ${range}`}
                  </p>
                </div>
                <div className="flex gap-1 bg-[#F4F6F9] border border-[#D8E2EE] rounded-xl p-1">
                  {[
                    { key: "jobs",         label: "Jobs",  color: "#8B5CF6" },
                    { key: "users",        label: "Users", color: "#10B981" },
                  ].map(({ key, label, color }) => (
                    <button key={key} onClick={() => setChartMetric(key)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all
                        ${chartMetric === key ? "bg-white text-[#1E3A5F] shadow-sm border border-[#D8E2EE]" : "text-[#6B7C93] hover:text-[#1E3A5F]"}`}>
                      <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: color }} />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Legend */}
              <div className="flex items-center gap-4 mb-3 text-xs text-[#6B7C93]">
                <span className="flex items-center gap-1.5"><span className="w-3 h-1.5 rounded-sm inline-block"
                  style={{ backgroundColor: chartMetric === "jobs" ? "#8B5CF6" : "#10B981" }} />
                  {chartMetric.charAt(0).toUpperCase() + chartMetric.slice(1)}
                </span>
              </div>

              {loading
                ? <Skeleton className="h-44 w-full" />
                : chartData.length === 0
                  ? <div className="h-44 flex flex-col items-center justify-center gap-2">
                      <span className="text-3xl">⚠️</span>
                      <p className="text-sm font-semibold text-[#1E3A5F]">Failed to load chart data</p>
                      <p className="text-xs text-[#6B7C93]">Check your connection or try refreshing</p>
                    </div>
                  : allZero(chartData, chartMetric)
                  ? <div className="h-44 flex flex-col items-center justify-center gap-2">
                      <span className="text-3xl">📊</span>
                      <p className="text-sm font-semibold text-[#1E3A5F]">No activity this period</p>
                      <p className="text-xs text-[#6B7C93]">Try selecting a wider date range</p>
                    </div>
                  : <BarGroup
                      data={chartData}
                      keys={[chartMetric]}
                      colors={chartMetric === "jobs" ? ["#8B5CF6"] : ["#10B981"]}
                      maxV={maxV}
                    />
              }
            </div>

            {/* Donut Chart */}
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

          {/* ── Growth Trend (sparklines) ── */}
          <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5 mb-5">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-sm font-bold text-[#1E3A5F]">Growth Trends</h2>
                <p className="text-xs text-[#6B7C93] mt-0.5">Jobs &amp; users — {range}</p>
              </div>
              <div className="flex items-center gap-4 text-xs text-[#6B7C93]">
                <span className="flex items-center gap-1.5"><span className="w-3 h-1.5 rounded-sm bg-[#8B5CF6] inline-block" />Jobs</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-1.5 rounded-sm bg-[#10B981] inline-block" />Users</span>
              </div>
            </div>
            {loading
              ? <Skeleton className="h-44 w-full" />
              : chartData.length === 0
                ? <div className="h-44 flex flex-col items-center justify-center gap-2">
                    <span className="text-3xl">⚠️</span>
                    <p className="text-sm font-semibold text-[#1E3A5F]">Failed to load chart data</p>
                    <p className="text-xs text-[#6B7C93]">Check your connection or try refreshing</p>
                  </div>
                : allZero(chartData, "jobs") && allZero(chartData, "users")
                ? <div className="h-44 flex flex-col items-center justify-center gap-2">
                    <span className="text-3xl">📈</span>
                    <p className="text-sm font-semibold text-[#1E3A5F]">No growth data this period</p>
                    <p className="text-xs text-[#6B7C93]">Activity will appear here once users and jobs are added</p>
                  </div>
                : <BarGroup
                    data={chartData}
                    keys={["jobs", "users"]}
                    colors={["#8B5CF6", "#10B981"]}
                    maxV={maxVal(chartData, "jobs")}
                  />
            }
          </div>

          {/* ── Bottom 3-col grid ── */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-5">

            {/* Top Companies */}
            <div className="xl:col-span-2 bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden shadow-sm">
              <div className="px-5 py-4 border-b border-[#D8E2EE] flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[#1E3A5F]">Top Hiring Companies</h2>
                  <p className="text-xs text-[#6B7C93] mt-0.5">Ranked by total applications received</p>
                </div>
                <span className="text-xs text-[#2E86DE] font-semibold cursor-pointer hover:underline">View all</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#F4F6F9] bg-[#F4F6F9]/60">
                      <th className="px-5 py-2.5 text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Company</th>
                      <th className="px-5 py-2.5 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Jobs</th>
                      <th className="px-5 py-2.5 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Applications</th>
                      <th className="px-5 py-2.5 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Hire Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F6F9]">
                    {loading
                      ? Array(5).fill(0).map((_, i) => (
                          <tr key={i}><td className="px-5 py-3" colSpan={4}><Skeleton className="h-8 w-full" /></td></tr>
                        ))
                      : topCompanies.length === 0
                        ? <tr><td colSpan={4} className="px-5 py-8 text-center text-xs text-[#6B7C93]">No data yet</td></tr>
                        : topCompanies.map((c, i) => (
                            <tr key={c.name} className="hover:bg-[#F4F6F9]/60 transition-colors">
                              <td className="px-5 py-3">
                                <div className="flex items-center gap-3">
                                  <span className="text-xs font-bold text-[#aab8cb] w-4">{i + 1}</span>
                                  <div className={`w-8 h-8 ${LOGO_COLORS[i % LOGO_COLORS.length]} rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0`}>
                                    {(c.name || "?")[0].toUpperCase()}
                                  </div>
                                  <span className="font-semibold text-[#1E3A5F] text-sm">{c.name}</span>
                                </div>
                              </td>
                              <td className="px-5 py-3 text-center text-sm font-medium text-[#1E3A5F]">{c.jobs}</td>
                              <td className="px-5 py-3 text-center">
                                <span className="text-sm font-bold text-[#1E3A5F]">{c.applications}</span>
                              </td>
                              <td className="px-5 py-3 text-center">
                                <span className="text-xs font-bold bg-emerald-50 text-emerald-600 border border-emerald-200 px-2.5 py-0.5 rounded-full">{c.hireRate}</span>
                              </td>
                            </tr>
                          ))
                    }
                  </tbody>
                </table>
              </div>
            </div>

            {/* Geographic Distribution */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <h2 className="text-sm font-bold text-[#1E3A5F] mb-1">Geographic Distribution</h2>
              <p className="text-xs text-[#6B7C93] mb-5">Top applicant locations</p>
              {loading
                ? <Skeleton className="h-48 w-full" />
                : geoData.length === 0
                  ? <p className="text-xs text-[#6B7C93] text-center py-8">No location data yet</p>
                  : (
                    <div className="space-y-3">
                      {geoData.map(({ location, count, pct }) => (
                        <div key={location}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-medium text-[#1E3A5F] truncate max-w-[130px]">{location}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-[#6B7C93]">{count.toLocaleString()}</span>
                              <span className="text-xs font-bold text-[#1E3A5F]">{pct}%</span>
                            </div>
                          </div>
                          <div className="h-1.5 bg-[#F4F6F9] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#2E86DE] rounded-full transition-all duration-700"
                              style={{ width: `${pct}%`, opacity: 0.4 + pct / 100 }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )
              }

              {/* Quick stats */}
              <div className="mt-5 pt-4 border-t border-[#F4F6F9] grid grid-cols-2 gap-3">
                <div className="bg-[#F4F6F9] rounded-xl p-3 text-center">
                  <div className="text-lg font-bold text-[#1E3A5F]">{loading ? "—" : geoData.length}</div>
                  <div className="text-[10px] text-[#6B7C93]">Locations</div>
                </div>
                <div className="bg-[#EBF4FF] rounded-xl p-3 text-center">
                  <div className="text-lg font-bold text-[#2E86DE]">
                    {loading ? "—" : `${geoData.find(g => g.location?.toLowerCase().includes("remote"))?.pct ?? 0}%`}
                  </div>
                  <div className="text-[10px] text-[#6B7C93]">Remote</div>
                </div>
              </div>
            </div>
          </div>

          {/* ── Top Jobs Table ── */}
          <div className="bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden shadow-sm mb-5">
            <div className="px-5 py-4 border-b border-[#D8E2EE] flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#1E3A5F]">Top Performing Jobs</h2>
                <p className="text-xs text-[#6B7C93] mt-0.5">Jobs with highest engagement this period</p>
              </div>
              <span className="text-xs text-[#2E86DE] font-semibold cursor-pointer hover:underline">View all</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#F4F6F9] bg-[#F4F6F9]/60">
                    <th className="px-5 py-2.5 text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">#</th>
                    <th className="px-5 py-2.5 text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Job Title</th>
                    <th className="px-5 py-2.5 text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider hidden md:table-cell">Company</th>
                    <th className="px-5 py-2.5 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Applications</th>
                    <th className="px-5 py-2.5 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Hire Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F6F9]">
                  {loading
                    ? Array(5).fill(0).map((_, i) => (
                        <tr key={i}><td className="px-5 py-3" colSpan={5}><Skeleton className="h-8 w-full" /></td></tr>
                      ))
                    : topJobs.length === 0
                      ? <tr><td colSpan={5} className="px-5 py-8 text-center text-xs text-[#6B7C93]">No data yet</td></tr>
                      : topJobs.map((j, i) => (
                          <tr key={i} className="hover:bg-[#F4F6F9]/60 transition-colors">
                            <td className="px-5 py-3.5 text-xs font-bold text-[#aab8cb] w-8">{i + 1}</td>
                            <td className="px-5 py-3.5 font-semibold text-[#1E3A5F]">{j.title}</td>
                            <td className="px-5 py-3.5 hidden md:table-cell text-sm text-[#6B7C93]">{j.company}</td>
                            <td className="px-5 py-3.5 text-center">
                              <span className="text-sm font-bold text-[#1E3A5F]">{j.applications}</span>
                            </td>
                            <td className="px-5 py-3.5 text-center">
                              <span className="text-xs font-bold bg-[#EBF4FF] text-[#2E86DE] px-2.5 py-0.5 rounded-full">{j.hireRate}</span>
                            </td>
                          </tr>
                        ))
                  }
                </tbody>
              </table>
            </div>
          </div>

          {/* ── Funnel + Platform Summary ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            {/* Conversion Funnel */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <h2 className="text-sm font-bold text-[#1E3A5F] mb-1">Conversion Funnel</h2>
              <p className="text-xs text-[#6B7C93] mb-5">From application to hire</p>
              {loading
                ? <Skeleton className="h-48 w-full" />
                : funnel.totalApplications === 0
                  ? <div className="h-48 flex flex-col items-center justify-center gap-2">
                      <span className="text-3xl">🎯</span>
                      <p className="text-sm font-semibold text-[#1E3A5F]">No applications yet</p>
                      <p className="text-xs text-[#6B7C93]">Funnel will populate once candidates apply</p>
                    </div>
                  : (
                  <div className="space-y-2">
                    {funnelData.map(({ label, value, pct, color }) => (
                      <div key={label}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-[#1E3A5F]">{label}</span>
                          <span className="text-xs font-bold text-[#6B7C93]">{value.toLocaleString()}</span>
                        </div>
                        <div className="h-5 bg-[#F4F6F9] rounded-lg overflow-hidden">
                          <div className={`h-full ${color} rounded-lg flex items-center justify-end pr-2 transition-all duration-700`} style={{ width: `${pct || 0}%` }}>
                            {pct > 5 && <span className="text-[9px] font-bold text-white">{pct}%</span>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              }
            </div>

            {/* Platform Summary */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <h2 className="text-sm font-bold text-[#1E3A5F] mb-1">Platform Summary</h2>
              <p className="text-xs text-[#6B7C93] mb-5">Live counts across the platform</p>
              {loading
                ? <Skeleton className="h-48 w-full" />
                : (
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { icon: "📋", label: "Total Applications", value: kpi.totalApplications?.toLocaleString() ?? "0", bg: "bg-[#EBF4FF]",   fg: "text-[#2E86DE]"    },
                      { icon: "👥", label: "Job Seekers",         value: kpi.totalUsers?.toLocaleString()         ?? "0", bg: "bg-emerald-50", fg: "text-emerald-600" },
                      { icon: "💼", label: "Jobs Posted",         value: kpi.totalJobs?.toLocaleString()          ?? "0", bg: "bg-purple-50",  fg: "text-purple-600"  },
                      { icon: "🏢", label: "Companies",           value: kpi.totalCompanies?.toLocaleString()     ?? "0", bg: "bg-rose-50",    fg: "text-rose-500"    },
                      { icon: "✅", label: "Offers Made",         value: funnel.hired?.toLocaleString()           ?? "0", bg: "bg-emerald-50", fg: "text-emerald-600" },
                      { icon: "📈", label: "Period Apps",         value: `+${kpi.periodApps ?? 0}`,                       bg: "bg-amber-50",   fg: "text-amber-600"   },
                    ].map(({ icon, label, value, bg, fg }) => (
                      <div key={label} className={`${bg} rounded-2xl p-4 flex flex-col gap-0.5`}>
                        <span className="text-xl mb-1">{icon}</span>
                        <span className={`text-2xl font-bold ${fg}`}>{value}</span>
                        <span className="text-[10px] text-[#6B7C93] font-medium leading-tight">{label}</span>
                      </div>
                    ))}
                  </div>
                )
              }
            </div>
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
    </div>
  );
};

export default AdminAnalytics;

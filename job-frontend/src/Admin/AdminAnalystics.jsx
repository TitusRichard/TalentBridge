import { useState } from "react";
import { useNavigate } from "react-router-dom";

// ── Sidebar ────────────────────────────────────────────────────────
const SIDEBAR_ITEMS = [
  { icon: "📊", label: "Dashboard" },
  { icon: "💼", label: "Job Listings" },
  { icon: "👥", label: "Users" },
  { icon: "🏢", label: "Companies" },
  { icon: "📋", label: "Applications" },
  { icon: "📈", label: "Analytics", active: true },
  { icon: "⚙️", label: "Settings" },
];

// ── Mock Data ──────────────────────────────────────────────────────
const WEEKLY_DATA = [
  { day: "Mon", applications: 65,  jobs: 12, users: 28 },
  { day: "Tue", applications: 82,  jobs: 18, users: 34 },
  { day: "Wed", applications: 74,  jobs: 14, users: 29 },
  { day: "Thu", applications: 91,  jobs: 22, users: 41 },
  { day: "Fri", applications: 110, jobs: 28, users: 52 },
  { day: "Sat", applications: 48,  jobs: 8,  users: 19 },
  { day: "Sun", applications: 36,  jobs: 6,  users: 14 },
];

const MONTHLY_DATA = [
  { month: "Aug",  applications: 1200, jobs: 210, users: 380 },
  { month: "Sep",  applications: 1450, jobs: 240, users: 430 },
  { month: "Oct",  applications: 1380, jobs: 225, users: 410 },
  { month: "Nov",  applications: 1600, jobs: 270, users: 495 },
  { month: "Dec",  applications: 1100, jobs: 180, users: 310 },
  { month: "Jan",  applications: 1750, jobs: 295, users: 540 },
  { month: "Feb",  applications: 1920, jobs: 320, users: 610 },
];

const STATUS_BREAKDOWN = [
  { label: "Applied",     count: 14200, color: "#D8E2EE",  pct: 41 },
  { label: "Reviewing",   count: 8400,  color: "#F59E0B",  pct: 24 },
  { label: "Shortlisted", count: 5600,  color: "#8B5CF6",  pct: 16 },
  { label: "Hired",       count: 3850,  color: "#10B981",  pct: 11 },
  { label: "Rejected",    count: 2750,  color: "#EF4444",  pct: 8  },
];

const TOP_COMPANIES = [
  { name: "Stripe",      logo: "S", logoColor: "bg-[#635BFF]", jobs: 12, applications: 384, hireRate: "38%", change: "+12%" },
  { name: "Airbnb",      logo: "A", logoColor: "bg-[#FF5A5F]", jobs: 18, applications: 521, hireRate: "29%", change: "+8%"  },
  { name: "Remote.com",  logo: "R", logoColor: "bg-[#14B8A6]", jobs: 11, applications: 298, hireRate: "44%", change: "+21%" },
  { name: "Notion",      logo: "N", logoColor: "bg-[#000000]", jobs: 7,  applications: 192, hireRate: "22%", change: "+5%"  },
  { name: "PlanetScale", logo: "P", logoColor: "bg-[#0ea5e9]", jobs: 6,  applications: 174, hireRate: "31%", change: "+15%" },
];

const TOP_JOBS = [
  { title: "Senior Frontend Developer", company: "Stripe",  applications: 48, views: 1240, hireRate: "8%",  trend: "up"   },
  { title: "Data Scientist",            company: "Airbnb",  applications: 61, views: 1580, hireRate: "5%",  trend: "up"   },
  { title: "Product Manager",           company: "Notion",  applications: 34, views: 890,  hireRate: "12%", trend: "up"   },
  { title: "DevOps Engineer",           company: "Vercel",  applications: 19, views: 620,  hireRate: "16%", trend: "down" },
  { title: "UX Designer",               company: "Figma",   applications: 27, views: 740,  hireRate: "11%", trend: "down" },
];

const GEO_DATA = [
  { city: "San Francisco, CA", count: 4820, pct: 28 },
  { city: "New York, NY",      count: 3940, pct: 23 },
  { city: "Remote",            count: 3190, pct: 19 },
  { city: "Austin, TX",        count: 1720, pct: 10 },
  { city: "Seattle, WA",       count: 1380, pct: 8  },
  { city: "Other",             count: 2080, pct: 12 },
];

const RANGES = ["This Week", "This Month", "Last 6 Months", "This Year"];

// ── Helpers ────────────────────────────────────────────────────────
const maxVal = (data, key) => Math.max(...data.map((d) => d[key]));

const BarGroup = ({ data, keys, colors, maxV }) => (
  <div className="flex items-end gap-2 h-44 w-full">
    {data.map((d) => (
      <div key={d.day ?? d.month} className="flex-1 flex flex-col items-center gap-1.5">
        <div className="w-full flex items-end gap-0.5 h-36">
          {keys.map((k, ki) => (
            <div key={k} className="flex-1 flex flex-col justify-end">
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
        <span className="text-[10px] text-[#6B7C93] font-medium">{d.day ?? d.month}</span>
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
          <span className="text-lg font-bold text-[#1E3A5F]">{(total / 1000).toFixed(0)}k</span>
          <span className="text-[10px] text-[#6B7C93]">Total</span>
        </div>
      </div>
      <div className="w-full space-y-2">
        {data.map((d) => (
          <div key={d.label} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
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
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeNav, setActiveNav]     = useState("Analytics");
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen]     = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [range, setRange]             = useState("This Week");
  const [chartMetric, setChartMetric] = useState("applications");
  const [toast, setToast]             = useState(null);

  const adminUser = JSON.parse(sessionStorage.getItem("user") || "null");
  const adminName = adminUser?.name || "Admin";
  const adminInitials = adminName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/");
  };

  const chartData = range === "This Week" ? WEEKLY_DATA : MONTHLY_DATA;
  const maxV = maxVal(chartData, chartMetric);

  const showToast = (msg) => { setToast({ msg }); setTimeout(() => setToast(null), 3000); };

  const KPI = [
    { label: "Total Applications", value: "34,760", change: "+18.4%", positive: true,  icon: "📋", color: "bg-[#EBF4FF] text-[#2E86DE]"   },
    { label: "Active Users",       value: "84,320", change: "+6.2%",  positive: true,  icon: "👥", color: "bg-emerald-50 text-emerald-600" },
    { label: "Jobs Posted",        value: "12,480", change: "+9.1%",  positive: true,  icon: "💼", color: "bg-purple-50 text-purple-600"   },
    { label: "Hire Rate",          value: "11.1%",  change: "-1.3%",  positive: false, icon: "🎯", color: "bg-amber-50 text-amber-600"     },
    { label: "Avg. Time-to-Hire",  value: "14 days",change: "-2d",    positive: true,  icon: "⏱", color: "bg-[#EBF4FF] text-[#2E86DE]"   },
    { label: "New Companies",      value: "4,812",  change: "+38",    positive: true,  icon: "🏢", color: "bg-rose-50 text-rose-500"       },
  ];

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
          {SIDEBAR_ITEMS.map(({ icon, label }) => (
            <button key={label} onClick={() => setActiveNav(label)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150
                ${activeNav === label ? "bg-[#2E86DE] text-white shadow-lg shadow-[#2E86DE]/30" : "text-white/50 hover:bg-white/10 hover:text-white"}`}>
              <span className="text-base shrink-0">{icon}</span>
              {sidebarOpen && <span className="text-sm font-medium whitespace-nowrap">{label}</span>}
            </button>
          ))}
        </nav>
        <div className={`p-3 border-t border-white/10 ${sidebarOpen ? "flex items-center gap-3" : "flex justify-center"}`}>
          <div className="w-8 h-8 bg-[#2E86DE] rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">AD</div>
          {sidebarOpen && (
            <div className="min-w-0">
              <div className="text-white text-xs font-semibold truncate">Admin User</div>
              <div className="text-white/40 text-[10px] truncate">admin@talentbridge.io</div>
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
            <div className="fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-semibold bg-emerald-500 text-white transition-all duration-300">
              ✓ {toast.msg}
            </div>
          )}

          {/* Page header */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-[#1E3A5F]">Analytics Overview</h1>
              <p className="text-[#6B7C93] text-sm mt-0.5">Platform performance and growth insights — Feb 23, 2026</p>
            </div>
            <div className="flex items-center gap-3">
              {/* Date range tabs */}
              <div className="flex bg-white border border-[#D8E2EE] rounded-xl p-1 gap-1">
                {RANGES.map((r) => (
                  <button key={r} onClick={() => setRange(r)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all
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
            {KPI.map(({ label, value, change, positive, icon, color }) => (
              <div key={label} className="bg-white rounded-2xl border border-[#D8E2EE] p-4 hover:shadow-md hover:shadow-[#2E86DE]/5 transition-all">
                <div className={`w-9 h-9 ${color} rounded-xl flex items-center justify-center text-base mb-3`}>{icon}</div>
                <div className="text-lg font-bold text-[#1E3A5F] leading-tight">{value}</div>
                <div className="text-[10px] text-[#6B7C93] mt-0.5">{label}</div>
                <div className={`text-[10px] font-bold mt-1.5 ${positive ? "text-emerald-600" : "text-red-500"}`}>
                  {positive ? "▲" : "▼"} {change} vs last period
                </div>
              </div>
            ))}
          </div>

          {/* ── Main Chart + Donut ── */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-5">

            {/* Bar Chart */}
            <div className="xl:col-span-2 bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-sm font-bold text-[#1E3A5F]">Activity Breakdown</h2>
                  <p className="text-xs text-[#6B7C93] mt-0.5">
                    {range === "This Week" ? "Daily totals this week" : "Monthly totals last 7 months"}
                  </p>
                </div>
                <div className="flex gap-1 bg-[#F4F6F9] border border-[#D8E2EE] rounded-xl p-1">
                  {[
                    { key: "applications", label: "Apps",  color: "#2E86DE" },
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
                  style={{ backgroundColor: chartMetric === "applications" ? "#2E86DE" : chartMetric === "jobs" ? "#8B5CF6" : "#10B981" }} />
                  {chartMetric.charAt(0).toUpperCase() + chartMetric.slice(1)}
                </span>
              </div>

              <BarGroup
                data={chartData}
                keys={[chartMetric]}
                colors={chartMetric === "applications" ? ["#2E86DE"] : chartMetric === "jobs" ? ["#8B5CF6"] : ["#10B981"]}
                maxV={maxV}
              />
            </div>

            {/* Donut Chart */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <h2 className="text-sm font-bold text-[#1E3A5F] mb-1">Application Status</h2>
              <p className="text-xs text-[#6B7C93] mb-5">All-time breakdown by stage</p>
              <DonutChart data={STATUS_BREAKDOWN} />
            </div>
          </div>

          {/* ── Growth Trend (sparklines) ── */}
          <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5 mb-5">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-sm font-bold text-[#1E3A5F]">Growth Trends</h2>
                <p className="text-xs text-[#6B7C93] mt-0.5">Month-over-month performance</p>
              </div>
              <div className="flex items-center gap-4 text-xs text-[#6B7C93]">
                <span className="flex items-center gap-1.5"><span className="w-3 h-1.5 rounded-sm bg-[#2E86DE] inline-block" />Applications</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-1.5 rounded-sm bg-[#8B5CF6] inline-block" />Jobs</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-1.5 rounded-sm bg-[#10B981] inline-block" />Users</span>
              </div>
            </div>
            <BarGroup
              data={MONTHLY_DATA}
              keys={["applications", "jobs", "users"]}
              colors={["#2E86DE", "#8B5CF6", "#10B981"]}
              maxV={maxVal(MONTHLY_DATA, "applications")}
            />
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
                      <th className="px-5 py-2.5 text-right text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">vs Last Month</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F6F9]">
                    {TOP_COMPANIES.map((c, i) => (
                      <tr key={c.name} className="hover:bg-[#F4F6F9]/60 transition-colors">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-bold text-[#aab8cb] w-4">{i + 1}</span>
                            <div className={`w-8 h-8 ${c.logoColor} rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0`}>{c.logo}</div>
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
                        <td className="px-5 py-3 text-right">
                          <span className="text-xs font-bold text-emerald-600">▲ {c.change}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Geographic Distribution */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <h2 className="text-sm font-bold text-[#1E3A5F] mb-1">Geographic Distribution</h2>
              <p className="text-xs text-[#6B7C93] mb-5">Top applicant locations</p>
              <div className="space-y-3">
                {GEO_DATA.map(({ city, count, pct }) => (
                  <div key={city}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-[#1E3A5F]">{city}</span>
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

              {/* Quick stat */}
              <div className="mt-5 pt-4 border-t border-[#F4F6F9] grid grid-cols-2 gap-3">
                <div className="bg-[#F4F6F9] rounded-xl p-3 text-center">
                  <div className="text-lg font-bold text-[#1E3A5F]">38</div>
                  <div className="text-[10px] text-[#6B7C93]">States covered</div>
                </div>
                <div className="bg-[#EBF4FF] rounded-xl p-3 text-center">
                  <div className="text-lg font-bold text-[#2E86DE]">19%</div>
                  <div className="text-[10px] text-[#6B7C93]">Fully remote</div>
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
                    <th className="px-5 py-2.5 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Views</th>
                    <th className="px-5 py-2.5 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Applications</th>
                    <th className="px-5 py-2.5 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Hire Rate</th>
                    <th className="px-5 py-2.5 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Trend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F6F9]">
                  {TOP_JOBS.map((j, i) => (
                    <tr key={j.title} className="hover:bg-[#F4F6F9]/60 transition-colors">
                      <td className="px-5 py-3.5 text-xs font-bold text-[#aab8cb] w-8">{i + 1}</td>
                      <td className="px-5 py-3.5 font-semibold text-[#1E3A5F]">{j.title}</td>
                      <td className="px-5 py-3.5 hidden md:table-cell text-sm text-[#6B7C93]">{j.company}</td>
                      <td className="px-5 py-3.5 text-center text-sm text-[#6B7C93]">{j.views.toLocaleString()}</td>
                      <td className="px-5 py-3.5 text-center">
                        <span className="text-sm font-bold text-[#1E3A5F]">{j.applications}</span>
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span className="text-xs font-bold bg-[#EBF4FF] text-[#2E86DE] px-2.5 py-0.5 rounded-full">{j.hireRate}</span>
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span className={`text-xs font-bold ${j.trend === "up" ? "text-emerald-600" : "text-red-500"}`}>
                          {j.trend === "up" ? "▲ Up" : "▼ Down"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── Funnel + Quick Stats row ── */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

            {/* Conversion Funnel */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <h2 className="text-sm font-bold text-[#1E3A5F] mb-1">Conversion Funnel</h2>
              <p className="text-xs text-[#6B7C93] mb-5">From view to hire</p>
              <div className="space-y-2">
                {[
                  { label: "Job Views",      value: 84320, pct: 100, color: "bg-[#1E3A5F]"   },
                  { label: "Applied",        value: 34760, pct: 41,  color: "bg-[#2E86DE]"   },
                  { label: "Reviewing",      value: 8400,  pct: 24,  color: "bg-amber-400"   },
                  { label: "Shortlisted",    value: 5600,  pct: 16,  color: "bg-purple-500"  },
                  { label: "Hired",          value: 3850,  pct: 11,  color: "bg-emerald-500" },
                ].map(({ label, value, pct, color }) => (
                  <div key={label}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-[#1E3A5F]">{label}</span>
                      <span className="text-xs font-bold text-[#6B7C93]">{value.toLocaleString()}</span>
                    </div>
                    <div className="h-5 bg-[#F4F6F9] rounded-lg overflow-hidden">
                      <div className={`h-full ${color} rounded-lg flex items-center justify-end pr-2 transition-all duration-700`} style={{ width: `${pct}%` }}>
                        <span className="text-[9px] font-bold text-white">{pct}%</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Platform Health */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <h2 className="text-sm font-bold text-[#1E3A5F] mb-1">Platform Health</h2>
              <p className="text-xs text-[#6B7C93] mb-5">System & engagement metrics</p>
              <div className="space-y-4">
                {[
                  { label: "Uptime",            value: "99.97%",  color: "text-emerald-600", bar: 100, barColor: "bg-emerald-400" },
                  { label: "Avg. Session",       value: "6m 42s",  color: "text-[#2E86DE]",  bar: 67,  barColor: "bg-[#2E86DE]"  },
                  { label: "Bounce Rate",        value: "24.1%",   color: "text-amber-500",  bar: 24,  barColor: "bg-amber-400"  },
                  { label: "Email Open Rate",    value: "41.8%",   color: "text-purple-600", bar: 42,  barColor: "bg-purple-500" },
                  { label: "Mobile Traffic",     value: "58.3%",   color: "text-[#1E3A5F]",  bar: 58,  barColor: "bg-[#1E3A5F]" },
                ].map(({ label, value, color, bar, barColor }) => (
                  <div key={label} className="flex items-center gap-3">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-[#6B7C93]">{label}</span>
                        <span className={`text-xs font-bold ${color}`}>{value}</span>
                      </div>
                      <div className="h-1.5 bg-[#F4F6F9] rounded-full overflow-hidden">
                        <div className={`h-full ${barColor} rounded-full`} style={{ width: `${bar}%`, opacity: 0.8 }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Milestones */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <h2 className="text-sm font-bold text-[#1E3A5F] mb-1">Recent Milestones</h2>
              <p className="text-xs text-[#6B7C93] mb-5">Key achievements this period</p>
              <div className="space-y-3">
                {[
                  { icon: "🏆", label: "50k+ Applications",     sub: "All-time milestone reached",   color: "bg-amber-50",    time: "Today"    },
                  { icon: "🚀", label: "5,000 Companies",        sub: "New company registrations",    color: "bg-[#EBF4FF]",   time: "Feb 20"   },
                  { icon: "✅", label: "10k Hires Facilitated",  sub: "Platform hire milestone",      color: "bg-emerald-50",  time: "Feb 18"   },
                  { icon: "📈", label: "Best Week on Record",    sub: "110 daily applications Fri",   color: "bg-purple-50",   time: "Feb 14"   },
                  { icon: "🌍", label: "38 States Represented",  sub: "Nationwide coverage reached",  color: "bg-[#EBF4FF]",   time: "Feb 10"   },
                ].map(({ icon, label, sub, color, time }) => (
                  <div key={label} className="flex items-start gap-3">
                    <div className={`w-8 h-8 ${color} rounded-lg flex items-center justify-center text-sm shrink-0`}>{icon}</div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-[#1E3A5F]">{label}</div>
                      <div className="text-[10px] text-[#6B7C93] mt-0.5">{sub}</div>
                    </div>
                    <span className="text-[10px] text-[#aab8cb] shrink-0">{time}</span>
                  </div>
                ))}
              </div>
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

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
  setCompaniesSearch, setCompaniesFilterIndustry, setCompaniesFilterStatus,
  setCompaniesFilterSize, resetCompaniesFilters,
} from "../store/slices/adminSlice";
import {
  getAdminCompaniesAPI,
  createAdminCompanyAPI,
  updateAdminCompanyAPI,
  updateAdminCompanyStatusAPI,
  deleteAdminCompanyAPI,
} from "../services/allAPIs";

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

// ── Mock Companies ─────────────────────────────────────────────────
const LOGO_COLORS = ["bg-[#635BFF]","bg-[#FF5A5F]","bg-[#14B8A6]","bg-[#F24E1E]","bg-[#5E6AD2]","bg-[#0ea5e9]","bg-[#8B5CF6]","bg-[#F59E0B]"];

const mapCompany = (c, i = 0) => ({
  id: c._id || `job-${c.name}`,
  name: c.name,
  logo: (c.name || "C")[0].toUpperCase(),
  logoColor: LOGO_COLORS[i % LOGO_COLORS.length],
  industry: c.industry || "Technology",
  location: c.location || "—",
  size: c.size || "—",
  website: c.website || "—",
  email: c.recruiter?.email || "—",
  // prefer real job count aggregated from Job collection
  jobs: c.jobCountFromJobs ?? c.jobs?.length ?? 0,
  status: c.status || "Pending",
  featured: c.featured || false,
  fromJobs: c.fromJobs || false,        // true = derived from Job.company string
  joined: c.createdAt
    ? new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "—",
});

const INDUSTRIES = ["All", "FinTech", "SaaS", "Design Tools", "Travel", "Cloud / DevOps", "Database", "Productivity", "Marketing", "Mobile", "HR Tech"];
const STATUSES   = ["All", "Verified", "Pending", "Suspended"];
const SIZES      = ["All", "10–50", "50–200", "200–500", "500–1,000", "1,000–5,000", "5,000+"];

const EMPTY_FORM = {
  name: "", industry: "SaaS", location: "", website: "", email: "",
  size: "50–200", status: "Pending", featured: false,
};

// ── Badges ─────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const s = {
    Verified:  "bg-emerald-50 text-emerald-600 border border-emerald-200",
    Pending:   "bg-amber-50 text-amber-600 border border-amber-200",
    Suspended: "bg-red-50 text-red-500 border border-red-200",
  };
  return (
    <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${s[status] ?? ""}`}>
      {status}
    </span>
  );
};

// ── Form Input ─────────────────────────────────────────────────────
const FormInput = ({ label, value, onChange, placeholder, type = "text", required }) => (
  <div>
    <label className="block text-xs font-semibold text-[#1E3A5F] mb-1.5">
      {label}{required && " *"}
    </label>
    <input
      type={type} value={value} onChange={onChange} placeholder={placeholder}
      className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] placeholder-[#aab8cb] outline-none focus:border-[#2E86DE] focus:ring-2 focus:ring-[#2E86DE]/20 transition-all"
    />
  </div>
);

// ═════════════════════════════════════════════════════════════════
const AdminCompanies = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen]       = useState(true);
  const [activeNav, setActiveNav]           = useState("Companies");
  const [companies, setCompanies]           = useState([]);
  const [loading, setLoading]               = useState(true);
  const dispatch = useDispatch();
  const search          = useSelector((s) => s.admin.companiesSearch);
  const filterIndustry  = useSelector((s) => s.admin.companiesFilterIndustry);
  const filterStatus    = useSelector((s) => s.admin.companiesFilterStatus);
  const filterSize      = useSelector((s) => s.admin.companiesFilterSize);
  const setSearch          = (v) => dispatch(setCompaniesSearch(v));
  const setFilterIndustry  = (v) => dispatch(setCompaniesFilterIndustry(v));
  const setFilterStatus    = (v) => dispatch(setCompaniesFilterStatus(v));
  const setFilterSize      = (v) => dispatch(setCompaniesFilterSize(v));
  const [sortBy, setSortBy]                 = useState("Newest");
  const [selected, setSelected]             = useState([]);
  const [modalOpen, setModalOpen]           = useState(false);
  const [editCompany, setEditCompany]       = useState(null);
  const [form, setForm]                     = useState(EMPTY_FORM);
  const [deleteConfirm, setDeleteConfirm]   = useState(null);
  const [detailCompany, setDetailCompany]   = useState(null);
  const [notifOpen, setNotifOpen]           = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const adminUser = JSON.parse(sessionStorage.getItem("user") || "null");
  const adminName = adminUser?.name || "Admin";
  const adminInitials = adminName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/");
  };
  const [toast, setToast]                   = useState(null);

  // ── Load companies from backend ──────────────────────────────────
  useEffect(() => {
    setLoading(true);
    getAdminCompaniesAPI()
      .then((res) => {
        const list = res?.data?.companies || res?.data || [];
        setCompanies(Array.isArray(list) ? list.map(mapCompany) : []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // ── Filter & sort ────────────────────────────────────────────────
  const filtered = companies
    .filter((c) => {
      const s = search.toLowerCase();
      return (
        (c.name.toLowerCase().includes(s) ||
          c.industry.toLowerCase().includes(s) ||
          c.location.toLowerCase().includes(s)) &&
        (filterIndustry === "All" || c.industry === filterIndustry) &&
        (filterStatus === "All"   || c.status   === filterStatus)  &&
        (filterSize   === "All"   || c.size     === filterSize)
      );
    })
    .sort((a, b) => {
      if (sortBy === "Newest")    return b.id - a.id;
      if (sortBy === "A – Z")     return a.name.localeCompare(b.name);
      if (sortBy === "Most Jobs") return b.jobs - a.jobs;
      return 0;
    });

  // ── Toast ────────────────────────────────────────────────────────
  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // ── Select ───────────────────────────────────────────────────────
  const allSelected = filtered.length > 0 && filtered.every((c) => selected.includes(c.id));
  const toggleAll   = () => setSelected(allSelected ? [] : filtered.map((c) => c.id));
  const toggleOne   = (id) =>
    setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  // ── Modal ────────────────────────────────────────────────────────
  const openAdd  = () => { setEditCompany(null); setForm(EMPTY_FORM); setModalOpen(true); };
  const openEdit = (c) => {
    if (c.fromJobs) {
      showToast("Cannot edit a job-derived company. Register it first as a proper company.", "error");
      return;
    }
    setEditCompany(c);
    setForm({ name: c.name, industry: c.industry, location: c.location, website: c.website, email: c.email, size: c.size, status: c.status, featured: c.featured });
    setModalOpen(true);
  };

  const handleSave = () => {
    if (!form.name || !form.email) return;
    const payload = {
      name: form.name,
      industry: form.industry,
      location: form.location,
      website: form.website,
      size: form.size,
      status: form.status,
      featured: form.featured,
    };
    if (editCompany) {
      updateAdminCompanyAPI(editCompany.id, payload)
        .then((res) => {
          const updated = res?.data?.company;
          setCompanies((p) => p.map((c) =>
            c.id === editCompany.id
              ? { ...c, ...form, ...(updated ? mapCompany(updated, p.findIndex((x) => x.id === editCompany.id)) : {}) }
              : c
          ));
          showToast("Company updated successfully.");
          setModalOpen(false);
        })
        .catch(() => {
          setCompanies((p) => p.map((c) => c.id === editCompany.id ? { ...c, ...form } : c));
          showToast("Company updated successfully.");
          setModalOpen(false);
        });
    } else {
      createAdminCompanyAPI(payload)
        .then((res) => {
          const created = res?.data?.company;
          const nc = created
            ? mapCompany(created, companies.length)
            : { id: Date.now(), ...form, logo: form.name[0]?.toUpperCase() ?? "C", logoColor: "bg-[#2E86DE]", jobs: 0, joined: "Just now" };
          setCompanies((p) => [nc, ...p]);
          showToast("Company added successfully.");
          setModalOpen(false);
        })
        .catch((err) => {
          showToast(err?.response?.data?.message || "Failed to add company.", "error");
        });
    }
  };

  // ── Delete ───────────────────────────────────────────────────────
  const handleDelete = async (id) => {
    try {
      await deleteAdminCompanyAPI(id);
      setCompanies((p) => p.filter((c) => c.id !== id));
      setDeleteConfirm(null);
      if (detailCompany?.id === id) setDetailCompany(null);
      showToast("Company removed.", "error");
    } catch {
      showToast("Failed to delete company.", "error");
      setDeleteConfirm(null);
    }
  };
  const handleBulkDelete = async () => {
    try {
      await Promise.all(selected.map((id) => deleteAdminCompanyAPI(id)));
      setCompanies((p) => p.filter((c) => !selected.includes(c.id)));
      showToast(`${selected.length} companies removed.`, "error");
      setSelected([]);
    } catch {
      showToast("Bulk delete failed.", "error");
    }
  };

  // ── Verify / Suspend toggle ───────────────────────────────────────
  const toggleVerify = async (id) => {
    const company = companies.find((c) => c.id === id);
    if (!company) return;
    const newStatus = company.status === "Verified" ? "Pending" : "Verified";
    try {
      await updateAdminCompanyStatusAPI(id, newStatus);
      setCompanies((p) =>
        p.map((c) => c.id === id ? { ...c, status: newStatus } : c)
      );
      showToast(`Company ${newStatus === "Verified" ? "verified" : "unverified"}.`);
    } catch {
      showToast("Failed to update status.", "error");
    }
  };

  // ── Stats ─────────────────────────────────────────────────────────
  const totalVerified  = companies.filter((c) => c.status === "Verified").length;
  const totalPending   = companies.filter((c) => c.status === "Pending").length;
  const totalSuspended = companies.filter((c) => c.status === "Suspended").length;
  const totalJobs      = companies.reduce((acc, c) => acc + c.jobs, 0);

  return (
    <div className="min-h-screen bg-[#F4F6F9] font-sans text-[#1E3A5F] flex">

      {/* ══ SIDEBAR ══════════════════════════════════════════════════ */}
      <aside
        className={`${sidebarOpen ? "w-56" : "w-16"} bg-gradient-to-b from-[#1E3A5F] to-[#0f2240] flex-shrink-0 flex flex-col transition-all duration-300 z-20 min-h-screen`}
      >
        {/* Logo */}
        <div className="h-16 flex items-center px-4 border-b border-white/10 gap-3 overflow-hidden">
          <div className="w-8 h-8 bg-[#2E86DE] rounded-lg flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
              <path d="M20 6h-2.18c.07-.44.18-.88.18-1.35C18 2.99 16.54 1.5 14.72 1.5c-1.22 0-2.3.72-2.97 1.8L12 4.35l-.75-1.05C10.58 2.22 9.5 1.5 8.28 1.5 6.46 1.5 5 2.99 5 4.65c0 .47.11.91.18 1.35H3c-1.1 0-2 .9-2 2v13c0 1.1.9 2 2 2h17c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z" />
            </svg>
          </div>
          {sidebarOpen && (
            <span className="text-white font-bold text-sm tracking-wide whitespace-nowrap">
              TalentBridge
            </span>
          )}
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
                  : "text-white/50 hover:bg-white/10 hover:text-white"
                }`}
            >
              <span className="text-base flex-shrink-0">{icon}</span>
              {sidebarOpen && (
                <span className="text-sm font-medium whitespace-nowrap">{label}</span>
              )}
            </button>
          ))}
        </nav>

        {/* Admin profile */}
        <div className={`p-3 border-t border-white/10 ${sidebarOpen ? "flex items-center gap-3" : "flex justify-center"}`}>
          <div className="w-8 h-8 bg-[#2E86DE] rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
            {adminInitials}
          </div>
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
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-[#6B7C93]">Admin</span>
              <svg className="w-3.5 h-3.5 text-[#D8E2EE]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="9 18 15 12 9 6" />
              </svg>
              <span className="font-semibold text-[#1E3A5F]">Companies</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Top search */}
            <div className="hidden md:flex items-center gap-2 bg-[#F4F6F9] border border-[#D8E2EE] rounded-xl px-3 py-2 w-52">
              <svg className="w-4 h-4 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text" placeholder="Search…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-transparent outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] w-full"
              />
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative w-9 h-9 flex items-center justify-center rounded-xl border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] transition-all"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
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
                    { icon: "🏢", text: "Notion updated company profile", time: "1h ago", color: "bg-amber-50" },
                    { icon: "✅", text: "Stripe re-verified successfully", time: "3h ago", color: "bg-emerald-50" },
                    { icon: "⚠️", text: "Loom account flagged for review", time: "5h ago", color: "bg-red-50" },
                  ].map((n, i) => (
                    <div key={i} className="px-4 py-3 flex items-start gap-3 hover:bg-[#F4F6F9] transition-colors cursor-pointer border-b border-[#F4F6F9] last:border-0">
                      <div className={`w-8 h-8 ${n.color} rounded-lg flex items-center justify-center flex-shrink-0 text-sm`}>
                        {n.icon}
                      </div>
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
            <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-semibold transition-all duration-300 ${toast.type === "error" ? "bg-red-500 text-white" : "bg-emerald-500 text-white"}`}>
              <span>{toast.type === "error" ? "🗑" : "✓"}</span>
              {toast.msg}
            </div>
          )}

          {/* Page header */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-[#1E3A5F]">Company Management</h1>
              <p className="text-[#6B7C93] text-sm mt-0.5">
                Manage all registered companies on the platform
              </p>
            </div>
          </div>

          {/* Loading */}
          {loading && (
            <div className="flex items-center justify-center py-16">
              <div className="w-8 h-8 border-4 border-[#2E86DE] border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {/* ── Stats ── */}
          {!loading && <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[
              { label: "Total Companies", value: companies.length, icon: "🏢", color: "bg-[#EBF4FF] text-[#2E86DE]"   },
              { label: "Verified",        value: totalVerified,    icon: "✅", color: "bg-emerald-50 text-emerald-600" },
              { label: "Pending Review",  value: totalPending,     icon: "⏳", color: "bg-amber-50 text-amber-600"     },
              { label: "Total Jobs",      value: totalJobs,        icon: "💼", color: "bg-purple-50 text-purple-600"   },
            ].map(({ label, value, icon, color }) => (
              <div
                key={label}
                className="bg-white rounded-2xl border border-[#D8E2EE] p-4 flex items-center gap-4 hover:shadow-md hover:shadow-[#2E86DE]/5 transition-all"
              >
                <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center text-lg flex-shrink-0`}>
                  {icon}
                </div>
                <div>
                  <div className="text-xl font-bold text-[#1E3A5F]">{value}</div>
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
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text" placeholder="Search name, industry or location…"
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

            {/* Dropdowns */}
            {[
              { value: filterIndustry, setter: setFilterIndustry, opts: INDUSTRIES },
              { value: filterStatus,   setter: setFilterStatus,   opts: STATUSES },
              { value: filterSize,     setter: setFilterSize,     opts: SIZES },
            ].map(({ value, setter, opts }, i) => (
              <select
                key={i} value={value} onChange={(e) => setter(e.target.value)}
                className="text-sm text-[#6B7C93] border border-[#D8E2EE] rounded-xl px-3 py-2 outline-none bg-white hover:border-[#2E86DE] transition-colors cursor-pointer"
              >
                {opts.map((o) => <option key={o}>{o}</option>)}
              </select>
            ))}

            <select
              value={sortBy} onChange={(e) => setSortBy(e.target.value)}
              className="text-sm text-[#6B7C93] border border-[#D8E2EE] rounded-xl px-3 py-2 outline-none bg-white hover:border-[#2E86DE] transition-colors cursor-pointer"
            >
              {["Newest", "A – Z", "Most Jobs"].map((s) => <option key={s}>{s}</option>)}
            </select>

            {(search || filterIndustry !== "All" || filterStatus !== "All" || filterSize !== "All") && (
              <button
                onClick={() => dispatch(resetCompaniesFilters())}
                className="text-xs text-red-400 hover:text-red-600 font-medium border border-red-200 hover:border-red-400 px-3 py-2 rounded-xl transition-all"
              >
                ✕ Clear
              </button>
            )}
          </div>

          {/* ── Bulk Action Bar ── */}
          {selected.length > 0 && (
            <div className="bg-[#1E3A5F] text-white rounded-2xl px-5 py-3 mb-4 flex items-center justify-between shadow-lg shadow-[#1E3A5F]/20">
              <span className="text-sm font-semibold">{selected.length} compan{selected.length > 1 ? "ies" : "y"} selected</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelected([])}
                  className="text-xs text-white/60 hover:text-white px-3 py-1.5 rounded-lg hover:bg-white/10 transition-all"
                >
                  Deselect
                </button>
                <button
                  onClick={handleBulkDelete}
                  className="text-xs text-white bg-red-500 hover:bg-red-600 px-3 py-1.5 rounded-lg font-semibold transition-all"
                >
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
                      <input
                        type="checkbox" checked={allSelected} onChange={toggleAll}
                        className="rounded border-[#D8E2EE] accent-[#2E86DE] cursor-pointer"
                      />
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-[#6B7C93] uppercase tracking-wider">Company</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-[#6B7C93] uppercase tracking-wider">Industry</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-[#6B7C93] uppercase tracking-wider hidden md:table-cell">Location</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-[#6B7C93] uppercase tracking-wider hidden lg:table-cell">Size</th>
                    <th className="px-4 py-3 text-center text-xs font-bold text-[#6B7C93] uppercase tracking-wider">Jobs</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-[#6B7C93] uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-[#6B7C93] uppercase tracking-wider hidden xl:table-cell">Joined</th>
                    <th className="px-4 py-3 text-right text-xs font-bold text-[#6B7C93] uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F6F9]">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-6 py-16 text-center">
                        <div className="flex flex-col items-center gap-3">
                          <div className="w-14 h-14 bg-[#F4F6F9] rounded-2xl flex items-center justify-center text-2xl">🏢</div>
                          <p className="text-[#6B7C93] text-sm font-medium">No companies found</p>
                          <p className="text-[#aab8cb] text-xs">Try adjusting your search or filters</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filtered.map((c) => (
                      <tr
                        key={c.id}
                        className={`hover:bg-[#F4F6F9]/60 transition-colors group ${selected.includes(c.id) ? "bg-[#EBF4FF]" : ""}`}
                      >
                        {/* Checkbox */}
                        <td className="px-4 py-3.5">
                          <input
                            type="checkbox" checked={selected.includes(c.id)} onChange={() => toggleOne(c.id)}
                            className="rounded border-[#D8E2EE] accent-[#2E86DE] cursor-pointer"
                          />
                        </td>

                        {/* Company */}
                        <td className="px-4 py-3.5">
                          <button
                            className="flex items-center gap-3 text-left hover:opacity-80 transition-opacity"
                            onClick={() => setDetailCompany(c)}
                          >
                            <div className={`w-9 h-9 ${c.logoColor} rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0`}>
                              {c.logo}
                            </div>
                            <div>
                              <div className="font-semibold text-[#1E3A5F] flex items-center gap-1.5 flex-wrap">
                                {c.name}
                                {c.featured && (
                                  <span className="text-[9px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full">★ FEATURED</span>
                                )}
                                {c.fromJobs && (
                                  <span className="text-[9px] font-bold bg-purple-50 text-purple-600 border border-purple-200 px-1.5 py-0.5 rounded-full">📋 From Jobs</span>
                                )}
                              </div>
                              <div className="text-xs text-[#6B7C93]">{c.website}</div>
                            </div>
                          </button>
                        </td>

                        {/* Industry */}
                        <td className="px-4 py-3.5">
                          <span className="text-xs font-medium bg-[#EBF4FF] text-[#2E86DE] px-2.5 py-1 rounded-full">
                            {c.industry}
                          </span>
                        </td>

                        {/* Location */}
                        <td className="px-4 py-3.5 hidden md:table-cell">
                          <span className="text-xs text-[#6B7C93] flex items-center gap-1">
                            <svg className="w-3.5 h-3.5 text-[#aab8cb]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                            </svg>
                            {c.location}
                          </span>
                        </td>

                        {/* Size */}
                        <td className="px-4 py-3.5 hidden lg:table-cell text-xs text-[#6B7C93]">{c.size}</td>

                        {/* Jobs */}
                        <td className="px-4 py-3.5 text-center">
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${c.jobs > 0 ? "bg-purple-50 text-purple-600" : "bg-[#F4F6F9] text-[#6B7C93]"}`}>
                            {c.jobs}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="px-4 py-3.5">
                          <StatusBadge status={c.status} />
                        </td>

                        {/* Joined */}
                        <td className="px-4 py-3.5 hidden xl:table-cell text-xs text-[#6B7C93]">{c.joined}</td>

                        {/* Actions */}
                        <td className="px-4 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {/* View */}
                            <button
                              onClick={() => setDetailCompany(c)}
                              title="View Details"
                              className="w-8 h-8 flex items-center justify-center rounded-lg text-[#6B7C93] hover:bg-[#EBF4FF] hover:text-[#2E86DE] transition-all"
                            >
                              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                              </svg>
                            </button>

                            {/* Verify / Unverify — hidden for job-derived entries */}
                            {!c.fromJobs && (
                              <button
                                onClick={() => toggleVerify(c.id)}
                                title={c.status === "Verified" ? "Unverify" : "Verify"}
                                className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${
                                  c.status === "Verified"
                                    ? "text-emerald-500 hover:bg-emerald-50"
                                    : "text-[#6B7C93] hover:bg-emerald-50 hover:text-emerald-600"
                                }`}
                              >
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
                                </svg>
                              </button>
                            )}

                            {/* Edit — hidden for job-derived entries */}
                            {!c.fromJobs && (
                              <button
                                onClick={() => openEdit(c)}
                                title="Edit"
                                className="w-8 h-8 flex items-center justify-center rounded-lg text-[#6B7C93] hover:bg-[#EBF4FF] hover:text-[#2E86DE] transition-all"
                              >
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                                </svg>
                              </button>
                            )}

                            {/* Delete — hidden for job-derived entries */}
                            {!c.fromJobs && (
                              <button
                                onClick={() => setDeleteConfirm(c.id)}
                                title="Delete"
                                className="w-8 h-8 flex items-center justify-center rounded-lg text-[#6B7C93] hover:bg-red-50 hover:text-red-500 transition-all"
                              >
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                                </svg>
                              </button>
                            )}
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
                  <span className="font-semibold text-[#1E3A5F]">{companies.length}</span> companies
                </span>
                <div className="flex items-center gap-1">
                  {[1].map((p) => (
                    <button
                      key={p}
                      className="w-7 h-7 rounded-lg text-xs font-semibold bg-[#2E86DE] text-white"
                    >
                      {p}
                    </button>
                  ))}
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
      {detailCompany && (
        <div className="fixed inset-0 z-40 flex justify-end" onClick={() => setDetailCompany(null)}>
          <div
            className="w-full max-w-sm bg-white h-full shadow-2xl shadow-black/20 flex flex-col overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#D8E2EE]">
              <span className="font-bold text-[#1E3A5F] text-sm">Company Details</span>
              <button
                onClick={() => setDetailCompany(null)}
                className="w-8 h-8 flex items-center justify-center rounded-xl text-[#6B7C93] hover:bg-[#F4F6F9] hover:text-[#1E3A5F] transition-all"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Body */}
            <div className="p-5 flex-1">
              {/* Logo + name */}
              <div className="flex flex-col items-center gap-3 mb-6 pt-2">
                <div className={`w-16 h-16 ${detailCompany.logoColor} rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-lg`}>
                  {detailCompany.logo}
                </div>
                <div className="text-center">
                  <h2 className="text-lg font-bold text-[#1E3A5F]">{detailCompany.name}</h2>
                  <p className="text-xs text-[#6B7C93]">{detailCompany.website}</p>
                  <div className="flex items-center justify-center gap-2 mt-2">
                    <StatusBadge status={detailCompany.status} />
                    {detailCompany.featured && (
                      <span className="text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">★ FEATURED</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Details grid */}
              <div className="space-y-3">
                {[
                  { label: "Industry",  value: detailCompany.industry, icon: "🏭" },
                  { label: "Location",  value: detailCompany.location, icon: "📍" },
                  { label: "Size",      value: detailCompany.size + " employees", icon: "👥" },
                  { label: "Email",     value: detailCompany.email, icon: "✉️" },
                  { label: "Jobs Posted", value: detailCompany.jobs, icon: "💼" },
                  { label: "Joined",    value: detailCompany.joined, icon: "📅" },
                ].map(({ label, value, icon }) => (
                  <div key={label} className="flex items-center gap-3 p-3 bg-[#F4F6F9] rounded-xl">
                    <span className="text-base w-6 text-center flex-shrink-0">{icon}</span>
                    <div>
                      <div className="text-[10px] text-[#6B7C93] uppercase tracking-wider font-semibold">{label}</div>
                      <div className="text-sm text-[#1E3A5F] font-medium mt-0.5">{value}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="px-5 pb-6 flex flex-col gap-2">
              {detailCompany.fromJobs ? (
                <div className="w-full flex items-center justify-center gap-2 bg-purple-50 border border-purple-200 text-purple-600 text-sm font-semibold py-2.5 rounded-xl">
                  📋 Derived from job postings — no company profile
                </div>
              ) : (
                <>
                  <button
                    onClick={() => { openEdit(detailCompany); setDetailCompany(null); }}
                    className="w-full flex items-center justify-center gap-2 bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold py-2.5 rounded-xl transition-all"
                  >
                    Edit Company
                  </button>
                  <button
                    onClick={() => { setDeleteConfirm(detailCompany.id); setDetailCompany(null); }}
                    className="w-full flex items-center justify-center gap-2 border border-red-200 text-red-500 hover:bg-red-50 text-sm font-semibold py-2.5 rounded-xl transition-all"
                  >
                    Delete Company
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ══ ADD / EDIT MODAL ════════════════════════════════════════ */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden">
            {/* Header */}
            <div className="px-6 py-5 border-b border-[#D8E2EE] flex items-center justify-between">
              <div>
                <h2 className="font-bold text-[#1E3A5F]">{editCompany ? "Edit Company" : "Add New Company"}</h2>
                <p className="text-xs text-[#6B7C93] mt-0.5">{editCompany ? "Update company information" : "Register a new company on the platform"}</p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-xl text-[#6B7C93] hover:bg-[#F4F6F9] hover:text-[#1E3A5F] transition-all"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Body */}
            <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <FormInput label="Company Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Acme Corp" required />
                <FormInput label="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="jobs@acme.com" type="email" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormInput label="Website" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="acme.com" />
                <FormInput label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="City, State" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                {/* Industry */}
                <div>
                  <label className="block text-xs font-semibold text-[#1E3A5F] mb-1.5">Industry</label>
                  <select
                    value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })}
                    className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] outline-none focus:border-[#2E86DE] focus:ring-2 focus:ring-[#2E86DE]/20 bg-white transition-all"
                  >
                    {INDUSTRIES.filter((i) => i !== "All").map((i) => <option key={i}>{i}</option>)}
                  </select>
                </div>
                {/* Company Size */}
                <div>
                  <label className="block text-xs font-semibold text-[#1E3A5F] mb-1.5">Company Size</label>
                  <select
                    value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })}
                    className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] outline-none focus:border-[#2E86DE] focus:ring-2 focus:ring-[#2E86DE]/20 bg-white transition-all"
                  >
                    {SIZES.filter((s) => s !== "All").map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {/* Status */}
                <div>
                  <label className="block text-xs font-semibold text-[#1E3A5F] mb-1.5">Status</label>
                  <select
                    value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] outline-none focus:border-[#2E86DE] focus:ring-2 focus:ring-[#2E86DE]/20 bg-white transition-all"
                  >
                    {STATUSES.filter((s) => s !== "All").map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                {/* Featured */}
                <div className="flex flex-col justify-end">
                  <label className="flex items-center gap-3 cursor-pointer group pb-2.5">
                    <div
                      onClick={() => setForm({ ...form, featured: !form.featured })}
                      className={`w-10 h-6 rounded-full transition-all duration-200 ${form.featured ? "bg-[#2E86DE]" : "bg-[#D8E2EE]"} relative flex-shrink-0`}
                    >
                      <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all duration-200 ${form.featured ? "left-5" : "left-1"}`} />
                    </div>
                    <span className="text-sm text-[#1E3A5F] font-medium">Featured Company</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-[#D8E2EE] flex items-center justify-end gap-3">
              <button
                onClick={() => setModalOpen(false)}
                className="px-4 py-2.5 text-sm font-semibold text-[#6B7C93] hover:text-[#1E3A5F] hover:bg-[#F4F6F9] rounded-xl transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={!form.name || !form.email}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#2E86DE] hover:bg-[#1a6cbf] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl transition-all shadow-md shadow-[#2E86DE]/30"
              >
                {editCompany ? "Save Changes" : "Add Company"}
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
            <h3 className="font-bold text-[#1E3A5F] mb-2">Delete Company?</h3>
            <p className="text-sm text-[#6B7C93] mb-6">
              This will permanently remove the company and all associated data. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2.5 text-sm font-semibold text-[#6B7C93] border border-[#D8E2EE] rounded-xl hover:bg-[#F4F6F9] transition-all"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 py-2.5 text-sm font-semibold text-white bg-red-500 hover:bg-red-600 rounded-xl shadow-md shadow-red-200 transition-all"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCompanies;

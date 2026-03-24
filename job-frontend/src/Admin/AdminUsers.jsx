import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
  setUsersSearch, setUsersFilterRole, setUsersFilterStatus, resetUsersFilters,
} from "../store/slices/adminSlice";
import { getAdminUsersAPI, deleteAdminUserAPI, updateUserRoleAPI } from "../services/allAPIs";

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

// ── Mock Users ─────────────────────────────────────────────────────
const INITIAL_USERS = [
  { id: 1,  name: "Sarah Johnson",  email: "sarah@email.com",       role: "Job Seeker", status: "Active",   verified: true,  joined: "Feb 22, 2026", applications: 12, avatar: "SJ", avatarColor: "bg-[#635BFF]", location: "New York, NY",       lastActive: "2h ago"  },
  { id: 2,  name: "Marcus Lee",     email: "marcus@company.io",     role: "Recruiter",  status: "Active",   verified: true,  joined: "Feb 21, 2026", applications: 0,  avatar: "ML", avatarColor: "bg-[#FF5A5F]", location: "San Francisco, CA",  lastActive: "5h ago"  },
  { id: 3,  name: "Aisha Patel",    email: "aisha@email.com",       role: "Job Seeker", status: "Active",   verified: false, joined: "Feb 21, 2026", applications: 7,  avatar: "AP", avatarColor: "bg-[#14B8A6]", location: "Austin, TX",         lastActive: "1d ago"  },
  { id: 4,  name: "Tom Nguyen",     email: "tom@startup.io",        role: "Recruiter",  status: "Active",   verified: true,  joined: "Feb 20, 2026", applications: 0,  avatar: "TN", avatarColor: "bg-[#F24E1E]", location: "Remote",             lastActive: "3h ago"  },
  { id: 5,  name: "Lily Chen",      email: "lily@email.com",        role: "Job Seeker", status: "Banned",   verified: true,  joined: "Feb 18, 2026", applications: 3,  avatar: "LC", avatarColor: "bg-[#5E6AD2]", location: "Seattle, WA",        lastActive: "5d ago"  },
  { id: 6,  name: "James Rivera",   email: "james@corp.io",         role: "Recruiter",  status: "Active",   verified: true,  joined: "Feb 17, 2026", applications: 0,  avatar: "JR", avatarColor: "bg-[#0ea5e9]", location: "Chicago, IL",        lastActive: "1h ago"  },
  { id: 7,  name: "Nina Patel",     email: "nina@email.com",        role: "Job Seeker", status: "Active",   verified: true,  joined: "Feb 15, 2026", applications: 21, avatar: "NP", avatarColor: "bg-[#FF6B35]", location: "Boston, MA",         lastActive: "30m ago" },
  { id: 8,  name: "Derek Hall",     email: "derek@agency.io",       role: "Recruiter",  status: "Inactive", verified: false, joined: "Feb 12, 2026", applications: 0,  avatar: "DH", avatarColor: "bg-[#96BF48]", location: "Denver, CO",         lastActive: "2w ago"  },
  { id: 9,  name: "Priya Mehta",    email: "priya@email.com",       role: "Job Seeker", status: "Active",   verified: true,  joined: "Feb 10, 2026", applications: 9,  avatar: "PM", avatarColor: "bg-[#EC4899]", location: "Houston, TX",        lastActive: "4h ago"  },
  { id: 10, name: "Lucas Ferreira", email: "lucas@startup.com",     role: "Recruiter",  status: "Active",   verified: true,  joined: "Feb 8, 2026",  applications: 0,  avatar: "LF", avatarColor: "bg-[#8B5CF6]", location: "Miami, FL",          lastActive: "6h ago"  },
  { id: 11, name: "Chloe Martin",   email: "chloe@email.com",       role: "Job Seeker", status: "Inactive", verified: false, joined: "Feb 5, 2026",  applications: 2,  avatar: "CM", avatarColor: "bg-[#F59E0B]", location: "Portland, OR",       lastActive: "3w ago"  },
  { id: 12, name: "Omar Hassan",    email: "omar@enterprise.com",   role: "Admin",      status: "Active",   verified: true,  joined: "Jan 30, 2026", applications: 0,  avatar: "OH", avatarColor: "bg-[#1E3A5F]", location: "Washington, DC",     lastActive: "1h ago"  },
];

const ROLES    = ["All", "Job Seeker", "Recruiter", "Admin"];
const STATUSES = ["All", "Active", "Inactive", "Banned"];
const AVATAR_COLORS = ["bg-[#635BFF]","bg-[#FF5A5F]","bg-[#14B8A6]","bg-[#F24E1E]","bg-[#5E6AD2]","bg-[#0ea5e9]","bg-[#8B5CF6]","bg-[#F59E0B]","bg-[#EC4899]","bg-[#96BF48]"];
const ROLE_MAP = { jobseeker: "Job Seeker", recruiter: "Recruiter", admin: "Admin" };
const ROLE_BACK = { "Job Seeker": "jobseeker", "Recruiter": "recruiter", "Admin": "admin" };
const mapUser = (u, i) => ({
  id: u._id,
  name: u.name || "Unknown",
  email: u.email,
  role: ROLE_MAP[u.role] || "Job Seeker",
  status: "Active",
  verified: !!u.email,
  joined: u.createdAt ? new Date(u.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—",
  applications: 0,
  avatar: (u.name || u.email || "U").split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2),
  avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
  location: u.address || "—",
  lastActive: "—",
});
const EMPTY_FORM = { name: "", email: "", role: "Job Seeker", status: "Active", location: "", verified: false };

// ── Status Badge ───────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const s = {
    Active:   "bg-emerald-50 text-emerald-600 border border-emerald-200",
    Inactive: "bg-[#F4F6F9] text-[#6B7C93] border border-[#D8E2EE]",
    Banned:   "bg-red-50 text-red-500 border border-red-200",
  };
  return <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${s[status] ?? ""}`}>{status}</span>;
};

// ── Role Badge ─────────────────────────────────────────────────────
const RoleBadge = ({ role }) => {
  const r = {
    "Job Seeker": "bg-[#EBF4FF] text-[#2E86DE]",
    "Recruiter":  "bg-purple-50 text-purple-600",
    "Admin":      "bg-[#1E3A5F] text-white",
  };
  return <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${r[role] ?? ""}`}>{role}</span>;
};

// ── Input Component ────────────────────────────────────────────────
const FormInput = ({ label, value, onChange, placeholder, type = "text", required }) => (
  <div>
    <label className="block text-xs font-semibold text-[#1E3A5F] mb-1.5">{label}{required && " *"}</label>
    <input
      type={type} value={value} onChange={onChange} placeholder={placeholder}
      className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] placeholder-[#aab8cb] outline-none focus:border-[#2E86DE] focus:ring-2 focus:ring-[#2E86DE]/20 transition-all"
    />
  </div>
);

// ══════════════════════════════════════════════════════════════════
const AdminUsers = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen]     = useState(true);
  const [activeNav, setActiveNav]         = useState("Users");
  const [users, setUsers]                 = useState([]);
  const [loading, setLoading]             = useState(true);
  const dispatch = useDispatch();
  const search       = useSelector((s) => s.admin.usersSearch);
  const filterRole   = useSelector((s) => s.admin.usersFilterRole);
  const filterStatus = useSelector((s) => s.admin.usersFilterStatus);
  const setSearch       = (v) => dispatch(setUsersSearch(v));
  const setFilterRole   = (v) => dispatch(setUsersFilterRole(v));
  const setFilterStatus = (v) => dispatch(setUsersFilterStatus(v));
  const [sortBy, setSortBy]               = useState("Newest");
  const [selected, setSelected]           = useState([]);
  const [modalOpen, setModalOpen]         = useState(false);
  const [editUser, setEditUser]           = useState(null);
  const [form, setForm]                   = useState(EMPTY_FORM);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [detailUser, setDetailUser]       = useState(null);
  const [toast, setToast]                 = useState(null);
  const [notifOpen, setNotifOpen]         = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const adminUser = JSON.parse(sessionStorage.getItem("user") || "null");
  const adminName = adminUser?.name || "Admin";
  const adminInitials = adminName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/");
  };

  // ── Load users ──────────────────────────────────────────────────
  useEffect(() => {
    getAdminUsersAPI()
      .then((res) => { if (res?.data?.users) setUsers(res.data.users.map(mapUser)); })
      .catch(() => showToast("Failed to load users.", "error"))
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Filter & sort ────────────────────────────────────────────────
  const filtered = users
    .filter((u) => {
      const s = search.toLowerCase();
      return (
        (u.name.toLowerCase().includes(s) || u.email.toLowerCase().includes(s) || u.location.toLowerCase().includes(s)) &&
        (filterRole   === "All" || u.role   === filterRole) &&
        (filterStatus === "All" || u.status === filterStatus)
      );
    })
    .sort((a, b) => {
      if (sortBy === "Newest") return b.id - a.id;
      if (sortBy === "A – Z")  return a.name.localeCompare(b.name);
      if (sortBy === "Most Applications") return b.applications - a.applications;
      return 0;
    });

  // ── Toast ────────────────────────────────────────────────────────
  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // ── Select all ───────────────────────────────────────────────────
  const allSelected  = filtered.length > 0 && filtered.every((u) => selected.includes(u.id));
  const toggleAll    = () => setSelected(allSelected ? [] : filtered.map((u) => u.id));
  const toggleOne    = (id) => setSelected((p) => p.includes(id) ? p.filter((x) => x !== id) : [...p, id]);

  // ── Modal ────────────────────────────────────────────────────────
  const openAdd  = () => { setEditUser(null); setForm(EMPTY_FORM); setModalOpen(true); };
  const openEdit = (u) => { setEditUser(u); setForm({ name: u.name, email: u.email, role: u.role, status: u.status, location: u.location, verified: u.verified }); setModalOpen(true); };

  const handleSave = () => {
    if (!form.name || !form.email) return;
    if (editUser) {
      setUsers((p) => p.map((u) => u.id === editUser.id ? { ...u, ...form } : u));
      showToast("User updated successfully.");
    } else {
      const nu = { id: Date.now(), ...form, avatar: form.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase(), avatarColor: "bg-[#2E86DE]", joined: "Just now", applications: 0, lastActive: "Just now" };
      setUsers((p) => [nu, ...p]);
      showToast("User added successfully.");
    }
    setModalOpen(false);
  };

  // ── Delete ───────────────────────────────────────────────────────
  const handleDelete = (id) => {
    deleteAdminUserAPI(id)
      .then(() => {
        setUsers((p) => p.filter((u) => u.id !== id));
        setDeleteConfirm(null);
        if (detailUser?.id === id) setDetailUser(null);
        showToast("User removed.", "error");
      })
      .catch(() => showToast("Failed to delete user.", "error"));
  };
  const handleBulkDelete = async () => {
    try {
      await Promise.all(selected.map((id) => deleteAdminUserAPI(id)));
      setUsers((p) => p.filter((u) => !selected.includes(u.id)));
      showToast(`${selected.length} users removed.`, "error");
      setSelected([]);
    } catch {
      showToast("Bulk delete failed.", "error");
    }
  };

  // ── Toggle status ─────────────────────────────────────────────────
  const toggleBan = (id) => {
    setUsers((p) => p.map((u) => u.id === id ? { ...u, status: u.status === "Banned" ? "Active" : "Banned" } : u));
  };
  const toggleVerify = (id) => {
    setUsers((p) => p.map((u) => u.id === id ? { ...u, verified: !u.verified } : u));
  };

  // ── Stats ─────────────────────────────────────────────────────────
  const totalActive    = users.filter((u) => u.status === "Active").length;
  const totalSeekers   = users.filter((u) => u.role === "Job Seeker").length;
  const totalRecruiters= users.filter((u) => u.role === "Recruiter").length;
  const totalBanned    = users.filter((u) => u.status === "Banned").length;

  return (
    <div className="min-h-screen bg-[#F4F6F9] font-sans text-[#1E3A5F] flex">

      {/* ══ SIDEBAR ══════════════════════════════════════════════════ */}
      <aside className={`${sidebarOpen ? "w-56" : "w-16"} bg-gradient-to-b from-[#1E3A5F] to-[#0f2240] flex-shrink-0 flex flex-col transition-all duration-300 z-20 min-h-screen`}>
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
            <button key={label} onClick={() => navigate(path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150
                ${activeNav === label ? "bg-[#2E86DE] text-white shadow-lg shadow-[#2E86DE]/30" : "text-white/50 hover:bg-white/10 hover:text-white"}`}>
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

      {/* ══ MAIN ═════════════════════════════════════════════════════ */}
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
              <span className="font-semibold text-[#1E3A5F]">Users</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 bg-[#F4F6F9] border border-[#D8E2EE] rounded-xl px-3 py-2 w-52">
              <svg className="w-4 h-4 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input type="text" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} className="bg-transparent outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] w-full" />
            </div>
            <button onClick={() => setNotifOpen(!notifOpen)} className="relative w-9 h-9 flex items-center justify-center rounded-xl border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] transition-all">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>
              </svg>
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#2E86DE] text-white text-[9px] font-bold rounded-full flex items-center justify-center">3</span>
            </button>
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

          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-[#1E3A5F]">User Management</h1>
              <p className="text-[#6B7C93] text-sm mt-0.5">Manage all registered users across the platform</p>
            </div>
          </div>

          {/* ── Stats ── */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[
              { label: "Total Users",     value: users.length,    icon: "👥", color: "bg-[#EBF4FF] text-[#2E86DE]"   },
              { label: "Active",          value: totalActive,     icon: "✅", color: "bg-emerald-50 text-emerald-600" },
              { label: "Job Seekers",     value: totalSeekers,    icon: "🎯", color: "bg-purple-50 text-purple-600"   },
              { label: "Recruiters",      value: totalRecruiters, icon: "🏢", color: "bg-amber-50 text-amber-600"     },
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

          {/* ── Filters ── */}
          <div className="bg-white rounded-2xl border border-[#D8E2EE] p-4 mb-5 flex flex-wrap gap-3 items-center">
            <div className="flex items-center gap-2 bg-[#F4F6F9] border border-[#D8E2EE] rounded-xl px-3 py-2 flex-1 min-w-48">
              <svg className="w-4 h-4 text-[#6B7C93] flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input type="text" placeholder="Search name, email or location…" value={search} onChange={(e) => setSearch(e.target.value)}
                className="bg-transparent outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] w-full" />
              {search && (
                <button onClick={() => setSearch("")} className="text-[#6B7C93] hover:text-[#1E3A5F]">
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              )}
            </div>
            <select value={filterRole} onChange={(e) => setFilterRole(e.target.value)} className="text-sm text-[#6B7C93] border border-[#D8E2EE] rounded-xl px-3 py-2 outline-none bg-white hover:border-[#2E86DE] transition-colors cursor-pointer">
              {ROLES.map((r) => <option key={r}>{r}</option>)}
            </select>
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="text-sm text-[#6B7C93] border border-[#D8E2EE] rounded-xl px-3 py-2 outline-none bg-white hover:border-[#2E86DE] transition-colors cursor-pointer">
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="text-sm text-[#6B7C93] border border-[#D8E2EE] rounded-xl px-3 py-2 outline-none bg-white hover:border-[#2E86DE] transition-colors cursor-pointer">
              {["Newest", "A – Z", "Most Applications"].map((s) => <option key={s}>{s}</option>)}
            </select>
            {(search || filterRole !== "All" || filterStatus !== "All") && (
              <button onClick={() => dispatch(resetUsersFilters())} className="text-xs text-red-400 hover:text-red-600 font-medium border border-red-200 hover:border-red-400 px-3 py-2 rounded-xl transition-all">
                ✕ Clear
              </button>
            )}
          </div>

          {/* ── Bulk Bar ── */}
          {selected.length > 0 && (
            <div className="bg-[#1E3A5F] text-white rounded-2xl px-5 py-3 mb-4 flex items-center justify-between">
              <span className="text-sm font-medium">{selected.length} user{selected.length > 1 ? "s" : ""} selected</span>
              <div className="flex gap-2">
                <button onClick={() => { setUsers((p) => p.map((u) => selected.includes(u.id) ? { ...u, verified: true } : u)); showToast("Users verified."); }} className="text-xs font-semibold bg-emerald-500 hover:bg-emerald-600 px-3 py-1.5 rounded-lg transition-colors">Verify</button>
                <button onClick={() => { setUsers((p) => p.map((u) => selected.includes(u.id) ? { ...u, status: "Banned" } : u)); showToast("Users banned.", "error"); }} className="text-xs font-semibold bg-amber-400 hover:bg-amber-500 text-[#1E3A5F] px-3 py-1.5 rounded-lg transition-colors">Ban</button>
                <button onClick={handleBulkDelete} className="text-xs font-semibold bg-red-500 hover:bg-red-600 px-3 py-1.5 rounded-lg transition-colors">Delete</button>
                <button onClick={() => setSelected([])} className="text-xs font-semibold bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors">Cancel</button>
              </div>
            </div>
          )}

          {/* ── Main Layout: Table + Detail Panel ── */}
          <div className="flex gap-5">

            {/* Table */}
            <div className={`bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden transition-all duration-300 ${detailUser ? "flex-1 min-w-0" : "w-full"}`}>
              <div className="px-5 py-3.5 border-b border-[#F4F6F9] flex items-center justify-between">
                <span className="text-xs text-[#6B7C93]">
                  Showing <span className="font-semibold text-[#1E3A5F]">{filtered.length}</span> of <span className="font-semibold text-[#1E3A5F]">{users.length}</span> users
                </span>
                {totalBanned > 0 && (
                  <span className="text-xs text-red-500 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full font-semibold">{totalBanned} banned</span>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px]">
                  <thead>
                    <tr className="bg-[#F4F6F9]">
                      <th className="px-5 py-3">
                        <input type="checkbox" checked={allSelected} onChange={toggleAll} className="accent-[#2E86DE] w-4 h-4 cursor-pointer" />
                      </th>
                      {["User", "Role", "Status", "Verified", "Location", "Apps", "Last Active", "Joined", "Actions"].map((h) => (
                        <th key={h} className="text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider px-3 py-3 whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F6F9]">
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="text-center py-20">
                          <div className="text-4xl mb-3">👥</div>
                          <p className="text-sm font-semibold text-[#1E3A5F] mb-1">No users found</p>
                          <p className="text-xs text-[#6B7C93]">Try adjusting your search or filters.</p>
                        </td>
                      </tr>
                    ) : filtered.map((user) => (
                      <tr key={user.id}
                        className={`hover:bg-[#F8FBFF] transition-colors cursor-pointer
                          ${selected.includes(user.id) ? "bg-[#EBF4FF]" : ""}
                          ${detailUser?.id === user.id ? "bg-[#EBF4FF] border-l-2 border-[#2E86DE]" : ""}`}
                        onClick={() => setDetailUser(detailUser?.id === user.id ? null : user)}
                      >
                        {/* Checkbox */}
                        <td className="px-5 py-3.5" onClick={(e) => e.stopPropagation()}>
                          <input type="checkbox" checked={selected.includes(user.id)} onChange={() => toggleOne(user.id)} className="accent-[#2E86DE] w-4 h-4 cursor-pointer" />
                        </td>

                        {/* User */}
                        <td className="px-3 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-8 h-8 ${user.avatarColor} rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>{user.avatar}</div>
                            <div>
                              <div className="text-xs font-semibold text-[#1E3A5F] whitespace-nowrap">{user.name}</div>
                              <div className="text-[10px] text-[#6B7C93] truncate max-w-[140px]">{user.email}</div>
                            </div>
                          </div>
                        </td>

                        {/* Role */}
                        <td className="px-3 py-3.5"><RoleBadge role={user.role} /></td>

                        {/* Status */}
                        <td className="px-3 py-3.5"><StatusBadge status={user.status} /></td>

                        {/* Verified */}
                        <td className="px-3 py-3.5" onClick={(e) => e.stopPropagation()}>
                          <button onClick={() => toggleVerify(user.id)}
                            className={`w-8 h-4 rounded-full relative transition-colors duration-200 flex-shrink-0 ${user.verified ? "bg-emerald-400" : "bg-[#D8E2EE]"}`}>
                            <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full shadow transition-all duration-200 ${user.verified ? "left-4" : "left-0.5"}`} />
                          </button>
                        </td>

                        {/* Location */}
                        <td className="px-3 py-3.5 text-xs text-[#6B7C93] whitespace-nowrap">{user.location}</td>

                        {/* Applications */}
                        <td className="px-3 py-3.5">
                          <span className={`text-xs font-bold ${user.applications > 0 ? "text-[#1E3A5F]" : "text-[#aab8cb]"}`}>{user.applications}</span>
                        </td>

                        {/* Last Active */}
                        <td className="px-3 py-3.5 text-[10px] text-[#6B7C93] whitespace-nowrap">{user.lastActive}</td>

                        {/* Joined */}
                        <td className="px-3 py-3.5 text-[10px] text-[#6B7C93] whitespace-nowrap">{user.joined}</td>

                        {/* Actions */}
                        <td className="px-3 py-3.5" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-1.5">
                            {/* Edit */}
                            <button onClick={() => openEdit(user)} title="Edit"
                              className="w-7 h-7 flex items-center justify-center rounded-lg border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] hover:bg-[#EBF4FF] transition-all">
                              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                              </svg>
                            </button>
                            {/* Ban / Unban */}
                            <button onClick={() => toggleBan(user.id)} title={user.status === "Banned" ? "Unban" : "Ban"}
                              className={`w-7 h-7 flex items-center justify-center rounded-lg border transition-all
                                ${user.status === "Banned" ? "border-emerald-200 text-emerald-500 hover:bg-emerald-50" : "border-amber-200 text-amber-500 hover:bg-amber-50"}`}>
                              {user.status === "Banned"
                                ? <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="10"/></svg>
                                : <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>}
                            </button>
                            {/* Delete */}
                            <button onClick={() => setDeleteConfirm(user.id)} title="Delete"
                              className="w-7 h-7 flex items-center justify-center rounded-lg border border-red-200 text-red-400 hover:bg-red-50 hover:text-red-600 transition-all">
                              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>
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

            {/* ── User Detail Side Panel ── */}
            {detailUser && (
              <div className="w-72 flex-shrink-0 space-y-4">

                {/* Profile Card */}
                <div className="bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden">
                  {/* Top banner */}
                  <div className="h-16 bg-gradient-to-br from-[#1E3A5F] to-[#0f2240] relative">
                    <button onClick={() => setDetailUser(null)} className="absolute top-3 right-3 text-white/60 hover:text-white transition-colors">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  </div>

                  <div className="px-5 pb-5">
                    {/* Avatar */}
                    <div className={`w-14 h-14 ${detailUser.avatarColor} rounded-full flex items-center justify-center text-white text-lg font-bold border-4 border-white -mt-7 mb-3`}>
                      {detailUser.avatar}
                    </div>

                    <div className="flex items-start justify-between mb-1">
                      <h3 className="font-bold text-[#1E3A5F] text-sm">{detailUser.name}</h3>
                      {detailUser.verified && <span className="text-emerald-500 text-xs">✓ Verified</span>}
                    </div>
                    <p className="text-[#6B7C93] text-xs mb-3">{detailUser.email}</p>

                    <div className="flex gap-2 mb-4">
                      <RoleBadge role={detailUser.role} />
                      <StatusBadge status={detailUser.status} />
                    </div>

                    {/* Info rows */}
                    <div className="space-y-2.5">
                      {[
                        { icon: "📍", label: detailUser.location },
                        { icon: "📅", label: `Joined ${detailUser.joined}` },
                        { icon: "⏱", label: `Active ${detailUser.lastActive}` },
                        { icon: "📋", label: `${detailUser.applications} applications` },
                      ].map(({ icon, label }) => (
                        <div key={label} className="flex items-center gap-2">
                          <span className="text-sm">{icon}</span>
                          <span className="text-xs text-[#6B7C93]">{label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="bg-white rounded-2xl border border-[#D8E2EE] p-4">
                  <h4 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-3">Quick Actions</h4>
                  <div className="space-y-2">
                    <button onClick={() => openEdit(detailUser)} className="w-full flex items-center gap-2.5 text-sm font-medium text-[#1E3A5F] bg-[#F4F6F9] hover:bg-[#EBF4FF] hover:text-[#2E86DE] px-3 py-2.5 rounded-xl transition-all">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                      </svg>
                      Edit Profile
                    </button>
                    <button onClick={() => { toggleVerify(detailUser.id); setDetailUser((u) => ({ ...u, verified: !u.verified })); }}
                      className="w-full flex items-center gap-2.5 text-sm font-medium text-emerald-600 bg-emerald-50 hover:bg-emerald-100 px-3 py-2.5 rounded-xl transition-all">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="10"/>
                      </svg>
                      {detailUser.verified ? "Remove Verification" : "Verify User"}
                    </button>
                    <button onClick={() => { toggleBan(detailUser.id); setDetailUser((u) => ({ ...u, status: u.status === "Banned" ? "Active" : "Banned" })); }}
                      className={`w-full flex items-center gap-2.5 text-sm font-medium px-3 py-2.5 rounded-xl transition-all
                        ${detailUser.status === "Banned" ? "text-emerald-600 bg-emerald-50 hover:bg-emerald-100" : "text-amber-600 bg-amber-50 hover:bg-amber-100"}`}>
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>
                      </svg>
                      {detailUser.status === "Banned" ? "Unban User" : "Ban User"}
                    </button>
                    <button onClick={() => setDeleteConfirm(detailUser.id)}
                      className="w-full flex items-center gap-2.5 text-sm font-medium text-red-500 bg-red-50 hover:bg-red-100 px-3 py-2.5 rounded-xl transition-all">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                      </svg>
                      Delete User
                    </button>
                  </div>
                </div>

                {/* Activity Timeline */}
                <div className="bg-white rounded-2xl border border-[#D8E2EE] p-4">
                  <h4 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-3">Activity</h4>
                  <div className="space-y-3">
                    {[
                      { icon: "📋", text: "Submitted an application", time: "2h ago" },
                      { icon: "👀", text: "Viewed 5 job listings",    time: "5h ago" },
                      { icon: "✏️",  text: "Updated their profile",    time: "1d ago" },
                      { icon: "🔑", text: "Logged in",                time: "1d ago" },
                    ].map(({ icon, text, time }, i) => (
                      <div key={i} className="flex items-start gap-2.5">
                        <div className="w-6 h-6 bg-[#F4F6F9] rounded-lg flex items-center justify-center text-xs flex-shrink-0">{icon}</div>
                        <div>
                          <p className="text-xs text-[#1E3A5F] leading-snug">{text}</p>
                          <p className="text-[10px] text-[#aab8cb] mt-0.5">{time}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* ══ ADD / EDIT MODAL ═════════════════════════════════════════ */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setModalOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
            <div className="bg-gradient-to-r from-[#1E3A5F] to-[#16304f] px-6 py-5 flex items-center justify-between">
              <div>
                <h2 className="text-white font-bold text-base">{editUser ? "Edit User" : "Add New User"}</h2>
                <p className="text-white/50 text-xs mt-0.5">{editUser ? "Update the user details below." : "Fill in the details to create a new user."}</p>
              </div>
              <button onClick={() => setModalOpen(false)} className="text-white/60 hover:text-white transition-colors">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <FormInput label="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="John Doe" required />
                <FormInput label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="user@email.com" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E3A5F] mb-1.5">Role</label>
                  <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] outline-none focus:border-[#2E86DE] focus:ring-2 focus:ring-[#2E86DE]/20 transition-all bg-white cursor-pointer">
                    {["Job Seeker", "Recruiter", "Admin"].map((r) => <option key={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E3A5F] mb-1.5">Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full border border-[#D8E2EE] rounded-xl px-4 py-2.5 text-sm text-[#1E3A5F] outline-none focus:border-[#2E86DE] focus:ring-2 focus:ring-[#2E86DE]/20 transition-all bg-white cursor-pointer">
                    {["Active", "Inactive", "Banned"].map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <FormInput label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. New York, NY" />
              <label className="flex items-center gap-3 cursor-pointer">
                <div onClick={() => setForm({ ...form, verified: !form.verified })}
                  className={`w-10 h-5 rounded-full relative transition-colors duration-200 cursor-pointer flex-shrink-0 ${form.verified ? "bg-emerald-400" : "bg-[#D8E2EE]"}`}>
                  <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all duration-200 ${form.verified ? "left-5" : "left-0.5"}`} />
                </div>
                <span className="text-xs font-semibold text-[#1E3A5F]">Mark as Verified</span>
              </label>
            </div>

            <div className="px-6 py-4 border-t border-[#D8E2EE] flex justify-end gap-3">
              <button onClick={() => setModalOpen(false)} className="text-sm font-semibold text-[#6B7C93] border border-[#D8E2EE] px-5 py-2.5 rounded-xl hover:border-[#1E3A5F] hover:text-[#1E3A5F] transition-all">Cancel</button>
              <button onClick={handleSave} disabled={!form.name || !form.email}
                className="text-sm font-semibold bg-[#2E86DE] hover:bg-[#1a6cbf] text-white px-6 py-2.5 rounded-xl transition-all shadow-md shadow-[#2E86DE]/30 disabled:opacity-50 disabled:cursor-not-allowed">
                {editUser ? "Save Changes" : "Add User"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══ DELETE CONFIRM ════════════════════════════════════════════ */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setDeleteConfirm(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 text-center">
            <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">👤</div>
            <h3 className="text-base font-bold text-[#1E3A5F] mb-2">Delete User?</h3>
            <p className="text-sm text-[#6B7C93] mb-6">This will permanently delete the user and all their data. This action cannot be undone.</p>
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

export default AdminUsers;
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
  setCompaniesSearch, setCompaniesActiveIndustry, setCompaniesActiveSize,
  setCompaniesFeaturedOnly, resetCompaniesFilters,
} from "../store/slices/userSlice";
import { getCompaniesAPI } from "../services/allAPIs";

const NAV_LINKS = [
  { label: "Find Jobs",    to: "/jobs" },
  { label: "Companies",   to: "/companies" },
  { label: "Salary Guide", to: "/salary" },
  { label: "Resources",   to: "/resources" },
];

const INDUSTRIES = ["All", "Technology", "Finance", "Healthcare", "Design", "Marketing", "E-Commerce"];
const SIZES = ["Any Size", "1–50", "51–200", "201–1000", "1000+"];

const LOGO_COLORS = [
  "bg-[#635BFF]", "bg-[#FF5A5F]", "bg-[#0ea5e9]", "bg-[#14B8A6]",
  "bg-[#F24E1E]", "bg-[#5E6AD2]", "bg-[#FF6B35]", "bg-[#168EEA]",
  "bg-[#625DF5]", "bg-[#2E86DE]", "bg-[#9333ea]", "bg-[#059669]",
];

const normalizeSize = (s) => {
  if (!s || s === "—") return "—";
  if (["1-10", "11-50"].includes(s)) return "1–50";
  if (s === "51-200") return "51–200";
  if (["201-500", "501-1000"].includes(s)) return "201–1000";
  if (s === "1000+") return "1000+";
  return s;
};

const mapCompany = (c, i) => ({
  id: c.id || encodeURIComponent(c.name),
  name: c.name,
  logo: (c.name || "C")[0].toUpperCase(),
  logoColor: LOGO_COLORS[((c.name?.charCodeAt(0) || 65) + i) % LOGO_COLORS.length],
  industry: c.industry || "Technology",
  size: normalizeSize(c.size),
  location: c.location || "—",
  openJobs: c.openJobs || 0,
  description: c.description || "",
  tags: Array.isArray(c.tags) ? c.tags : [],
  featured: c.featured || false,
  founded: c.founded || 0,
  website: c.website || "",
});


const StarRating = ({ rating }) => {
  if (!rating) return null;
  return (
    <div className="flex items-center gap-1">
      <div className="flex">
        {[1, 2, 3, 4, 5].map((star) => (
          <svg
            key={star}
            className={`w-3.5 h-3.5 ${star <= Math.floor(rating) ? "fill-[#F5A623] text-[#F5A623]" : "fill-[#D8E2EE] text-[#D8E2EE]"}`}
            viewBox="0 0 24 24"
          >
            <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
          </svg>
        ))}
      </div>
      <span className="text-xs font-semibold text-[#1E3A5F]">{rating}</span>
    </div>
  );
};

const CompanyCard = ({ company }) => (
  <Link
    to={`/companies/${company.id}`}
    className="bg-white rounded-2xl border border-[#D8E2EE] hover:border-[#2E86DE]/40 hover:shadow-lg hover:shadow-[#2E86DE]/10 hover:-translate-y-1 transition-all duration-200 group block overflow-hidden"
  >
    {/* Card top color bar */}
    <div className={`h-1.5 w-full ${company.logoColor}`} />

    <div className="p-6">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 ${company.logoColor} rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-sm flex-shrink-0`}>
            {company.logo}
          </div>
          <div>
            <h3 className="font-bold text-[#1E3A5F] text-sm group-hover:text-[#2E86DE] transition-colors">{company.name}</h3>
            <p className="text-[#6B7C93] text-xs mt-0.5">{company.industry}</p>
          </div>
        </div>
        {company.featured && (
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#2E86DE] bg-[#EBF4FF] px-2 py-0.5 rounded-full flex-shrink-0">
            Featured
          </span>
        )}
      </div>

      {/* Description */}
      <p className="text-[#6B7C93] text-xs leading-relaxed mb-4 line-clamp-2">{company.description}</p>

      {/* Tags */}
      <div className="flex flex-wrap gap-1.5 mb-5">
        {company.tags.map((tag) => (
          <span key={tag} className="text-xs bg-[#F4F6F9] text-[#6B7C93] px-2.5 py-0.5 rounded-full">{tag}</span>
        ))}
      </div>

      {/* Meta */}
      <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[#F4F6F9]">
        <div className="flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
          </svg>
          <span className="text-xs text-[#6B7C93] truncate">{company.location}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
          <span className="text-xs text-[#6B7C93]">{company.size} employees</span>
        </div>
        <div>
          <StarRating rating={company.rating} />
        </div>
        <div className="flex items-center justify-end">
          <span className="text-xs font-semibold text-white bg-[#2E86DE] px-2.5 py-1 rounded-lg">
            {company.openJobs} open jobs
          </span>
        </div>
      </div>
    </div>
  </Link>
);

const Companies = () => {
  const navigate = useNavigate();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const user = JSON.parse(sessionStorage.getItem("user") || "null");
  const isLoggedIn = !!user;
  const getInitials = (name = "") => name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "U";
  const handleLogout = () => { sessionStorage.removeItem("token"); sessionStorage.removeItem("user"); navigate("/"); };

  const dispatch = useDispatch();
  const search        = useSelector((s) => s.user.companiesSearch);
  const activeIndustry = useSelector((s) => s.user.companiesActiveIndustry);
  const activeSize    = useSelector((s) => s.user.companiesActiveSize);
  const featuredOnly  = useSelector((s) => s.user.companiesFeaturedOnly);
  const setSearch         = (v) => dispatch(setCompaniesSearch(v));
  const setActiveIndustry = (v) => dispatch(setCompaniesActiveIndustry(v));
  const setActiveSize     = (v) => dispatch(setCompaniesActiveSize(v));
  const setFeaturedOnly   = (v) => dispatch(setCompaniesFeaturedOnly(v));
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  useEffect(() => {
    getCompaniesAPI()
      .then((res) => {
        if (res.status === 200) {
          setCompanies((res.data.companies || []).map(mapCompany));
        } else {
          setFetchError("Failed to load companies.");
        }
      })
      .catch(() => setFetchError("Failed to load companies."))
      .finally(() => setLoading(false));
  }, []);

  const [sortBy, setSortBy] = useState("Most Jobs");

  const filtered = companies.filter((c) => {
    const matchSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.industry.toLowerCase().includes(search.toLowerCase()) ||
      c.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()));
    const matchIndustry = activeIndustry === "All" || c.industry === activeIndustry;
    const matchSize = activeSize === "Any Size" || c.size === activeSize;
    const matchFeatured = !featuredOnly || c.featured;
    return matchSearch && matchIndustry && matchSize && matchFeatured;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === "Most Jobs") return b.openJobs - a.openJobs;
    if (sortBy === "Newest") return (b.founded || 0) - (a.founded || 0);
    return 0;
  });

  if (loading) return (
    <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-[#2E86DE] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-[#6B7C93] text-sm">Loading companies…</p>
      </div>
    </div>
  );

  if (fetchError) return (
    <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center">
      <div className="text-center">
        <p className="text-red-500 text-sm">{fetchError}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6F9] font-sans text-[#1E3A5F]">

      {/* ── Navbar ── */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-[#D8E2EE]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-[#2E86DE] rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
                <path d="M20 6h-2.18c.07-.44.18-.88.18-1.35C18 2.99 16.54 1.5 14.72 1.5c-1.22 0-2.3.72-2.97 1.8L12 4.35l-.75-1.05C10.58 2.22 9.5 1.5 8.28 1.5 6.46 1.5 5 2.99 5 4.65c0 .47.11.91.18 1.35H3c-1.1 0-2 .9-2 2v13c0 1.1.9 2 2 2h17c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z" />
              </svg>
            </div>
            <span className="text-[#1E3A5F] font-bold text-lg tracking-wide">TalentBridge</span>
          </Link>
          <div className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map(({ label, to }) => (
              <Link key={label} to={to} className={`text-sm font-medium transition-colors duration-150 ${label === "Companies" ? "text-[#2E86DE]" : "text-[#6B7C93] hover:text-[#2E86DE]"}`}>{label}</Link>
            ))}
          </div>
          <div className="hidden md:flex items-center gap-3">
            {isLoggedIn ? (
              <div className="relative">
                <button
                  onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                  className="flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-xl hover:bg-[#F4F6F9] border border-transparent hover:border-[#D8E2EE] transition-all duration-200"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#2E86DE] flex items-center justify-center text-white text-xs font-bold shrink-0">
                    {getInitials(user.name)}
                  </div>
                  <span className="text-sm font-semibold text-[#1E3A5F]">{user.name?.split(" ")[0]}</span>
                  <svg className={`w-4 h-4 text-[#6B7C93] transition-transform duration-200 ${profileMenuOpen ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                </button>
                {profileMenuOpen && (
                  <div className="absolute right-0 top-12 w-48 bg-white rounded-xl border border-[#D8E2EE] shadow-lg shadow-black/10 py-1 z-50">
                    <Link to="/profile" onClick={() => setProfileMenuOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#1E3A5F] hover:bg-[#F4F6F9] transition-colors">
                      <svg className="w-4 h-4 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                      View Profile
                    </Link>
                    <div className="border-t border-[#D8E2EE] my-1" />
                    <button onClick={handleLogout} className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                      Log Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/" className="text-sm font-semibold text-[#2E86DE] hover:underline px-3 py-2">Sign In</Link>
                <Link to="/register" className="text-sm font-semibold bg-[#2E86DE] text-white px-4 py-2 rounded-lg hover:bg-[#1a6cbf] transition-colors shadow-sm shadow-[#2E86DE]/30">Get Started</Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* ── Hero Header ── */}
      <div className="bg-gradient-to-br from-[#1E3A5F] via-[#16304f] to-[#0f2240] relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-72 h-72 rounded-full bg-[#2E86DE] opacity-10 pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-56 h-56 rounded-full bg-[#2E86DE] opacity-10 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-6 py-14 relative z-10">
          <p className="text-[#5BA3F5] text-xs font-semibold uppercase tracking-widest mb-2">Top Employers</p>
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-3">Explore Companies</h1>
          <p className="text-white/50 text-sm mb-8 max-w-lg">Discover world-class companies hiring right now. Research culture, ratings, and open roles before you apply.</p>

          {/* Search */}
          <div className="bg-white rounded-2xl p-2 flex items-center gap-3 max-w-xl shadow-xl shadow-black/20">
            <div className="flex items-center gap-3 flex-1 px-4 py-2">
              <svg className="w-4 h-4 text-[#6B7C93] flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input
                type="text"
                placeholder="Search companies, industries, or tags…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="flex-1 outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] bg-transparent"
              />
              {search && (
                <button onClick={() => setSearch("")} className="text-[#6B7C93] hover:text-[#1E3A5F]">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              )}
            </div>
            <button className="bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold px-5 py-3 rounded-xl transition-all duration-200 shadow-md whitespace-nowrap">
              Search
            </button>
          </div>

          {/* Quick stats */}
          <div className="flex gap-6 mt-8">
            {[["4,800+", "Companies"], ["12,000+", "Open Roles"], ["220+", "Countries"]].map(([val, label]) => (
              <div key={label}>
                <span className="text-white font-bold text-xl">{val}</span>
                <span className="text-white/40 text-xs ml-2 uppercase tracking-wider">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">

        {/* ── Industry Filter Pills ── */}
        <div className="flex gap-2 overflow-x-auto pb-1 mb-6">
          {INDUSTRIES.map((ind) => (
            <button
              key={ind}
              onClick={() => setActiveIndustry(ind)}
              className={`text-xs font-medium px-3.5 py-1.5 rounded-lg border whitespace-nowrap transition-all duration-150
                ${activeIndustry === ind
                  ? "bg-[#2E86DE] text-white border-[#2E86DE]"
                  : "bg-white text-[#6B7C93] border-[#D8E2EE] hover:border-[#2E86DE] hover:text-[#2E86DE]"
                }`}
            >
              {ind}
            </button>
          ))}
        </div>

        <div className="flex gap-7">

          {/* ── Sidebar ── */}
          <aside className="hidden lg:block w-56 flex-shrink-0 space-y-5">

            {/* Company Size */}
            <div className="bg-white rounded-2xl p-5 border border-[#D8E2EE]">
              <h3 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-4">Company Size</h3>
              <div className="space-y-1.5">
                {SIZES.map((size) => (
                  <button
                    key={size}
                    onClick={() => setActiveSize(size)}
                    className={`w-full text-left text-sm px-3 py-2 rounded-lg transition-all duration-150
                      ${activeSize === size ? "bg-[#EBF4FF] text-[#2E86DE] font-semibold" : "text-[#6B7C93] hover:bg-[#F4F6F9] hover:text-[#1E3A5F]"}`}
                  >
                    {size === "Any Size" ? size : `${size} employees`}
                  </button>
                ))}
              </div>
            </div>

            {/* Featured Toggle */}
            <div className="bg-white rounded-2xl p-5 border border-[#D8E2EE]">
              <h3 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-4">Filter</h3>
              <label className="flex items-center justify-between cursor-pointer group">
                <span className="text-sm text-[#6B7C93] group-hover:text-[#1E3A5F] transition-colors">Featured only</span>
                <div
                  onClick={() => setFeaturedOnly(!featuredOnly)}
                  className={`w-10 h-5 rounded-full relative transition-colors duration-200 cursor-pointer flex-shrink-0 ${featuredOnly ? "bg-[#2E86DE]" : "bg-[#D8E2EE]"}`}
                >
                  <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all duration-200 ${featuredOnly ? "left-5" : "left-0.5"}`} />
                </div>
              </label>
            </div>

            {/* Clear */}
            {(activeIndustry !== "All" || activeSize !== "Any Size" || featuredOnly) && (
              <button
                onClick={() => { setActiveIndustry("All"); setActiveSize("Any Size"); setFeaturedOnly(false); }}
                className="w-full text-sm text-[#6B7C93] hover:text-red-500 border border-[#D8E2EE] hover:border-red-300 py-2.5 rounded-xl transition-all duration-150"
              >
                ✕ Clear Filters
              </button>
            )}
          </aside>

          {/* ── Main Grid ── */}
          <div className="flex-1 min-w-0">

            {/* Toolbar */}
            <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
              <p className="text-sm text-[#6B7C93]">
                Showing <span className="font-semibold text-[#1E3A5F]">{sorted.length}</span> companies
              </p>
              <div className="flex items-center gap-3">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="text-sm text-[#6B7C93] border border-[#D8E2EE] rounded-lg px-3 py-2 outline-none bg-white hover:border-[#2E86DE] transition-colors cursor-pointer"
                >
                  {["Most Jobs", "Newest"].map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>

            {/* Featured Row */}
            {!featuredOnly && activeIndustry === "All" && search === "" && (
              <div className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider">⭐ Featured Companies</span>
                  <div className="flex-1 h-px bg-[#D8E2EE]" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {companies.filter((c) => c.featured).map((company) => (
                    <Link
                      key={company.id}
                      to={`/companies/${company.id}`}
                      className="bg-white rounded-2xl border border-[#D8E2EE] hover:border-[#2E86DE]/40 hover:shadow-lg hover:shadow-[#2E86DE]/10 hover:-translate-y-1 transition-all duration-200 p-5 flex flex-col items-center text-center group"
                    >
                      <div className={`w-14 h-14 ${company.logoColor} rounded-2xl flex items-center justify-center text-white font-bold text-2xl shadow-md mb-3`}>
                        {company.logo}
                      </div>
                      <h3 className="font-bold text-[#1E3A5F] text-sm group-hover:text-[#2E86DE] transition-colors">{company.name}</h3>
                      <p className="text-[#6B7C93] text-xs mt-0.5 mb-3">{company.industry}</p>
                      <span className="text-xs font-semibold text-[#2E86DE] bg-[#EBF4FF] px-3 py-1 rounded-full">{company.openJobs} open roles</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* All Companies Section header */}
            {!featuredOnly && activeIndustry === "All" && search === "" && (
              <div className="flex items-center gap-2 mb-4">
                <span className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider">All Companies</span>
                <div className="flex-1 h-px bg-[#D8E2EE]" />
              </div>
            )}

            {/* Company Cards Grid */}
            {sorted.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {sorted.map((company) => (
                  <CompanyCard key={company.id} company={company} />
                ))}
              </div>
            ) : (
              <div className="text-center py-24 bg-white rounded-2xl border border-[#D8E2EE]">
                <div className="text-5xl mb-4">🏢</div>
                <h3 className="text-lg font-bold text-[#1E3A5F] mb-2">No companies found</h3>
                <p className="text-[#6B7C93] text-sm mb-5">Try adjusting your filters or search terms.</p>
                <button
                  onClick={() => dispatch(resetCompaniesFilters())}
                  className="text-sm font-semibold text-[#2E86DE] border border-[#2E86DE] px-5 py-2.5 rounded-xl hover:bg-[#EBF4FF] transition-colors"
                >
                  Reset All Filters
                </button>
              </div>
            )}

            {/* Pagination */}
            {sorted.length > 0 && (
              <div className="flex justify-center items-center gap-2 mt-10">
                <button className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] transition-all">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
                </button>
                {[1, 2, 3].map((p) => (
                  <button key={p} className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${p === 1 ? "bg-[#2E86DE] text-white shadow-md shadow-[#2E86DE]/30" : "border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE]"}`}>{p}</button>
                ))}
                <button className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] transition-all">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── CTA Banner ── */}
      <div className="max-w-7xl mx-auto px-6 pb-16 mt-4">
        <div className="bg-gradient-to-br from-[#1E3A5F] to-[#0f2240] rounded-3xl p-10 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-[#2E86DE] opacity-10 translate-x-1/4 -translate-y-1/4 pointer-events-none" />
          <div className="relative z-10">
            <h2 className="text-2xl font-bold text-white mb-2">Are you hiring?</h2>
            <p className="text-white/50 text-sm max-w-sm">Post your jobs on TalentBridge and reach thousands of qualified candidates within 24 hours.</p>
          </div>
          <div className="flex gap-3 relative z-10 flex-shrink-0">
            <a href="#" className="bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold px-6 py-3 rounded-xl transition-all duration-200 hover:-translate-y-0.5 shadow-lg shadow-[#2E86DE]/30 whitespace-nowrap">
              Post a Job
            </a>
            <a href="#" className="bg-white/10 hover:bg-white/20 text-white text-sm font-semibold px-6 py-3 rounded-xl transition-all border border-white/20 whitespace-nowrap">
              Learn More
            </a>
          </div>
        </div>
      </div>

      {/* ── Footer ── */}
      <footer className="border-t border-[#D8E2EE] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-[#2E86DE] rounded-md flex items-center justify-center">
              <svg className="w-3 h-3 fill-white" viewBox="0 0 24 24">
                <path d="M20 6h-2.18c.07-.44.18-.88.18-1.35C18 2.99 16.54 1.5 14.72 1.5c-1.22 0-2.3.72-2.97 1.8L12 4.35l-.75-1.05C10.58 2.22 9.5 1.5 8.28 1.5 6.46 1.5 5 2.99 5 4.65c0 .47.11.91.18 1.35H3c-1.1 0-2 .9-2 2v13c0 1.1.9 2 2 2h17c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z" />
              </svg>
            </div>
            <span className="text-[#1E3A5F] font-bold text-sm">TalentBridge</span>
          </div>
          <p className="text-xs text-[#6B7C93]">© 2026 TalentBridge. All rights reserved.</p>
          <div className="flex gap-4">
            {["Privacy", "Terms", "Cookies"].map((item) => (
              <a key={item} href="#" className="text-xs text-[#6B7C93] hover:text-[#2E86DE] transition-colors">{item}</a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Companies;
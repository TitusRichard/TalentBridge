import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
  setJobsSearch, setJobsLocationFilter, setJobsActiveCategory,
  setJobsActiveTypes, setJobsSortBy, resetJobsFilters,
} from "../store/slices/userSlice";
import { getAllJobsAPI } from "../services/allAPIs";

const NAV_LINKS = [
  { label: "Find Jobs",   to: "/jobs" },
  { label: "Companies",   to: "/companies" },
  { label: "Salary Guide", to: "/salary" },
  { label: "Resources",   to: "/resources" },
];

// Experience levels matching backend enum
const CATEGORIES = ["All", "Entry", "Mid", "Senior", "Director"];
const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Internship", "Temporary"];

const LOGO_COLORS = [
  "bg-[#635BFF]", "bg-[#FF5A5F]", "bg-[#0ea5e9]", "bg-[#14B8A6]",
  "bg-[#F24E1E]", "bg-[#5E6AD2]", "bg-[#FF6B35]", "bg-[#168EEA]",
  "bg-[#625DF5]", "bg-[#2E86DE]", "bg-[#9333ea]", "bg-[#059669]",
];

function timeAgo(dateStr) {
  if (!dateStr) return "Recently";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function mapJob(job, index) {
  const colorIndex = ((job.company?.charCodeAt(0) || 65) + index) % LOGO_COLORS.length;
  return {
    id: job._id,
    title: job.title,
    company: job.company,
    location: job.location,
    type: job.jobType,
    salary: job.salary || "Not specified",
    logo: (job.company || "?")[0].toUpperCase(),
    logoColor: LOGO_COLORS[colorIndex],
    tags: Array.isArray(job.skills) ? job.skills.slice(0, 4) : [],
    posted: timeAgo(job.postedAt),
    experienceLevel: job.experienceLevel,
    featured: false,
  };
}

const FilterChip = ({ label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-all duration-150 whitespace-nowrap
      ${active
        ? "bg-[#2E86DE] text-white border-[#2E86DE]"
        : "bg-white text-[#6B7C93] border-[#D8E2EE] hover:border-[#2E86DE] hover:text-[#2E86DE]"
      }`}
  >
    {label}
  </button>
);

const JobCard = ({ job, view, onClick }) => (
  <div
    onClick={onClick}
    className={`bg-white border border-[#D8E2EE] hover:border-[#2E86DE]/40 hover:shadow-lg hover:shadow-[#2E86DE]/10 hover:-translate-y-0.5 transition-all duration-200 rounded-2xl group cursor-pointer
      ${view === "list" ? "flex items-center gap-5 p-5" : "p-6"}`}
  >
    {/* Featured badge */}
    {job.featured && (
      <span className={`${view === "list" ? "hidden" : ""} inline-block text-[10px] font-bold uppercase tracking-widest text-[#2E86DE] bg-[#EBF4FF] px-2.5 py-0.5 rounded-full mb-3`}>
        ⭐ Featured
      </span>
    )}

    <div className={view === "list" ? "flex items-center gap-4 flex-1 min-w-0" : ""}>
      {/* Logo */}
      <div className={`${job.logoColor} rounded-xl flex items-center justify-center text-white font-bold shadow-sm flex-shrink-0
        ${view === "list" ? "w-11 h-11 text-base" : "w-12 h-12 text-lg mb-4"}`}>
        {job.logo}
      </div>

      <div className={view === "list" ? "min-w-0 flex-1" : ""}>
        <div className={view === "list" ? "flex items-center gap-2 flex-wrap" : ""}>
          <h3 className="font-semibold text-[#1E3A5F] text-sm group-hover:text-[#2E86DE] transition-colors truncate">{job.title}</h3>
          {job.featured && view === "list" && (
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#2E86DE] bg-[#EBF4FF] px-2 py-0.5 rounded-full">Featured</span>
          )}
        </div>
        <p className="text-[#6B7C93] text-xs mt-0.5">{job.company}</p>

        {/* Tags — grid only below title */}
        {view === "grid" && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {job.tags.map((tag) => (
              <span key={tag} className="text-xs bg-[#F4F6F9] text-[#6B7C93] px-2.5 py-0.5 rounded-full">{tag}</span>
            ))}
          </div>
        )}
      </div>
    </div>

    {/* Meta row */}
    <div className={`flex flex-wrap items-center gap-3 ${view === "list" ? "flex-shrink-0" : "mt-4 pt-4 border-t border-[#F4F6F9] justify-between"}`}>
      {view === "list" && (
        <div className="flex flex-wrap gap-1.5">
          {job.tags.map((tag) => (
            <span key={tag} className="text-xs bg-[#F4F6F9] text-[#6B7C93] px-2.5 py-0.5 rounded-full">{tag}</span>
          ))}
        </div>
      )}

      <span className="flex items-center gap-1 text-xs text-[#6B7C93]">
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
        </svg>
        {job.location}
      </span>

      <span className="text-xs bg-[#EBF4FF] text-[#2E86DE] px-2.5 py-0.5 rounded-full font-medium">{job.type}</span>

      <span className="text-sm font-bold text-[#1E3A5F]">{job.salary}</span>

      <span className="text-xs text-[#6B7C93]">{job.posted}</span>
    </div>
    </div>
);

const Jobs = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const user = JSON.parse(sessionStorage.getItem("user") || "null");
  const isLoggedIn = !!user;
  const getInitials = (name = "") => name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "U";
  const handleLogout = () => { sessionStorage.removeItem("token"); sessionStorage.removeItem("user"); navigate("/"); };

  const dispatch = useDispatch();
  const search         = useSelector((s) => s.user.jobsSearch);
  const locationFilter = useSelector((s) => s.user.jobsLocationFilter);
  const activeCategory = useSelector((s) => s.user.jobsActiveCategory);
  const activeTypes    = useSelector((s) => s.user.jobsActiveTypes);
  const sortBy         = useSelector((s) => s.user.jobsSortBy);
  const setSearch         = (v) => dispatch(setJobsSearch(v));
  const setLocationFilter = (v) => dispatch(setJobsLocationFilter(v));
  const setActiveCategory = (v) => dispatch(setJobsActiveCategory(v));
  const setActiveTypes    = (v) => dispatch(setJobsActiveTypes(v));
  const setSortBy         = (v) => dispatch(setJobsSortBy(v));
  const [view, setView] = useState("grid");
  const [filtersOpen, setFiltersOpen] = useState(false);

  // API state
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const doFetch = async (keyword = search, location = locationFilter, expLevel = activeCategory) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (keyword.trim()) params.set("keyword", keyword.trim());
      if (location.trim()) params.set("location", location.trim());
      if (expLevel !== "All") params.set("experienceLevel", expLevel);

      const res = await getAllJobsAPI(params.toString());
      if (res.status === 200) {
        setJobs((res.data.jobs || []).map(mapJob));
      } else {
        setError("Failed to load jobs. Please try again.");
      }
    } catch {
      setError("Failed to load jobs. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch on mount — respect ?category= query param coming from Home page
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const cat = params.get("category") || "";
    if (cat) {
      dispatch(setJobsSearch(cat));
      doFetch(cat, "", "All");
    } else {
      doFetch("", "", "All");
    }
  }, []);

  const toggleType = (type) => {
    const next = activeTypes.includes(type)
      ? activeTypes.filter((t) => t !== type)
      : [...activeTypes, type];
    setActiveTypes(next);
  };

  const handleCategoryChange = (cat) => {
    setActiveCategory(cat);
    doFetch(search, locationFilter, cat);
  };

  const handleSearch = () => doFetch(search, locationFilter, activeCategory);

  // Client-side filter by job type on top of server results
  const filtered = jobs.filter((job) => {
    const matchType = activeTypes.length === 0 || activeTypes.includes(job.type);
    return matchType;
  });

  // Sorting
  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === "Newest") return 0; // already sorted by server
    return 0;
  });

  // Pagination
  const JOBS_PER_PAGE = 9;
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(sorted.length / JOBS_PER_PAGE));
  // Reset to page 1 whenever the filtered/sorted list changes
  useEffect(() => { setCurrentPage(1); }, [sorted.length, search, locationFilter, activeCategory, activeTypes.join()]);
  const paginated = sorted.slice((currentPage - 1) * JOBS_PER_PAGE, currentPage * JOBS_PER_PAGE);

  const goToPage = (p) => {
    if (p < 1 || p > totalPages) return;
    setCurrentPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Build page number array with ellipsis
  const buildPages = () => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const pages = [];
    pages.push(1);
    if (currentPage > 3) pages.push("...");
    for (let p = Math.max(2, currentPage - 1); p <= Math.min(totalPages - 1, currentPage + 1); p++) pages.push(p);
    if (currentPage < totalPages - 2) pages.push("...");
    pages.push(totalPages);
    return pages;
  };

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
              <Link key={label} to={to} className={`text-sm font-medium transition-colors duration-150 ${label === "Find Jobs" ? "text-[#2E86DE]" : "text-[#6B7C93] hover:text-[#2E86DE]"}`}>{label}</Link>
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

      {/* ── Page Header ── */}
      <div className="bg-gradient-to-br from-[#1E3A5F] via-[#16304f] to-[#0f2240] relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-[#2E86DE] opacity-10 pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-48 h-48 rounded-full bg-[#2E86DE] opacity-10 pointer-events-none" />
        <div className="max-w-7xl mx-auto px-6 py-12 relative z-10">
          <p className="text-[#5BA3F5] text-xs font-semibold uppercase tracking-widest mb-2">Explore Opportunities</p>
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-6">Browse All Jobs</h1>

          {/* Search bar */}
          <div className="bg-white rounded-2xl p-2 flex flex-col md:flex-row gap-2 max-w-3xl shadow-xl shadow-black/20">
            <div className="flex items-center gap-3 flex-1 px-4 py-2">
              <svg className="w-4 h-4 text-[#6B7C93] flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input
                type="text"
                placeholder="Job title, skill, or company…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className="flex-1 outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] bg-transparent"
              />
              {search && (
                <button onClick={() => setSearch("")} className="text-[#6B7C93] hover:text-[#1E3A5F]">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              )}
            </div>
            <div className="w-px bg-[#D8E2EE] hidden md:block self-stretch my-1" />
            <div className="flex items-center gap-3 flex-1 px-4 py-2">
              <svg className="w-4 h-4 text-[#6B7C93] flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
              </svg>
              <input
                type="text"
                placeholder="City, state, or Remote…"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className="flex-1 outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] bg-transparent"
              />
            </div>
            <button
              onClick={handleSearch}
              className="bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold px-6 py-3 rounded-xl transition-all duration-200 shadow-md"
            >
              {loading ? "Searching…" : "Search"}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* ── Category Pills ── */}
        <div className="flex gap-2 overflow-x-auto pb-1 mb-6 scrollbar-hide">
          {CATEGORIES.map((cat) => (
            <FilterChip key={cat} label={cat === "All" ? "All Levels" : cat + " Level"} active={activeCategory === cat} onClick={() => handleCategoryChange(cat)} />
          ))}
        </div>

        <div className="flex gap-7">

          {/* ── Sidebar Filters ── */}
          <aside className="hidden lg:block w-60 flex-shrink-0 space-y-6">

            {/* Job Type */}
            <div className="bg-white rounded-2xl p-5 border border-[#D8E2EE]">
              <h3 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-4">Job Type</h3>
              <div className="space-y-2.5">
                {JOB_TYPES.map((type) => (
                  <label key={type} className="flex items-center gap-2.5 cursor-pointer group">
                    <div
                      onClick={() => toggleType(type)}
                      className={`w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all duration-150 cursor-pointer
                        ${activeTypes.includes(type) ? "bg-[#2E86DE] border-[#2E86DE]" : "border-[#D8E2EE] group-hover:border-[#2E86DE]"}`}
                    >
                      {activeTypes.includes(type) && (
                        <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12"/>
                        </svg>
                      )}
                    </div>
                    <span className="text-sm text-[#6B7C93] group-hover:text-[#1E3A5F] transition-colors">{type}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Clear Filters */}
            {(activeTypes.length > 0 || activeCategory !== "All") && (
              <button
                onClick={() => { setActiveTypes([]); handleCategoryChange("All"); }}
                className="w-full text-sm text-[#6B7C93] hover:text-red-500 border border-[#D8E2EE] hover:border-red-300 py-2.5 rounded-xl transition-all duration-150"
              >
                ✕ Clear All Filters
              </button>
            )}
          </aside>

          {/* ── Main Content ── */}
          <div className="flex-1 min-w-0">

            {/* Toolbar */}
            <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
              <p className="text-sm text-[#6B7C93]">
                {loading ? "Loading jobs…" : (
                  <>Showing <span className="font-semibold text-[#1E3A5F]">{sorted.length}</span> of <span className="font-semibold text-[#1E3A5F]">{jobs.length}</span> jobs</>
                )}
              </p>
              <div className="flex items-center gap-3">
                {/* Mobile filter toggle */}
                <button
                  onClick={() => setFiltersOpen(!filtersOpen)}
                  className="lg:hidden flex items-center gap-1.5 text-sm font-medium text-[#6B7C93] border border-[#D8E2EE] px-3 py-2 rounded-lg hover:border-[#2E86DE] hover:text-[#2E86DE] transition-all"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="4" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="11" y1="18" x2="13" y2="18"/>
                  </svg>
                  Filters
                </button>

                {/* Sort */}
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="text-sm text-[#6B7C93] border border-[#D8E2EE] rounded-lg px-3 py-2 outline-none bg-white hover:border-[#2E86DE] transition-colors cursor-pointer"
                >
                  {["Newest", "Salary: High–Low", "Most Relevant"].map((s) => <option key={s}>{s}</option>)}
                </select>

                {/* View Toggle */}
                <div className="flex border border-[#D8E2EE] rounded-lg overflow-hidden">
                  <button
                    onClick={() => setView("grid")}
                    className={`p-2 transition-colors ${view === "grid" ? "bg-[#2E86DE] text-white" : "bg-white text-[#6B7C93] hover:bg-[#F4F6F9]"}`}
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
                    </svg>
                  </button>
                  <button
                    onClick={() => setView("list")}
                    className={`p-2 transition-colors ${view === "list" ? "bg-[#2E86DE] text-white" : "bg-white text-[#6B7C93] hover:bg-[#F4F6F9]"}`}
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            {/* Mobile Filters Panel */}
            {filtersOpen && (
              <div className="lg:hidden bg-white rounded-2xl border border-[#D8E2EE] p-5 mb-5 space-y-5">
                <div>
                  <h3 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-3">Job Type</h3>
                  <div className="flex flex-wrap gap-2">
                    {JOB_TYPES.map((type) => (
                      <FilterChip key={type} label={type} active={activeTypes.includes(type)} onClick={() => toggleType(type)} />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Job Cards */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-[#D8E2EE]">
                <div className="w-10 h-10 border-4 border-[#2E86DE] border-t-transparent rounded-full animate-spin mb-4" />
                <p className="text-sm text-[#6B7C93]">Loading jobs…</p>
              </div>
            ) : error ? (
              <div className="text-center py-24 bg-white rounded-2xl border border-[#D8E2EE]">
                <div className="text-5xl mb-4">⚠️</div>
                <h3 className="text-lg font-bold text-[#1E3A5F] mb-2">Something went wrong</h3>
                <p className="text-[#6B7C93] text-sm mb-5">{error}</p>
                <button
                  onClick={() => doFetch("" , "", "All")}
                  className="text-sm font-semibold text-[#2E86DE] border border-[#2E86DE] px-5 py-2.5 rounded-xl hover:bg-[#EBF4FF] transition-colors"
                >
                  Try Again
                </button>
              </div>
            ) : sorted.length > 0 ? (
              <div className={view === "grid" ? "grid grid-cols-1 sm:grid-cols-2 gap-4" : "flex flex-col gap-3"}>
                {paginated.map((job) => (
                  <JobCard key={job.id} job={job} view={view} onClick={() => navigate(`/jobs/${job.id}`)} />
                ))}
              </div>
            ) : (
              <div className="text-center py-24 bg-white rounded-2xl border border-[#D8E2EE]">
                <div className="text-5xl mb-4">🔍</div>
                <h3 className="text-lg font-bold text-[#1E3A5F] mb-2">No jobs found</h3>
                <p className="text-[#6B7C93] text-sm mb-5">Try adjusting your filters or search terms.</p>
                <button
                  onClick={() => { dispatch(resetJobsFilters()); doFetch("", "", "All"); }}
                  className="text-sm font-semibold text-[#2E86DE] border border-[#2E86DE] px-5 py-2.5 rounded-xl hover:bg-[#EBF4FF] transition-colors"
                >
                  Reset All Filters
                </button>
              </div>
            )}

            {/* Pagination — only shown when there's more than one page */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-10">
                {/* Prev */}
                <button
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-[#D8E2EE] disabled:hover:text-[#6B7C93]">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
                </button>

                {/* Page numbers with ellipsis */}
                {buildPages().map((p, i) =>
                  p === "..." ? (
                    <span key={`ellipsis-${i}`} className="w-9 h-9 flex items-center justify-center text-[#6B7C93] text-sm select-none">…</span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => goToPage(p)}
                      className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${
                        p === currentPage
                          ? "bg-[#2E86DE] text-white shadow-md shadow-[#2E86DE]/30"
                          : "border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE]"
                      }`}>
                      {p}
                    </button>
                  )
                )}

                {/* Next */}
                <button
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#D8E2EE] text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-[#D8E2EE] disabled:hover:text-[#6B7C93]">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Footer ── */}
      <footer className="border-t border-[#D8E2EE] bg-white mt-16">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col md:flex-row items-center justify-between gap-3">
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

export default Jobs;
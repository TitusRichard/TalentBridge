import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getCompanyByIdAPI } from "../services/allAPIs";

const NAV_LINKS = [
  { label: "Find Jobs",    to: "/jobs" },
  { label: "Companies",   to: "/companies" },
  { label: "Salary Guide", to: "/salary" },
  { label: "Resources",   to: "/resources" },
];

const LOGO_COLORS = [
  "bg-[#635BFF]", "bg-[#FF5A5F]", "bg-[#0ea5e9]", "bg-[#14B8A6]",
  "bg-[#F24E1E]", "bg-[#5E6AD2]", "bg-[#FF6B35]", "bg-[#168EEA]",
  "bg-[#625DF5]", "bg-[#2E86DE]", "bg-[#9333ea]", "bg-[#059669]",
];

function timeAgo(dateStr) {
  if (!dateStr) return "";
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 2592000) return `${Math.floor(diff / 86400)}d ago`;
  return `${Math.floor(diff / 2592000)}mo ago`;
}

const CompanyDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const user = JSON.parse(sessionStorage.getItem("user") || "null");
  const isLoggedIn = !!user;
  const getInitials = (name = "") =>
    name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "U";
  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/");
  };

  const [company, setCompany] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    getCompanyByIdAPI(id)
      .then((res) => {
        if (res.status === 200) {
          setCompany(res.data.company);
          setJobs(res.data.jobs || []);
        } else {
          setError("Company not found.");
        }
      })
      .catch(() => setError("Failed to load company details."))
      .finally(() => setLoading(false));
  }, [id]);

  const logoColor = company
    ? LOGO_COLORS[(company.name?.charCodeAt(0) || 65) % LOGO_COLORS.length]
    : "bg-[#2E86DE]";
  const logoLetter = company?.name
    ? company.name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)
    : "C";

  // ── Loading ──────────────────────────────────────────────────────
  if (loading) return (
    <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-[#2E86DE] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-[#6B7C93] text-sm">Loading company…</p>
      </div>
    </div>
  );

  // ── Error ─────────────────────────────────────────────────────────
  if (error) return (
    <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center">
      <div className="text-center">
        <div className="text-5xl mb-4">🏢</div>
        <h2 className="text-xl font-bold text-[#1E3A5F] mb-2">{error}</h2>
        <Link to="/companies" className="text-sm font-semibold text-[#2E86DE] border border-[#2E86DE] px-5 py-2.5 rounded-xl hover:bg-[#EBF4FF] transition-colors">
          ← Back to Companies
        </Link>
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

      {/* ── Hero Banner ── */}
      <div className="bg-gradient-to-br from-[#1E3A5F] via-[#16304f] to-[#0f2240] relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-80 h-80 rounded-full bg-[#2E86DE] opacity-10 pointer-events-none" />
        <div className="absolute -bottom-12 left-1/3 w-60 h-60 rounded-full bg-[#2E86DE] opacity-10 pointer-events-none" />
        <div className="max-w-7xl mx-auto px-6 py-12 relative z-10">
          {/* Breadcrumb */}
          <Link to="/companies" className="inline-flex items-center gap-1.5 text-white/50 text-xs mb-6 hover:text-white/80 transition-colors">
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            Back to Companies
          </Link>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            {/* Logo */}
            <div className={`w-20 h-20 ${logoColor} rounded-2xl flex items-center justify-center text-white font-bold text-3xl shadow-lg flex-shrink-0`}>
              {logoLetter}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="text-2xl md:text-3xl font-bold text-white">{company.name}</h1>
                {company.featured && (
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#2E86DE] bg-[#2E86DE]/20 border border-[#2E86DE]/40 px-2.5 py-0.5 rounded-full">
                    Featured
                  </span>
                )}
              </div>
              <p className="text-white/60 text-sm mb-4">{company.industry} · {company.location}</p>

              {/* Quick stats */}
              <div className="flex flex-wrap gap-5">
                <div className="text-center">
                  <div className="text-xl font-bold text-white">{company.openJobs}</div>
                  <div className="text-white/50 text-xs">Open Jobs</div>
                </div>
                {company.size && company.size !== "—" && (
                  <div className="text-center">
                    <div className="text-xl font-bold text-white">{company.size}</div>
                    <div className="text-white/50 text-xs">Employees</div>
                  </div>
                )}
                {company.founded && (
                  <div className="text-center">
                    <div className="text-xl font-bold text-white">{company.founded}</div>
                    <div className="text-white/50 text-xs">Founded</div>
                  </div>
                )}
                <div className="text-center">
                  <div className="text-xl font-bold text-white capitalize">{company.status || "Active"}</div>
                  <div className="text-white/50 text-xs">Status</div>
                </div>
              </div>
            </div>

            {/* Website button */}
            {company.website && (
              <a
                href={company.website.startsWith("http") ? company.website : `https://${company.website}`}
                target="_blank"
                rel="noreferrer"
                className="flex-shrink-0 flex items-center gap-2 bg-white/10 border border-white/20 text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-white/20 transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                </svg>
                Visit Website
              </a>
            )}
          </div>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="max-w-7xl mx-auto px-6 py-10">
        <div className="flex flex-col lg:flex-row gap-8">

          {/* ── Left: Jobs ── */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-bold text-[#1E3A5F]">Open Positions <span className="text-[#6B7C93] font-normal text-sm">({jobs.length})</span></h2>
            </div>

            {jobs.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#D8E2EE] p-14 text-center">
                <div className="text-5xl mb-4">📋</div>
                <h3 className="font-bold text-[#1E3A5F] mb-2">No open positions right now</h3>
                <p className="text-[#6B7C93] text-sm mb-5">Check back later or browse other companies.</p>
                <Link to="/jobs" className="text-sm font-semibold text-[#2E86DE] border border-[#2E86DE] px-5 py-2.5 rounded-xl hover:bg-[#EBF4FF] transition-colors inline-block">
                  Browse All Jobs
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {jobs.map((job) => (
                  <Link
                    key={job.id}
                    to={`/jobs/${job.id}`}
                    className="bg-white rounded-2xl border border-[#D8E2EE] p-6 hover:border-[#2E86DE]/40 hover:shadow-md hover:shadow-[#2E86DE]/10 hover:-translate-y-0.5 transition-all duration-200 group block"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-[#1E3A5F] text-sm group-hover:text-[#2E86DE] transition-colors mb-1.5">
                          {job.title}
                        </h3>

                        <div className="flex flex-wrap gap-3 text-xs text-[#6B7C93] mb-3">
                          {job.location && (
                            <span className="flex items-center gap-1">
                              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                              </svg>
                              {job.location}
                            </span>
                          )}
                          {job.jobType && (
                            <span className="flex items-center gap-1">
                              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                              </svg>
                              {job.jobType}
                            </span>
                          )}
                          {job.experienceLevel && (
                            <span className="flex items-center gap-1">
                              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>
                              </svg>
                              {job.experienceLevel}
                            </span>
                          )}
                          {job.postedAt && (
                            <span className="text-[#aab8cb]">{timeAgo(job.postedAt)}</span>
                          )}
                        </div>

                        {/* Skills */}
                        <div className="flex flex-wrap gap-1.5">
                          {(job.skills || []).slice(0, 5).map((s) => (
                            <span key={s} className="text-xs bg-[#F4F6F9] text-[#6B7C93] px-2.5 py-0.5 rounded-full">{s}</span>
                          ))}
                          {(job.skills || []).length > 5 && (
                            <span className="text-xs text-[#aab8cb]">+{job.skills.length - 5}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2 flex-shrink-0">
                        {job.salary && (
                          <span className="text-xs font-semibold text-[#2E86DE] bg-[#EBF4FF] px-2.5 py-1 rounded-lg whitespace-nowrap">{job.salary}</span>
                        )}
                        <svg className="w-4 h-4 text-[#6B7C93] group-hover:text-[#2E86DE] transition-colors mt-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
                        </svg>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* ── Right Sidebar ── */}
          <aside className="lg:w-72 flex-shrink-0 space-y-5">

            {/* About */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-6">
              <h3 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-4">About {company.name}</h3>
              {company.description ? (
                <p className="text-[#6B7C93] text-sm leading-relaxed">{company.description}</p>
              ) : (
                <p className="text-[#aab8cb] text-sm italic">No description available.</p>
              )}
            </div>

            {/* Company Info */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-6">
              <h3 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-4">Company Info</h3>
              <div className="space-y-3.5">
                <InfoRow icon={
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                } label="Location" value={company.location !== "—" ? company.location : "Not specified"} />
                <InfoRow icon={
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
                } label="Industry" value={company.industry} />
                {company.size && company.size !== "—" && (
                  <InfoRow icon={
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                  } label="Company Size" value={`${company.size} employees`} />
                )}
                {company.founded && (
                  <InfoRow icon={
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  } label="Founded" value={company.founded} />
                )}
                {company.website && (
                  <InfoRow icon={
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                  } label="Website" value={
                    <a href={company.website.startsWith("http") ? company.website : `https://${company.website}`} target="_blank" rel="noreferrer" className="text-[#2E86DE] hover:underline truncate block max-w-[160px]">
                      {company.website.replace(/^https?:\/\//, "")}
                    </a>
                  } />
                )}
              </div>
            </div>

            {/* Top Skills */}
            {company.tags && company.tags.length > 0 && (
              <div className="bg-white rounded-2xl border border-[#D8E2EE] p-6">
                <h3 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-4">Top Skills Hired</h3>
                <div className="flex flex-wrap gap-2">
                  {company.tags.map((tag) => (
                    <span key={tag} className="text-xs font-medium bg-[#EBF4FF] text-[#2E86DE] px-3 py-1 rounded-full">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* CTA */}
            <div className="bg-gradient-to-br from-[#2E86DE] to-[#1a6cbf] rounded-2xl p-6 text-white">
              <h3 className="font-bold text-sm mb-1">Interested in {company.name}?</h3>
              <p className="text-white/70 text-xs mb-4 leading-relaxed">Browse all {jobs.length} open role{jobs.length !== 1 ? "s" : ""} and apply directly.</p>
              <Link to="/jobs" className="block w-full text-center text-xs font-bold bg-white text-[#2E86DE] px-4 py-2.5 rounded-xl hover:bg-[#EBF4FF] transition-colors">
                Browse All Jobs
              </Link>
            </div>

          </aside>
        </div>
      </div>

    </div>
  );
};

// ── Small helper ──────────────────────────────────────────────────
const InfoRow = ({ icon, label, value }) => (
  <div className="flex items-start gap-3">
    <div className="text-[#6B7C93] mt-0.5 flex-shrink-0">{icon}</div>
    <div className="min-w-0">
      <div className="text-[10px] uppercase tracking-wider text-[#aab8cb] font-semibold mb-0.5">{label}</div>
      <div className="text-[#1E3A5F] text-sm font-medium">{value}</div>
    </div>
  </div>
);

export default CompanyDetails;

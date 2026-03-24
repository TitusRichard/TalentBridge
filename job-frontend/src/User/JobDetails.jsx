import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getJobByIdAPI } from "../services/allAPIs";

const NAV_LINKS = [
  { label: "Find Jobs",    to: "/jobs" },
  { label: "Companies",   to: "/companies" },
  { label: "Salary Guide", to: "/salary" },
  { label: "Resources",   to: "/resources" },
];

const LOGO_COLORS = [
  "bg-[#2E86DE]","bg-[#1E3A5F]","bg-[#27AE60]","bg-[#E74C3C]",
  "bg-[#8E44AD]","bg-[#F39C12]","bg-[#16A085]","bg-[#D35400]",
  "bg-[#2980B9]","bg-[#C0392B]","bg-[#1ABC9C]","bg-[#7D3C98]",
];

function timeAgo(dateStr) {
  if (!dateStr) return "";
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 2592000) return `${Math.floor(diff / 86400)}d ago`;
  return `${Math.floor(diff / 2592000)}mo ago`;
}

function formatDeadline(dateStr) {
  if (!dateStr) return null;
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });
}

const JobDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const user = JSON.parse(sessionStorage.getItem("user") || "null");
  const isLoggedIn = !!user;
  const getInitials = (name = "") =>
    name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "U";
  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/");
  };

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchJob = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getJobByIdAPI(id);
        if (res.status === 200) {
          setJob(res.data.job || res.data);
        } else {
          setError("Job not found.");
        }
      } catch {
        setError("Failed to load job details.");
      } finally {
        setLoading(false);
      }
    };
    fetchJob();
  }, [id]);

  const logoColor =
    job ? LOGO_COLORS[(job.company?.charCodeAt(0) || 65) % LOGO_COLORS.length] : "bg-[#2E86DE]";
  const logoText = job?.company
    ? job.company.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)
    : "??";

  return (
    <div className="min-h-screen bg-[#F4F6F9] font-sans">
      {/* ── NAV ── */}
      <nav className="bg-white border-b border-[#D8E2EE] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link to="/home" className="flex items-center gap-2 flex-shrink-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#2E86DE] to-[#1E3A5F] flex items-center justify-center">
              <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                <path d="M20 6h-2.18c.07-.44.18-.88.18-1.38C18 2.08 15.92 0 13.38 0c-1.38 0-2.59.56-3.5 1.47L8 3l-1.88-1.53C5.21.56 4 0 2.62 0 .08 0-2 2.08-2 4.62c0 .5.11.94.18 1.38H-2c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h22c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z"/>
              </svg>
            </div>
            <span className="text-lg font-bold text-[#1E3A5F]">TalentBridge</span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-6">
            {NAV_LINKS.map(({ label, to }) => (
              <Link
                key={label}
                to={to}
                className={`text-sm font-medium transition-colors ${
                  label === "Find Jobs" ? "text-[#2E86DE]" : "text-[#6B7C93] hover:text-[#1E3A5F]"
                }`}
              >
                {label}
              </Link>
            ))}
          </div>

          {/* Auth */}
          <div className="hidden md:flex items-center gap-3">
            {isLoggedIn ? (
              <div className="relative">
                <button
                  onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#D8E2EE] hover:border-[#2E86DE] hover:bg-[#EBF4FF] transition-all"
                >
                  <div className="w-7 h-7 rounded-lg bg-[#2E86DE] flex items-center justify-center text-white text-xs font-bold">
                    {getInitials(user?.fullName || user?.name || "")}
                  </div>
                  <span className="text-sm font-medium text-[#1E3A5F]">{user?.fullName || user?.name || "User"}</span>
                  <svg className="w-3.5 h-3.5 text-[#6B7C93]" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd"/>
                  </svg>
                </button>
                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-44 bg-white border border-[#D8E2EE] rounded-xl shadow-lg py-1 z-50">
                    <Link to="/profile" className="block px-4 py-2 text-sm text-[#1E3A5F] hover:bg-[#F4F6F9]" onClick={() => setProfileMenuOpen(false)}>My Profile</Link>
                    <hr className="my-1 border-[#D8E2EE]" />
                    <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50">Log Out</button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/" className="text-sm font-semibold text-[#6B7C93] hover:text-[#1E3A5F] px-4 py-2 rounded-xl border border-[#D8E2EE] hover:border-[#1E3A5F] transition-all">Sign In</Link>
                <Link to="/register" className="text-sm font-semibold text-white bg-[#2E86DE] hover:bg-[#1a6cbf] px-4 py-2 rounded-xl transition-all">Get Started</Link>
              </>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button className="md:hidden text-[#1E3A5F]" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              {mobileMenuOpen
                ? <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
                : <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16"/>}
            </svg>
          </button>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-[#D8E2EE] px-4 py-3 space-y-2">
            {NAV_LINKS.map(({ label, to }) => (
              <Link key={label} to={to} className="block text-sm font-medium text-[#6B7C93] hover:text-[#1E3A5F] py-1" onClick={() => setMobileMenuOpen(false)}>{label}</Link>
            ))}
            <hr className="border-[#D8E2EE] my-2" />
            {isLoggedIn ? (
              <>
                <Link to="/profile" className="block text-sm font-medium text-[#1E3A5F] py-1" onClick={() => setMobileMenuOpen(false)}>My Profile</Link>
                <button onClick={handleLogout} className="w-full text-left text-sm font-semibold text-red-500 py-1">Log Out</button>
              </>
            ) : (
              <div className="flex gap-2 pt-1">
                <Link to="/" className="flex-1 text-center text-sm font-semibold text-[#1E3A5F] border border-[#D8E2EE] px-4 py-2 rounded-lg">Sign In</Link>
                <Link to="/register" className="flex-1 text-center text-sm font-semibold bg-[#2E86DE] text-white px-4 py-2 rounded-lg">Get Started</Link>
              </div>
            )}
          </div>
        )}
      </nav>

      {/* ── CONTENT ── */}
      <main className="max-w-5xl mx-auto px-4 py-10">

        {/* Back */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm text-[#6B7C93] hover:text-[#2E86DE] mb-6 transition-colors"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5m0 0l7 7m-7-7l7-7"/>
          </svg>
          Back to Jobs
        </button>

        {/* Loading */}
        {loading && (
          <div className="bg-white rounded-2xl border border-[#D8E2EE] p-10 flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-4 border-[#2E86DE] border-t-transparent rounded-full animate-spin"></div>
            <p className="text-[#6B7C93] text-sm">Loading job details…</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="bg-white rounded-2xl border border-red-200 p-10 text-center">
            <p className="text-red-500 font-semibold mb-2">{error}</p>
            <button onClick={() => navigate("/jobs")} className="text-sm text-[#2E86DE] underline">Browse all jobs</button>
          </div>
        )}

        {/* Job Details */}
        {!loading && !error && job && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* ── Left: Main Content ── */}
            <div className="lg:col-span-2 space-y-6">

              {/* Header card */}
              <div className="bg-white rounded-2xl border border-[#D8E2EE] p-6">
                <div className="flex items-start gap-4">
                  <div className={`${logoColor} w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold text-xl flex-shrink-0 shadow-sm`}>
                    {logoText}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h1 className="text-xl font-bold text-[#1E3A5F] leading-tight">{job.title}</h1>
                    <p className="text-[#6B7C93] text-sm mt-1">{job.company}</p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      <span className="flex items-center gap-1 text-xs text-[#6B7C93]">
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                        </svg>
                        {job.location}
                      </span>
                      <span className="text-xs bg-[#EBF4FF] text-[#2E86DE] px-2.5 py-0.5 rounded-full font-medium">{job.jobType}</span>
                      <span className="text-xs bg-[#F4F6F9] text-[#6B7C93] px-2.5 py-0.5 rounded-full">{job.experienceLevel} Level</span>
                      {job.status === "Open" && (
                        <span className="text-xs bg-green-50 text-green-700 px-2.5 py-0.5 rounded-full font-medium">Open</span>
                      )}
                      {job.status !== "Open" && (
                        <span className="text-xs bg-red-50 text-red-600 px-2.5 py-0.5 rounded-full font-medium">{job.status}</span>
                      )}
                    </div>
                    <p className="text-[#6B7C93] text-xs mt-2">{timeAgo(job.postedAt)}</p>
                  </div>
                </div>

                {/* Salary */}
                {job.salary && (
                  <div className="mt-4 pt-4 border-t border-[#F4F6F9]">
                    <span className="text-sm font-semibold text-[#1E3A5F]">💰 {job.salary}</span>
                  </div>
                )}
              </div>

              {/* Description */}
              <div className="bg-white rounded-2xl border border-[#D8E2EE] p-6">
                <h2 className="text-base font-bold text-[#1E3A5F] mb-3">Job Description</h2>
                <div className="text-sm text-[#4A5568] leading-relaxed whitespace-pre-line">
                  {job.description}
                </div>
              </div>

              {/* Skills */}
              {job.skills && job.skills.length > 0 && (
                <div className="bg-white rounded-2xl border border-[#D8E2EE] p-6">
                  <h2 className="text-base font-bold text-[#1E3A5F] mb-3">Required Skills</h2>
                  <div className="flex flex-wrap gap-2">
                    {job.skills.map((skill) => (
                      <span
                        key={skill}
                        className="text-sm bg-[#EBF4FF] text-[#2E86DE] px-3 py-1 rounded-full font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* ── Right: Sidebar ── */}
            <div className="space-y-5">

              {/* Apply Card */}
              <div className="bg-white rounded-2xl border border-[#D8E2EE] p-6 sticky top-24">
                {job.status === "Open" ? (
                  <>
                    {isLoggedIn ? (
                      <button
                        onClick={() => navigate(`/jobs/${id}/apply`)}
                        className="w-full py-3 rounded-xl bg-[#2E86DE] hover:bg-[#1a6cbf] text-white font-semibold text-sm transition-all duration-200 shadow-md shadow-[#2E86DE]/20"
                      >
                        Apply Now
                      </button>
                    ) : (
                      <div className="text-center">
                        <p className="text-xs text-[#6B7C93] mb-3">Sign in to apply for this job</p>
                        <Link
                          to="/"
                          className="block w-full py-3 rounded-xl bg-[#2E86DE] hover:bg-[#1a6cbf] text-white font-semibold text-sm text-center transition-all"
                        >
                          Sign In to Apply
                        </Link>
                      </div>
                    )}
                    <p className="text-xs text-[#6B7C93] text-center mt-3">
                      {formatDeadline(job.applicationDeadline)
                        ? `Apply before ${formatDeadline(job.applicationDeadline)}`
                        : "No application deadline"}
                    </p>
                  </>
                ) : (
                  <div className="text-center py-2">
                    <span className="text-sm font-semibold text-red-500">Applications Closed</span>
                    <p className="text-xs text-[#6B7C93] mt-1">This position is no longer accepting applications</p>
                  </div>
                )}
              </div>

              {/* Job Overview */}
              <div className="bg-white rounded-2xl border border-[#D8E2EE] p-6">
                <h3 className="text-sm font-bold text-[#1E3A5F] mb-4">Job Overview</h3>
                <ul className="space-y-3 text-sm">
                  <li className="flex items-start gap-3">
                    <span className="text-[#2E86DE] mt-0.5">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 3H8a2 2 0 00-2 2v2h12V5a2 2 0 00-2-2z"/>
                      </svg>
                    </span>
                    <div>
                      <p className="text-xs text-[#6B7C93]">Job Type</p>
                      <p className="font-medium text-[#1E3A5F]">{job.jobType}</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-[#2E86DE] mt-0.5">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                      </svg>
                    </span>
                    <div>
                      <p className="text-xs text-[#6B7C93]">Location</p>
                      <p className="font-medium text-[#1E3A5F]">{job.location}</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-[#2E86DE] mt-0.5">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                      </svg>
                    </span>
                    <div>
                      <p className="text-xs text-[#6B7C93]">Experience Level</p>
                      <p className="font-medium text-[#1E3A5F]">{job.experienceLevel}</p>
                    </div>
                  </li>
                  {job.salary && (
                    <li className="flex items-start gap-3">
                      <span className="text-[#2E86DE] mt-0.5">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                        </svg>
                      </span>
                      <div>
                        <p className="text-xs text-[#6B7C93]">Salary</p>
                        <p className="font-medium text-[#1E3A5F]">{job.salary}</p>
                      </div>
                    </li>
                  )}
                  {job.applicationDeadline && (
                    <li className="flex items-start gap-3">
                      <span className="text-[#2E86DE] mt-0.5">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                        </svg>
                      </span>
                      <div>
                        <p className="text-xs text-[#6B7C93]">Apply Before</p>
                        <p className="font-medium text-[#1E3A5F]">{formatDeadline(job.applicationDeadline)}</p>
                      </div>
                    </li>
                  )}
                </ul>
              </div>

            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default JobDetails;

import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getAllJobsAPI } from "../services/allAPIs";

const NAV_LINKS = [
  { label: "Find Jobs",    to: "/jobs" },
  { label: "Companies",   to: "/companies" },
  { label: "Salary Guide", to: "/salary" },
  { label: "Resources",   to: "/resources" },
];

const CATEGORIES = [
  { icon: "💻", label: "Technology", count: "3,240 jobs" },
  { icon: "📊", label: "Finance", count: "1,850 jobs" },
  { icon: "🏥", label: "Healthcare", count: "2,100 jobs" },
  { icon: "🎨", label: "Design", count: "980 jobs" },
  { icon: "📣", label: "Marketing", count: "1,420 jobs" },
  { icon: "⚖️", label: "Legal", count: "640 jobs" },
  { icon: "🏗️", label: "Engineering", count: "2,760 jobs" },
  { icon: "📚", label: "Education", count: "1,130 jobs" },
];

const FEATURED_JOBS = [
  {
    title: "Senior Frontend Developer",
    company: "Stripe",
    location: "Remote",
    type: "Full-time",
    salary: "$120k – $160k",
    logo: "S",
    logoColor: "bg-[#635BFF]",
    tags: ["React", "TypeScript", "TailwindCSS"],
    posted: "2d ago",
  },
  {
    title: "Product Manager",
    company: "Notion",
    location: "San Francisco, CA",
    type: "Full-time",
    salary: "$130k – $170k",
    logo: "N",
    logoColor: "bg-[#000000]",
    tags: ["Product Strategy", "Agile", "B2B"],
    posted: "1d ago",
  },
  {
    title: "UX Designer",
    company: "Figma",
    location: "New York, NY",
    type: "Full-time",
    salary: "$100k – $140k",
    logo: "F",
    logoColor: "bg-[#F24E1E]",
    tags: ["Figma", "User Research", "Prototyping"],
    posted: "3d ago",
  },
  {
    title: "Data Scientist",
    company: "Airbnb",
    location: "Hybrid · Austin, TX",
    type: "Full-time",
    salary: "$140k – $180k",
    logo: "A",
    logoColor: "bg-[#FF5A5F]",
    tags: ["Python", "ML", "SQL"],
    posted: "5h ago",
  },
  {
    title: "DevOps Engineer",
    company: "Vercel",
    location: "Remote",
    type: "Contract",
    salary: "$110k – $150k",
    logo: "V",
    logoColor: "bg-[#000000]",
    tags: ["AWS", "Docker", "CI/CD"],
    posted: "1d ago",
  },
  {
    title: "Marketing Lead",
    company: "Linear",
    location: "Remote",
    type: "Full-time",
    salary: "$90k – $120k",
    logo: "L",
    logoColor: "bg-[#5E6AD2]",
    tags: ["Growth", "SEO", "Content"],
    posted: "4d ago",
  },
];

const STATS = [
  { value: "12K+", label: "Active Jobs" },
  { value: "4.8K", label: "Companies" },
  { value: "98%", label: "Match Rate" },
  { value: "2M+", label: "Job Seekers" },
];

const LOGO_COLORS = [
  "bg-[#635BFF]", "bg-[#FF5A5F]", "bg-[#0ea5e9]", "bg-[#14B8A6]",
  "bg-[#F24E1E]", "bg-[#5E6AD2]", "bg-[#FF6B35]", "bg-[#168EEA]",
  "bg-[#2E86DE]", "bg-[#9333ea]", "bg-[#059669]", "bg-[#625DF5]",
];

function timeAgo(dateStr) {
  if (!dateStr) return "Recently";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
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
    tags: Array.isArray(job.skills) ? job.skills.slice(0, 3) : [],
    posted: timeAgo(job.postedAt),
  };
}

const TESTIMONIALS = [
  {
    name: "Sarah Johnson",
    role: "Frontend Developer at Google",
    avatar: "SJ",
    text: "TalentBridge helped me land my dream job in just 3 weeks. The AI matching is incredibly accurate.",
  },
  {
    name: "Marcus Lee",
    role: "Product Manager at Notion",
    avatar: "ML",
    text: "I applied to 5 jobs and got 4 interviews. The quality of listings here is unmatched.",
  },
  {
    name: "Aisha Patel",
    role: "Data Scientist at Airbnb",
    avatar: "AP",
    text: "The salary insights alone are worth signing up. Finally got paid what I'm worth.",
  },
];

const Home = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [location, setLocation] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);

  const navigate = useNavigate();
  const user = JSON.parse(sessionStorage.getItem("user") || "null");
  const isLoggedIn = !!user;

  useEffect(() => {
    getAllJobsAPI("")
      .then((res) => {
        if (res.status === 200) {
          setFeaturedJobs((res.data.jobs || []).slice(0, 6).map(mapJob));
        }
      })
      .catch(() => {})
      .finally(() => setJobsLoading(false));
  }, []);

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("keyword", searchQuery.trim());
    if (location.trim()) params.set("location", location.trim());
    navigate(`/jobs${params.toString() ? `?${params}` : ""}`);
  };

  const getInitials = (name = "") =>
    name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "U";

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    window.location.href = "/";
  };

  return (
    <div className="min-h-screen bg-white font-sans text-[#1E3A5F]">

      {/* ── Navbar ── */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-[#D8E2EE]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-[#2E86DE] rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
                <path d="M20 6h-2.18c.07-.44.18-.88.18-1.35C18 2.99 16.54 1.5 14.72 1.5c-1.22 0-2.3.72-2.97 1.8L12 4.35l-.75-1.05C10.58 2.22 9.5 1.5 8.28 1.5 6.46 1.5 5 2.99 5 4.65c0 .47.11.91.18 1.35H3c-1.1 0-2 .9-2 2v13c0 1.1.9 2 2 2h17c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z" />
              </svg>
            </div>
            <span className="text-[#1E3A5F] font-bold text-lg tracking-wide">TalentBridge</span>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map(({ label, to }) => (
              <Link key={label} to={to} className="text-sm text-[#6B7C93] hover:text-[#2E86DE] font-medium transition-colors duration-150">
                {label}
              </Link>
            ))}
          </div>

          {/* Auth Buttons */}
          <div className="hidden md:flex items-center gap-3">
            {isLoggedIn ? (
              <div className="relative">
                <button
                  onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                  className="flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-xl hover:bg-[#F4F6F9] border border-transparent hover:border-[#D8E2EE] transition-all duration-200"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#2E86DE] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                    {getInitials(user.name)}
                  </div>
                  <span className="text-sm font-semibold text-[#1E3A5F]">{user.name?.split(" ")[0]}</span>
                  <svg className={`w-4 h-4 text-[#6B7C93] transition-transform duration-200 ${profileMenuOpen ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="6 9 12 15 18 9"/>
                  </svg>
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 top-12 w-48 bg-white rounded-xl border border-[#D8E2EE] shadow-lg shadow-black/10 py-1 z-50">
                    <Link
                      to="/profile"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#1E3A5F] hover:bg-[#F4F6F9] transition-colors"
                    >
                      <svg className="w-4 h-4 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                      </svg>
                      View Profile
                    </Link>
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
            ) : (
              <>
                <Link to="/" className="text-sm font-semibold text-[#2E86DE] hover:underline px-3 py-2">
                  Sign In
                </Link>
                <Link to="/register" className="text-sm font-semibold bg-[#2E86DE] text-white px-4 py-2 rounded-lg hover:bg-[#1a6cbf] transition-colors duration-200 shadow-sm shadow-[#2E86DE]/30">
                  Get Started
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button className="md:hidden text-[#1E3A5F]" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              {mobileMenuOpen
                ? <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />}
            </svg>
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-[#D8E2EE] px-6 py-4 space-y-3">
            {NAV_LINKS.map(({ label, to }) => (
              <Link key={label} to={to} className="block text-sm text-[#6B7C93] hover:text-[#2E86DE] font-medium py-1">{label}</Link>
            ))}
            {isLoggedIn ? (
              <div className="flex gap-3 pt-2">
                <Link to="/profile" className="flex-1 text-center text-sm font-semibold border border-[#2E86DE] text-[#2E86DE] px-4 py-2 rounded-lg">My Profile</Link>
                <button onClick={handleLogout} className="flex-1 text-center text-sm font-semibold bg-red-500 text-white px-4 py-2 rounded-lg">Log Out</button>
              </div>
            ) : (
              <div className="flex gap-3 pt-2">
                <Link to="/" className="flex-1 text-center text-sm font-semibold border border-[#2E86DE] text-[#2E86DE] px-4 py-2 rounded-lg">Sign In</Link>
                <Link to="/register" className="flex-1 text-center text-sm font-semibold bg-[#2E86DE] text-white px-4 py-2 rounded-lg">Get Started</Link>
              </div>
            )}
          </div>
        )}
      </nav>

      {/* ── Hero ── */}
      <section className="relative bg-gradient-to-br from-[#1E3A5F] via-[#16304f] to-[#0f2240] overflow-hidden">
        {/* Background decoration */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full bg-[#2E86DE] opacity-10 translate-x-1/3 -translate-y-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[300px] h-[300px] rounded-full bg-[#2E86DE] opacity-10 -translate-x-1/3 translate-y-1/3 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-6 py-24 relative z-10">
          <div className="max-w-3xl mx-auto text-center">
            <span className="inline-block bg-[#2E86DE]/20 text-[#5BA3F5] text-xs font-semibold uppercase tracking-widest px-4 py-1.5 rounded-full mb-6 border border-[#2E86DE]/30">
              🚀 Over 12,000 jobs available now
            </span>
            <h1 className="text-5xl md:text-6xl font-bold text-white leading-tight mb-6">
              Find Your <span className="text-[#5BA3F5]">Dream Job</span><br />With Confidence
            </h1>
            <p className="text-white/60 text-lg leading-relaxed mb-10 max-w-xl mx-auto">
              Connect with top employers, get AI-powered job matches, and land the role you deserve — all in one place.
            </p>

            {/* Search Bar */}
            <div className="bg-white rounded-2xl p-2 flex flex-col md:flex-row gap-2 shadow-2xl shadow-black/30">
              <div className="flex items-center gap-3 flex-1 px-4 py-2">
                <svg className="w-5 h-5 text-[#6B7C93] flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <input
                  type="text"
                  placeholder="Job title, keywords, or company"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] bg-transparent"
                />
              </div>
              <div className="w-px bg-[#D8E2EE] hidden md:block self-stretch my-1" />
              <div className="flex items-center gap-3 flex-1 px-4 py-2">
                <svg className="w-5 h-5 text-[#6B7C93] flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                </svg>
                <input
                  type="text"
                  placeholder="City, state, or Remote"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="flex-1 outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] bg-transparent"
                />
              </div>
              <button
                onClick={handleSearch}
                className="bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold px-6 py-3 rounded-xl transition-all duration-200 hover:-translate-y-0.5 shadow-lg shadow-[#2E86DE]/30 whitespace-nowrap"
              >
                Search Jobs
              </button>
            </div>

            <p className="text-white/40 text-xs mt-4">
              Popular: <span className="text-white/60 hover:text-white cursor-pointer transition-colors">Remote</span> · <span className="text-white/60 hover:text-white cursor-pointer transition-colors">Frontend Developer</span> · <span className="text-white/60 hover:text-white cursor-pointer transition-colors">Product Manager</span> · <span className="text-white/60 hover:text-white cursor-pointer transition-colors">Data Science</span>
            </p>
          </div>
        </div>

        {/* Stats Bar */}
        <div className="border-t border-white/10 bg-white/5 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-6 py-5 grid grid-cols-2 md:grid-cols-4 gap-6">
            {STATS.map(({ value, label }) => (
              <div key={label} className="text-center">
                <div className="text-2xl font-bold text-white">{value}</div>
                <div className="text-white/40 text-xs uppercase tracking-widest mt-1">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Job Categories ── */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-[#2E86DE] text-xs font-semibold uppercase tracking-widest mb-2">Browse by Field</p>
            <h2 className="text-3xl font-bold text-[#1E3A5F]">Explore Job Categories</h2>
          </div>
          <a href="#" className="text-sm text-[#2E86DE] font-semibold hover:underline hidden md:block">View all categories →</a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {CATEGORIES.map(({ icon, label, count }) => (
            <div
              key={label}
              onClick={() => navigate(`/jobs?category=${encodeURIComponent(label)}`)}
              className="group bg-[#F4F6F9] hover:bg-[#EBF4FF] border border-transparent hover:border-[#2E86DE]/30 rounded-2xl p-5 cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-md hover:shadow-[#2E86DE]/10"
            >
              <div className="text-3xl mb-3">{icon}</div>
              <div className="font-semibold text-[#1E3A5F] text-sm group-hover:text-[#2E86DE] transition-colors">{label}</div>
              <div className="text-[#6B7C93] text-xs mt-1">{count}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Featured Jobs ── */}
      <section className="bg-[#F4F6F9] py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-end justify-between mb-10">
            <div>
              <p className="text-[#2E86DE] text-xs font-semibold uppercase tracking-widest mb-2">Hand-picked for you</p>
              <h2 className="text-3xl font-bold text-[#1E3A5F]">Featured Jobs</h2>
            </div>
            <Link to="/jobs" className="text-sm text-[#2E86DE] font-semibold hover:underline hidden md:block">View all jobs →</Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {jobsLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-white rounded-2xl p-6 border border-[#D8E2EE] animate-pulse">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 bg-[#F4F6F9] rounded-xl" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 bg-[#F4F6F9] rounded w-3/4" />
                      <div className="h-2 bg-[#F4F6F9] rounded w-1/2" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-2 bg-[#F4F6F9] rounded w-full" />
                    <div className="h-2 bg-[#F4F6F9] rounded w-2/3" />
                  </div>
                </div>
              ))
            ) : featuredJobs.length === 0 ? (
              <div className="col-span-3 text-center py-16 text-[#6B7C93]">
                <p className="text-4xl mb-3">📋</p>
                <p className="font-semibold text-[#1E3A5F]">No jobs posted yet</p>
                <p className="text-sm mt-1">Check back soon — recruiters are adding jobs daily.</p>
              </div>
            ) : (
              featuredJobs.map((job) => (
                <div
                  key={job.id}
                  onClick={() => navigate(`/jobs/${job.id}`)}
                  className="bg-white rounded-2xl p-6 border border-[#D8E2EE] hover:border-[#2E86DE]/40 hover:shadow-lg hover:shadow-[#2E86DE]/10 hover:-translate-y-1 transition-all duration-200 cursor-pointer group"
                >
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-11 h-11 ${job.logoColor} rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-sm`}>
                        {job.logo}
                      </div>
                      <div>
                        <div className="font-semibold text-[#1E3A5F] text-sm group-hover:text-[#2E86DE] transition-colors">{job.title}</div>
                        <div className="text-[#6B7C93] text-xs mt-0.5">{job.company}</div>
                      </div>
                    </div>
                    <span className="text-xs text-[#6B7C93]">{job.posted}</span>
                  </div>

                  {/* Meta */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className="flex items-center gap-1 text-xs text-[#6B7C93]">
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                      </svg>
                      {job.location}
                    </span>
                    <span className="text-xs bg-[#EBF4FF] text-[#2E86DE] px-2.5 py-0.5 rounded-full font-medium">{job.type}</span>
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5 mb-5">
                    {job.tags.map((tag) => (
                      <span key={tag} className="text-xs bg-[#F4F6F9] text-[#6B7C93] px-2.5 py-0.5 rounded-full">{tag}</span>
                    ))}
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between pt-4 border-t border-[#F4F6F9]">
                    <span className="text-sm font-bold text-[#1E3A5F]">{job.salary}</span>
                    <span className="text-xs font-semibold text-[#2E86DE] hover:bg-[#EBF4FF] px-3 py-1.5 rounded-lg transition-colors duration-150">
                      View Job →
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="text-center mt-10">
            <Link to="/jobs" className="inline-flex items-center gap-2 bg-white border border-[#D8E2EE] hover:border-[#2E86DE] text-[#1E3A5F] hover:text-[#2E86DE] text-sm font-semibold px-6 py-3 rounded-xl transition-all duration-200 hover:shadow-md">
              View All 12,000+ Jobs
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-14">
          <p className="text-[#2E86DE] text-xs font-semibold uppercase tracking-widest mb-2">Simple Process</p>
          <h2 className="text-3xl font-bold text-[#1E3A5F]">Get Hired in 3 Easy Steps</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {/* connector line */}
          <div className="hidden md:block absolute top-10 left-1/3 right-1/3 h-px bg-[#D8E2EE]" />

          {[
            { step: "01", icon: "👤", title: "Create Your Profile", desc: "Sign up and build a professional profile that showcases your skills and experience." },
            { step: "02", icon: "🔍", title: "Discover Matches", desc: "Our AI engine finds jobs that align with your background, salary expectations, and career goals." },
            { step: "03", icon: "🚀", title: "Apply & Get Hired", desc: "One-click apply to multiple roles and track every application from your dashboard." },
          ].map(({ step, icon, title, desc }) => (
            <div key={step} className="text-center relative">
              <div className="w-20 h-20 bg-[#EBF4FF] border-2 border-[#D8E2EE] rounded-2xl flex flex-col items-center justify-center mx-auto mb-5 relative z-10">
                <span className="text-2xl">{icon}</span>
              </div>
              <span className="text-xs font-bold text-[#2E86DE] uppercase tracking-widest">{step}</span>
              <h3 className="text-lg font-bold text-[#1E3A5F] mt-1 mb-2">{title}</h3>
              <p className="text-[#6B7C93] text-sm leading-relaxed max-w-xs mx-auto">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="bg-[#F4F6F9] py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-14">
            <p className="text-[#2E86DE] text-xs font-semibold uppercase tracking-widest mb-2">Success Stories</p>
            <h2 className="text-3xl font-bold text-[#1E3A5F]">Loved by Professionals</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map(({ name, role, avatar, text }) => (
              <div key={name} className="bg-white rounded-2xl p-6 border border-[#D8E2EE] hover:shadow-md transition-shadow duration-200">
                <div className="flex mb-3">
                  {[...Array(5)].map((_, i) => (
                    <svg key={i} className="w-4 h-4 text-[#F5A623] fill-[#F5A623]" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                  ))}
                </div>
                <p className="text-[#6B7C93] text-sm leading-relaxed mb-5">"{text}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-[#2E86DE] rounded-full flex items-center justify-center text-white text-xs font-bold">{avatar}</div>
                  <div>
                    <div className="text-sm font-semibold text-[#1E3A5F]">{name}</div>
                    <div className="text-xs text-[#6B7C93]">{role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="bg-gradient-to-br from-[#1E3A5F] to-[#0f2240] rounded-3xl p-12 text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-[#2E86DE] opacity-10 translate-x-1/4 -translate-y-1/4 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full bg-[#2E86DE] opacity-10 -translate-x-1/4 translate-y-1/4 pointer-events-none" />
          <div className="relative z-10">
            <p className="text-[#5BA3F5] text-xs font-semibold uppercase tracking-widest mb-3">Ready to start?</p>
            <h2 className="text-4xl font-bold text-white mb-4">Your Next Chapter Starts Here</h2>
            <p className="text-white/50 text-sm mb-8 max-w-md mx-auto">Join over 2 million professionals who've found better jobs through TalentBridge.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/register" className="bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold px-8 py-3.5 rounded-xl transition-all duration-200 hover:-translate-y-0.5 shadow-lg shadow-[#2E86DE]/30">
                Create Free Account
              </Link>
              <Link to="/jobs" className="bg-white/10 hover:bg-white/20 text-white text-sm font-semibold px-8 py-3.5 rounded-xl transition-all duration-200 border border-white/20">
                Browse Jobs
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-[#D8E2EE] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 bg-[#2E86DE] rounded-lg flex items-center justify-center">
                <svg className="w-3.5 h-3.5 fill-white" viewBox="0 0 24 24">
                  <path d="M20 6h-2.18c.07-.44.18-.88.18-1.35C18 2.99 16.54 1.5 14.72 1.5c-1.22 0-2.3.72-2.97 1.8L12 4.35l-.75-1.05C10.58 2.22 9.5 1.5 8.28 1.5 6.46 1.5 5 2.99 5 4.65c0 .47.11.91.18 1.35H3c-1.1 0-2 .9-2 2v13c0 1.1.9 2 2 2h17c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z" />
                </svg>
              </div>
              <span className="text-[#1E3A5F] font-bold">TalentBridge</span>
            </div>
            <p className="text-[#6B7C93] text-xs leading-relaxed">Connecting talent with opportunity across every industry.</p>
          </div>
          {[
            { heading: "For Job Seekers", links: ["Browse Jobs", "Career Resources", "Salary Guide", "Resume Tips"] },
            { heading: "For Employers", links: ["Post a Job", "Talent Search", "Pricing", "Recruiter Login"] },
            { heading: "Company", links: ["About Us", "Blog", "Careers", "Contact"] },
          ].map(({ heading, links }) => (
            <div key={heading}>
              <h4 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-4">{heading}</h4>
              <ul className="space-y-2">
                {links.map((l) => (
                  <li key={l}><a href="#" className="text-xs text-[#6B7C93] hover:text-[#2E86DE] transition-colors">{l}</a></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-[#D8E2EE] max-w-7xl mx-auto px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-2">
          <p className="text-xs text-[#6B7C93]">© 2026 TalentBridge. All rights reserved.</p>
          <div className="flex gap-4">
            {["Privacy Policy", "Terms of Service", "Cookie Policy"].map((item) => (
              <a key={item} href="#" className="text-xs text-[#6B7C93] hover:text-[#2E86DE] transition-colors">{item}</a>
            ))}
          </div>
        </div>
      </footer>

    </div>
  );
};

export default Home;
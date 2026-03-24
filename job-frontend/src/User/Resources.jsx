import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const NAV_LINKS = [
  { label: "Find Jobs",    to: "/jobs" },
  { label: "Companies",   to: "/companies" },
  { label: "Salary Guide", to: "/salary" },
  { label: "Resources",   to: "/resources" },
];

const CATEGORIES = ["All", "Career Tips", "Resume & CV", "Interviews", "Job Search", "Workplace", "Salary"];

const ARTICLES = [
  {
    id: 1,
    category: "Resume & CV",
    title: "The Ultimate Resume Guide for 2026",
    excerpt: "Learn how to craft a resume that passes ATS systems and impresses hiring managers in under 6 seconds.",
    readTime: "8 min read",
    date: "Feb 18, 2026",
    icon: "📄",
    featured: true,
    tags: ["Resume", "ATS", "Formatting"],
    author: "Sarah Kim",
    authorRole: "Senior Recruiter",
  },
  {
    id: 2,
    category: "Interviews",
    title: "50 Common Interview Questions & How to Answer Them",
    excerpt: "From 'Tell me about yourself' to behavioral questions — master every format with proven frameworks.",
    readTime: "12 min read",
    date: "Feb 14, 2026",
    icon: "🎤",
    featured: true,
    tags: ["Interviews", "STAR Method", "Preparation"],
    author: "James Carter",
    authorRole: "HR Director",
  },
  {
    id: 3,
    category: "Salary",
    title: "How to Negotiate Your Salary (And Actually Win)",
    excerpt: "Scripts, tactics, and mindset shifts that help you earn 15–30% more without burning bridges.",
    readTime: "6 min read",
    date: "Feb 10, 2026",
    icon: "💰",
    featured: true,
    tags: ["Negotiation", "Salary", "Offers"],
    author: "Priya Nair",
    authorRole: "Career Coach",
  },
  {
    id: 4,
    category: "Career Tips",
    title: "10 Signs It's Time to Switch Jobs",
    excerpt: "Feeling stuck or undervalued? Here are the clearest signals that your next move should be out the door.",
    readTime: "5 min read",
    date: "Feb 6, 2026",
    icon: "🚪",
    featured: false,
    tags: ["Career Growth", "Decision Making"],
    author: "Lucas Chen",
    authorRole: "Career Strategist",
  },
  {
    id: 5,
    category: "Job Search",
    title: "How to Use LinkedIn to Land a Job in 30 Days",
    excerpt: "A step-by-step playbook for optimizing your profile, networking smartly, and getting recruiters to call you.",
    readTime: "10 min read",
    date: "Jan 30, 2026",
    icon: "🔗",
    featured: false,
    tags: ["LinkedIn", "Networking", "Job Search"],
    author: "Aisha Patel",
    authorRole: "Digital Career Coach",
  },
  {
    id: 6,
    category: "Workplace",
    title: "Remote Work Productivity: 15 Habits That Actually Work",
    excerpt: "Build a remote routine that beats the office — with science-backed habits from top distributed teams.",
    readTime: "7 min read",
    date: "Jan 25, 2026",
    icon: "🏠",
    featured: false,
    tags: ["Remote Work", "Productivity", "WFH"],
    author: "Marcus Webb",
    authorRole: "Remote Work Expert",
  },
  {
    id: 7,
    category: "Resume & CV",
    title: "Cover Letters Are Not Dead — Here's How to Write One",
    excerpt: "A compelling cover letter can still make or break your application. Learn the exact structure that works.",
    readTime: "6 min read",
    date: "Jan 20, 2026",
    icon: "✉️",
    featured: false,
    tags: ["Cover Letter", "Writing", "Applications"],
    author: "Sarah Kim",
    authorRole: "Senior Recruiter",
  },
  {
    id: 8,
    category: "Interviews",
    title: "The STAR Method: Your Secret Weapon for Behavioral Questions",
    excerpt: "Situation, Task, Action, Result — master this simple framework to ace any behavioral interview question.",
    readTime: "5 min read",
    date: "Jan 15, 2026",
    icon: "⭐",
    featured: false,
    tags: ["STAR Method", "Behavioral", "Interviews"],
    author: "James Carter",
    authorRole: "HR Director",
  },
  {
    id: 9,
    category: "Career Tips",
    title: "Building a Personal Brand That Attracts Recruiters",
    excerpt: "Your online presence is your new resume. Here's how to craft a brand that makes opportunities come to you.",
    readTime: "9 min read",
    date: "Jan 10, 2026",
    icon: "🌟",
    featured: false,
    tags: ["Personal Brand", "LinkedIn", "Visibility"],
    author: "Priya Nair",
    authorRole: "Career Coach",
  },
  {
    id: 10,
    category: "Salary",
    title: "Stock Options & Equity: What Every Job Seeker Must Know",
    excerpt: "Don't leave money on the table. Understand vesting, cliff periods, and how to evaluate equity offers.",
    readTime: "11 min read",
    date: "Jan 5, 2026",
    icon: "📈",
    featured: false,
    tags: ["Equity", "Stock Options", "Total Comp"],
    author: "Lucas Chen",
    authorRole: "Career Strategist",
  },
  {
    id: 11,
    category: "Job Search",
    title: "The Hidden Job Market: How to Find Roles That Aren't Posted",
    excerpt: "Up to 70% of jobs are never advertised. Tap into this hidden market with smart networking strategies.",
    readTime: "8 min read",
    date: "Dec 28, 2025",
    icon: "🔍",
    featured: false,
    tags: ["Networking", "Hidden Jobs", "Strategy"],
    author: "Aisha Patel",
    authorRole: "Digital Career Coach",
  },
  {
    id: 12,
    category: "Workplace",
    title: "How to Ask for a Promotion (Without Feeling Awkward)",
    excerpt: "Timing, framing, and data — three pillars of a successful promotion conversation with your manager.",
    readTime: "6 min read",
    date: "Dec 20, 2025",
    icon: "📊",
    featured: false,
    tags: ["Promotion", "Workplace", "Communication"],
    author: "Marcus Webb",
    authorRole: "Remote Work Expert",
  },
];

const TOOLS = [
  { icon: "📝", title: "Resume Builder", desc: "Create an ATS-optimized resume in minutes.", cta: "Build Now", color: "bg-[#EBF4FF] border-[#2E86DE]/20" },
  { icon: "💰", title: "Salary Calculator", desc: "Find out what you should be earning right now.", cta: "Calculate", color: "bg-emerald-50 border-emerald-200" },
  { icon: "🎯", title: "Career Path Quiz", desc: "Discover roles that match your skills and goals.", cta: "Take Quiz", color: "bg-purple-50 border-purple-200" },
  { icon: "📊", title: "Interview Prep", desc: "Practice with AI-generated mock interviews.", cta: "Start Prep", color: "bg-amber-50 border-amber-200" },
];

const AVATARS = {
  "Sarah Kim": "SK",
  "James Carter": "JC",
  "Priya Nair": "PN",
  "Lucas Chen": "LC",
  "Aisha Patel": "AP",
  "Marcus Webb": "MW",
};

const AVATAR_COLORS = {
  "Sarah Kim": "bg-[#635BFF]",
  "James Carter": "bg-[#FF5A5F]",
  "Priya Nair": "bg-[#14B8A6]",
  "Lucas Chen": "bg-[#F24E1E]",
  "Aisha Patel": "bg-[#5E6AD2]",
  "Marcus Webb": "bg-[#0ea5e9]",
};

const Resources = () => {
  const navigate = useNavigate();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const user = JSON.parse(sessionStorage.getItem("user") || "null");
  const isLoggedIn = !!user;
  const getInitials = (name = "") => name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "U";
  const handleLogout = () => { sessionStorage.removeItem("token"); sessionStorage.removeItem("user"); navigate("/"); };

  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const filtered = ARTICLES.filter((a) => {
    const matchCat = activeCategory === "All" || a.category === activeCategory;
    const matchSearch =
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.excerpt.toLowerCase().includes(search.toLowerCase()) ||
      a.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()));
    return matchCat && matchSearch;
  });

  const featured = ARTICLES.filter((a) => a.featured);
  const regular = filtered.filter((a) => !a.featured || activeCategory !== "All" || search !== "");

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
              <Link key={label} to={to} className={`text-sm font-medium transition-colors duration-150 ${label === "Resources" ? "text-[#2E86DE]" : "text-[#6B7C93] hover:text-[#2E86DE]"}`}>{label}</Link>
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

      {/* ── Hero ── */}
      <div className="bg-gradient-to-br from-[#1E3A5F] via-[#16304f] to-[#0f2240] relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full bg-[#2E86DE] opacity-10 pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-56 h-56 rounded-full bg-[#2E86DE] opacity-10 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-6 py-14 relative z-10">
          <p className="text-[#5BA3F5] text-xs font-semibold uppercase tracking-widest mb-2">Career Hub</p>
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-3">Resources & Guides</h1>
          <p className="text-white/50 text-sm mb-8 max-w-lg">
            Expert-written articles, tools, and templates to help you land your dream job and thrive in your career.
          </p>

          {/* Search */}
          <div className="bg-white rounded-xl flex items-center gap-3 px-4 py-3 max-w-lg shadow-xl shadow-black/20">
            <svg className="w-4 h-4 text-[#6B7C93] flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              type="text"
              placeholder="Search articles, guides, tips…"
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

          {/* Stats */}
          <div className="flex gap-6 mt-8">
            {[["50+", "Articles"], ["6", "Expert Authors"], ["Free", "Always"]].map(([val, label]) => (
              <div key={label} className="flex items-center gap-2">
                <span className="text-white font-bold text-lg">{val}</span>
                <span className="text-white/40 text-xs uppercase tracking-wider">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">

        {/* ── Career Tools ── */}
        <div className="mb-10">
          <div className="flex items-center gap-2 mb-5">
            <span className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider">🛠 Career Tools</span>
            <div className="flex-1 h-px bg-[#D8E2EE]" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {TOOLS.map(({ icon, title, desc, cta, color }) => (
              <div key={title} className={`rounded-2xl border p-5 ${color} hover:-translate-y-1 hover:shadow-md transition-all duration-200 cursor-pointer group`}>
                <div className="text-3xl mb-3">{icon}</div>
                <h3 className="font-bold text-[#1E3A5F] text-sm mb-1 group-hover:text-[#2E86DE] transition-colors">{title}</h3>
                <p className="text-[#6B7C93] text-xs leading-relaxed mb-4">{desc}</p>
                <button className="text-xs font-semibold text-[#2E86DE] flex items-center gap-1 hover:gap-2 transition-all duration-150">
                  {cta}
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* ── Category Pills ── */}
        <div className="flex gap-2 overflow-x-auto pb-1 mb-6">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`text-xs font-medium px-3.5 py-1.5 rounded-lg border whitespace-nowrap transition-all duration-150
                ${activeCategory === cat
                  ? "bg-[#2E86DE] text-white border-[#2E86DE]"
                  : "bg-white text-[#6B7C93] border-[#D8E2EE] hover:border-[#2E86DE] hover:text-[#2E86DE]"
                }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex gap-7">

          {/* ── Main Content ── */}
          <div className="flex-1 min-w-0">

            {/* Featured Articles — only shown on "All" with no search */}
            {activeCategory === "All" && search === "" && (
              <div className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider">⭐ Editor's Picks</span>
                  <div className="flex-1 h-px bg-[#D8E2EE]" />
                </div>

                {/* Hero featured card */}
                <div className="bg-white rounded-2xl border border-[#D8E2EE] hover:border-[#2E86DE]/40 hover:shadow-lg hover:shadow-[#2E86DE]/10 transition-all duration-200 cursor-pointer group mb-4 overflow-hidden">
                  <div className="flex flex-col md:flex-row">
                    <div className="bg-gradient-to-br from-[#1E3A5F] to-[#0f2240] md:w-64 flex-shrink-0 flex items-center justify-center p-10">
                      <span className="text-7xl">{featured[0].icon}</span>
                    </div>
                    <div className="p-7 flex flex-col justify-center">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-xs font-bold text-[#2E86DE] bg-[#EBF4FF] px-2.5 py-0.5 rounded-full">{featured[0].category}</span>
                        <span className="text-xs text-[#6B7C93]">{featured[0].readTime}</span>
                        <span className="text-xs text-[#6B7C93]">· {featured[0].date}</span>
                      </div>
                      <h2 className="text-xl font-bold text-[#1E3A5F] mb-2 group-hover:text-[#2E86DE] transition-colors">{featured[0].title}</h2>
                      <p className="text-[#6B7C93] text-sm leading-relaxed mb-4">{featured[0].excerpt}</p>
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 ${AVATAR_COLORS[featured[0].author]} rounded-full flex items-center justify-center text-white text-xs font-bold`}>
                          {AVATARS[featured[0].author]}
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-[#1E3A5F]">{featured[0].author}</div>
                          <div className="text-xs text-[#6B7C93]">{featured[0].authorRole}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Secondary featured cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {featured.slice(1).map((article) => (
                    <div key={article.id} className="bg-white rounded-2xl border border-[#D8E2EE] hover:border-[#2E86DE]/40 hover:shadow-md hover:shadow-[#2E86DE]/10 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group p-6">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-[#F4F6F9] rounded-xl flex items-center justify-center text-2xl flex-shrink-0">{article.icon}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className="text-xs font-bold text-[#2E86DE] bg-[#EBF4FF] px-2 py-0.5 rounded-full">{article.category}</span>
                            <span className="text-xs text-[#6B7C93]">{article.readTime}</span>
                          </div>
                          <h3 className="font-bold text-[#1E3A5F] text-sm leading-snug mb-1 group-hover:text-[#2E86DE] transition-colors">{article.title}</h3>
                          <p className="text-[#6B7C93] text-xs leading-relaxed line-clamp-2">{article.excerpt}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-4 pt-4 border-t border-[#F4F6F9]">
                        <div className={`w-6 h-6 ${AVATAR_COLORS[article.author]} rounded-full flex items-center justify-center text-white text-[10px] font-bold`}>
                          {AVATARS[article.author]}
                        </div>
                        <span className="text-xs text-[#6B7C93]">{article.author} · {article.date}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* All / Filtered Articles */}
            <div className="flex items-center gap-2 mb-4">
              <span className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider">
                {search ? `Search Results` : activeCategory === "All" ? "All Articles" : activeCategory}
              </span>
              <div className="flex-1 h-px bg-[#D8E2EE]" />
              <span className="text-xs text-[#6B7C93]">{filtered.length} articles</span>
            </div>

            {filtered.length > 0 ? (
              <div className="space-y-4">
                {(activeCategory === "All" && search === "" ? regular : filtered).map((article) => (
                  <div key={article.id} className="bg-white rounded-2xl border border-[#D8E2EE] hover:border-[#2E86DE]/40 hover:shadow-md hover:shadow-[#2E86DE]/10 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group p-5 flex items-start gap-5">
                    <div className="w-12 h-12 bg-[#F4F6F9] rounded-xl flex items-center justify-center text-2xl flex-shrink-0">{article.icon}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <span className="text-xs font-bold text-[#2E86DE] bg-[#EBF4FF] px-2.5 py-0.5 rounded-full">{article.category}</span>
                        <span className="text-xs text-[#6B7C93]">{article.readTime}</span>
                        <span className="text-xs text-[#6B7C93]">· {article.date}</span>
                      </div>
                      <h3 className="font-bold text-[#1E3A5F] text-sm mb-1 group-hover:text-[#2E86DE] transition-colors">{article.title}</h3>
                      <p className="text-[#6B7C93] text-xs leading-relaxed mb-3 line-clamp-2">{article.excerpt}</p>
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <div className={`w-6 h-6 ${AVATAR_COLORS[article.author]} rounded-full flex items-center justify-center text-white text-[10px] font-bold`}>
                            {AVATARS[article.author]}
                          </div>
                          <span className="text-xs text-[#6B7C93]">{article.author} · {article.authorRole}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {article.tags.map((tag) => (
                            <span key={tag} className="text-[10px] bg-[#F4F6F9] text-[#6B7C93] px-2 py-0.5 rounded-full">{tag}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex-shrink-0 self-center hidden sm:block">
                      <div className="w-8 h-8 rounded-lg border border-[#D8E2EE] group-hover:border-[#2E86DE] group-hover:bg-[#EBF4FF] flex items-center justify-center transition-all duration-150">
                        <svg className="w-4 h-4 text-[#6B7C93] group-hover:text-[#2E86DE] transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
                        </svg>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-24 bg-white rounded-2xl border border-[#D8E2EE]">
                <div className="text-5xl mb-4">📭</div>
                <h3 className="text-lg font-bold text-[#1E3A5F] mb-2">No articles found</h3>
                <p className="text-[#6B7C93] text-sm mb-5">Try a different search or category.</p>
                <button
                  onClick={() => { setSearch(""); setActiveCategory("All"); }}
                  className="text-sm font-semibold text-[#2E86DE] border border-[#2E86DE] px-5 py-2.5 rounded-xl hover:bg-[#EBF4FF] transition-colors"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </div>

          {/* ── Right Sidebar ── */}
          <aside className="hidden xl:block w-64 flex-shrink-0 space-y-5">

            {/* Newsletter */}
            <div className="bg-gradient-to-br from-[#1E3A5F] to-[#0f2240] rounded-2xl p-5 relative overflow-hidden">
              <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full bg-[#2E86DE] opacity-20 pointer-events-none" />
              <div className="relative z-10">
                <div className="text-2xl mb-3">📬</div>
                <h3 className="text-sm font-bold text-white mb-1">Weekly Career Digest</h3>
                <p className="text-white/50 text-xs mb-4 leading-relaxed">Top articles, job picks & salary insights — every Monday.</p>
                {subscribed ? (
                  <div className="bg-emerald-500/20 border border-emerald-400/30 rounded-xl p-3 text-center">
                    <span className="text-emerald-400 text-xs font-semibold">✓ You're subscribed!</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <input
                      type="email"
                      placeholder="your@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-white/10 border border-white/20 rounded-xl px-3 py-2.5 text-xs text-white placeholder-white/30 outline-none focus:border-[#5BA3F5] transition-colors"
                    />
                    <button
                      onClick={() => email && setSubscribed(true)}
                      className="w-full bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-xs font-semibold py-2.5 rounded-xl transition-all duration-200 shadow-md"
                    >
                      Subscribe Free
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Popular Tags */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <h3 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-4">Popular Topics</h3>
              <div className="flex flex-wrap gap-2">
                {["Resume", "Interviews", "Salary", "Remote Work", "LinkedIn", "Negotiation", "Job Search", "Career Growth", "Networking", "Productivity"].map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setSearch(tag)}
                    className="text-xs text-[#6B7C93] bg-[#F4F6F9] hover:bg-[#EBF4FF] hover:text-[#2E86DE] px-2.5 py-1 rounded-lg border border-transparent hover:border-[#2E86DE]/30 transition-all duration-150"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Authors */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <h3 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-4">Our Authors</h3>
              <div className="space-y-3">
                {Object.entries(AVATARS).map(([name, initials]) => (
                  <div key={name} className="flex items-center gap-3">
                    <div className={`w-8 h-8 ${AVATAR_COLORS[name]} rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
                      {initials}
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-[#1E3A5F]">{name}</div>
                      <div className="text-[10px] text-[#6B7C93]">{ARTICLES.find((a) => a.author === name)?.authorRole}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* CTA */}
            <div className="bg-[#EBF4FF] border border-[#2E86DE]/20 rounded-2xl p-5 text-center">
              <div className="text-3xl mb-3">🚀</div>
              <h3 className="text-sm font-bold text-[#1E3A5F] mb-2">Ready to Apply?</h3>
              <p className="text-[#6B7C93] text-xs mb-4">Browse 12,000+ open roles across all industries.</p>
              <Link
                to="/jobs"
                className="block bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-xs font-semibold py-2.5 rounded-xl transition-all duration-200 shadow-md shadow-[#2E86DE]/30"
              >
                Browse Jobs
              </Link>
            </div>
          </aside>
        </div>
      </div>

      {/* ── Footer ── */}
      <footer className="border-t border-[#D8E2EE] bg-white mt-12">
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

export default Resources;
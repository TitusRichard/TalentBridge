import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  getRecruiterInterviewsAPI,
  createInterviewAPI,
  updateInterviewAPI,
  updateInterviewStatusAPI,
  submitInterviewFeedbackAPI,
} from "../services/allAPIs";

// ── Sidebar ────────────────────────────────────────────────────────
const SIDEBAR_ITEMS = [
  { icon: "📊", label: "Dashboard",    path: "/recruiter"                },
  { icon: "💼", label: "My Jobs",      path: "/recruiter/jobs"           },
  { icon: "📋", label: "Applications", path: "/recruiter/applications"   },
  { icon: "👤", label: "Candidates",   path: "/recruiter/candidates"     },
  { icon: "📅", label: "Interviews",   path: "/recruiter/interviews"     },
  { icon: "💬", label: "Messages",     path: "/recruiter/messages", badge: 4 },
  { icon: "📈", label: "Analytics",    path: "/recruiter/analytics"      },
  { icon: "⚙️", label: "Settings",     path: "/recruiter/settings"       },
];

// ── Helpers ─────────────────────────────────────────────────────────
const TODAY_STR = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

// Compute display status: 'Today' is derived on-the-fly from the stored date
const getDisplayStatus = (interview) => {
  if (interview.status === "Scheduled" && interview.date === TODAY_STR) return "Today";
  return interview.status;
};

// Build a 7-day week strip starting from the most recent Sunday
const buildWeekDays = () => {
  const days = [];
  const now = new Date();
  const sunday = new Date(now);
  sunday.setDate(now.getDate() - now.getDay());
  const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  for (let i = 0; i < 7; i++) {
    const d = new Date(sunday);
    d.setDate(sunday.getDate() + i);
    const dateKey = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    days.push({ label: DAY_LABELS[i], date: dateKey });
  }
  return days;
};
const WEEK_DAYS = buildWeekDays();

// Build avatar initials & assign a color from the palette
const AVATAR_COLORS = [
  "bg-[#14B8A6]", "bg-[#8B5CF6]", "bg-[#635BFF]", "bg-[#1E3A5F]",
  "bg-[#F59E0B]", "bg-[#7C3AED]", "bg-[#10B981]", "bg-[#FF5A5F]",
  "bg-[#F24E1E]", "bg-[#5E6AD2]", "bg-[#0ea5e9]", "bg-[#EF4444]",
];
const makeAvatar = (name = "") => name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "??";
const avatarColor = (name = "") => AVATAR_COLORS[(name.charCodeAt(0) || 65) % AVATAR_COLORS.length];

// Map a raw DB interview doc to the shape the UI expects
const mapInterview = (doc) => ({
  id:           doc._id,
  candidate:    doc.candidate,
  avatar:       makeAvatar(doc.candidate),
  avatarColor:  avatarColor(doc.candidate),
  job:          doc.job,
  round:        doc.round,
  type:         doc.type,
  date:         doc.date,
  time:         doc.time,
  duration:     doc.duration,
  interviewers: doc.interviewers || [],
  location:     doc.location  || "",
  link:         doc.link      || "",
  notes:        doc.notes     || "",
  feedback:     doc.feedback  || "",
  feedbackScore: doc.feedbackScore || null,
  status:       doc.status,       // Scheduled / Completed / Cancelled
});

const TYPE_COLORS = {
  Video:     { bg: "bg-[#EBF4FF]",  text: "text-[#2E86DE]",  icon: "🎥" },
  Phone:     { bg: "bg-emerald-50", text: "text-emerald-600", icon: "📞" },
  "In-Person": { bg: "bg-purple-50",  text: "text-purple-600",  icon: "🏢" },
};

const STATUS_STYLES = {
  Today:     "bg-amber-50 text-amber-600 border border-amber-200",
  Scheduled: "bg-[#EBF4FF] text-[#2E86DE] border border-[#2E86DE]/20",
  Completed: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  Cancelled: "bg-red-50 text-red-500 border border-red-200",
};

const ROUNDS  = ["All Rounds", "HR Screen", "Technical", "Culture Fit", "Portfolio Review", "Executive"];
const TYPES   = ["All Types", "Video", "Phone", "In-Person"];
const STATUSES = ["All Status", "Today", "Scheduled", "Completed", "Cancelled"];
const SORT_OPT = ["Soonest First", "Latest First", "Candidate A–Z"];

const EMPTY_FORM = { candidate: "", job: "", round: "HR Screen", type: "Video", date: "", time: "", duration: 45, interviewers: "", location: "", link: "", notes: "" };

// ── Helpers ────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => (
  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${STATUS_STYLES[status] || STATUS_STYLES.Scheduled}`}>{status}</span>
);

const TypePill = ({ type }) => {
  const c = TYPE_COLORS[type] || TYPE_COLORS.Video;
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-0.5 rounded-xl ${c.bg} ${c.text}`}>
      {c.icon} {type}
    </span>
  );
};

// ══════════════════════════════════════════════════════════════════
const RecruiterInterviews = () => {
  const navigate = useNavigate();
  const user = JSON.parse(sessionStorage.getItem("user") || "null");
  const userName  = user?.name || "Recruiter";
  const userInitials = makeAvatar(userName);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeNav,   setActiveNav]   = useState("Interviews");
  const [notifOpen,   setNotifOpen]   = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [toast,       setToast]       = useState(null);

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/");
  };
  const [apiLoading,  setApiLoading]  = useState(false);

  const [interviews,    setInterviews]    = useState([]);
  const [search,        setSearch]        = useState("");
  const [filterRound,   setFilterRound]   = useState("All Rounds");
  const [filterType,    setFilterType]    = useState("All Types");
  const [filterStatus,  setFilterStatus]  = useState("All Status");
  const [sortBy,        setSortBy]        = useState("Soonest First");
  const [viewMode,      setViewMode]      = useState("list"); // "list" | "calendar"
  const [calendarDay,   setCalendarDay]   = useState(
    new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })
  );

  const [detailIntv,    setDetailIntv]    = useState(null);
  const [modalOpen,     setModalOpen]     = useState(false);
  const [editIntv,      setEditIntv]      = useState(null);
  const [form,          setForm]          = useState(EMPTY_FORM);
  const [cancelTarget,  setCancelTarget]  = useState(null);
  const [reschedModal,  setReschedModal]  = useState(null);
  const [reschedDate,   setReschedDate]   = useState("");
  const [reschedTime,   setReschedTime]   = useState("");
  const [noteModal,     setNoteModal]     = useState(null);
  const [noteText,      setNoteText]      = useState("");
  const [feedbackModal, setFeedbackModal] = useState(null);
  const [feedbackText,  setFeedbackText]  = useState("");
  const [feedbackScore, setFeedbackScore] = useState(3);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadInterviews = async () => {
    try {
      const res = await getRecruiterInterviewsAPI();
      if (res.status === 200 && Array.isArray(res.data?.interviews)) {
        setInterviews(res.data.interviews.map(mapInterview));
      }
    } catch (err) {
      console.error("Failed to load interviews:", err?.response?.data || err.message);
    }
  };

  // Fetch on mount
  useEffect(() => {
    loadInterviews();
  }, []);

  // Re-fetch whenever the user navigates back to this page (e.g. from Applications)
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === "visible") loadInterviews(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  // Re-fetch when React Router brings us back to this route
  const location = useLocation();
  useEffect(() => {
    loadInterviews();
  }, [location.pathname]);

  const dateOrder = (d) => {
    const map = { "Feb 19, 2026": 0, "Feb 20, 2026": 1, "Feb 21, 2026": 2, "Feb 22, 2026": 3, [TODAY]: 4, [TOMORROW]: 5, "Feb 25, 2026": 6, "Feb 26, 2026": 7, [NEXT_WK]: 8, "Feb 28, 2026": 9 };
    return map[d] ?? 99;
  };

  const filtered = interviews
    .filter((i) => {
      const q = search.toLowerCase();
      const matchQ = !q || i.candidate.toLowerCase().includes(q) || i.job.toLowerCase().includes(q) || i.round.toLowerCase().includes(q);
      return matchQ
        && (filterRound  === "All Rounds" || i.round  === filterRound)
        && (filterType   === "All Types"  || i.type   === filterType)
        && (filterStatus === "All Status" || i.status === filterStatus);
    })
    .sort((a, b) => {
      if (sortBy === "Soonest First") return dateOrder(a.date) - dateOrder(b.date) || a.time.localeCompare(b.time);
      if (sortBy === "Latest First")  return dateOrder(b.date) - dateOrder(a.date) || b.time.localeCompare(a.time);
      if (sortBy === "Candidate A–Z") return a.candidate.localeCompare(b.candidate);
      return 0;
    });

  const todayInterviews = interviews.filter((i) => i.status === "Today");
  const calendarDayInterviews = interviews.filter((i) => i.date.startsWith(calendarDay));

  const openCreate = () => { setForm(EMPTY_FORM); setEditIntv(null); setModalOpen(true); };
  const openEdit   = (i)  => { setForm({ ...i, interviewers: i.interviewers.join(", ") }); setEditIntv(i); setModalOpen(true); };

  const saveInterview = async () => {
    if (!form.candidate.trim() || !form.job.trim() || !form.date || !form.time) {
      showToast("Please fill in all required fields.", "error"); return;
    }
    const interviewersArr = form.interviewers.split(",").map((s) => s.trim()).filter(Boolean);
    setApiLoading(true);
    try {
      if (editIntv) {
        const res = await updateInterviewAPI(editIntv.id, { ...form, interviewers: interviewersArr });
        if (res.status === 200) {
          const updated = mapInterview(res.data.interview);
          setInterviews((prev) => prev.map((i) => i.id === editIntv.id ? updated : i));
          if (detailIntv?.id === editIntv.id) setDetailIntv(updated);
          showToast("Interview updated.");
        }
      } else {
        const res = await createInterviewAPI({ ...form, interviewers: interviewersArr });
        if (res.status === 201) {
          setInterviews((prev) => [mapInterview(res.data.interview), ...prev]);
          showToast("Interview scheduled.");
        }
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err?.response?.data?.message || "Failed to save interview.", "error");
    } finally {
      setApiLoading(false);
    }
  };

  const confirmCancel = async () => {
    try {
      await updateInterviewStatusAPI(cancelTarget.id, "Cancelled");
      setInterviews((prev) => prev.map((i) => i.id === cancelTarget.id ? { ...i, status: "Cancelled" } : i));
      if (detailIntv?.id === cancelTarget.id) setDetailIntv((d) => ({ ...d, status: "Cancelled" }));
      showToast("Interview cancelled.");
    } catch {
      showToast("Failed to cancel interview.", "error");
    } finally {
      setCancelTarget(null);
    }
  };

  const saveReschedule = async () => {
    if (!reschedDate || !reschedTime) { showToast("Pick a new date and time.", "error"); return; }
    try {
      const res = await updateInterviewAPI(reschedModal.id, { date: reschedDate, time: reschedTime, status: "Scheduled" });
      if (res.status === 200) {
        const updated = mapInterview(res.data.interview);
        setInterviews((prev) => prev.map((i) => i.id === reschedModal.id ? updated : i));
        if (detailIntv?.id === reschedModal.id) setDetailIntv(updated);
        showToast("Interview rescheduled.");
      }
    } catch {
      showToast("Failed to reschedule.", "error");
    } finally {
      setReschedModal(null);
    }
  };

  const saveNote = async () => {
    try {
      const res = await updateInterviewAPI(noteModal.id, { notes: noteText });
      if (res.status === 200) {
        const updated = mapInterview(res.data.interview);
        setInterviews((prev) => prev.map((i) => i.id === noteModal.id ? updated : i));
        if (detailIntv?.id === noteModal.id) setDetailIntv(updated);
        showToast("Notes saved.");
      }
    } catch {
      showToast("Failed to save notes.", "error");
    } finally {
      setNoteModal(null);
    }
  };

  const saveFeedback = async () => {
    try {
      const res = await submitInterviewFeedbackAPI(feedbackModal.id, { feedback: feedbackText, feedbackScore });
      if (res.status === 200) {
        const updated = mapInterview(res.data.interview);
        setInterviews((prev) => prev.map((i) => i.id === feedbackModal.id ? updated : i));
        if (detailIntv?.id === feedbackModal.id) setDetailIntv(updated);
        showToast("Feedback submitted.");
      }
    } catch {
      showToast("Failed to submit feedback.", "error");
    } finally {
      setFeedbackModal(null);
    }
  };

  const f = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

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

        {sidebarOpen && (
          <div className="mx-3 mt-4 mb-2 px-3 py-2 bg-white/10 rounded-xl">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-[#2E86DE] rounded-md flex items-center justify-center text-white text-xs font-bold shrink-0">S</div>
              <div className="min-w-0">
                <div className="text-white text-[11px] font-semibold truncate">Stripe Inc.</div>
                <div className="text-white/40 text-[9px]">Recruiter Portal</div>
              </div>
            </div>
          </div>
        )}

        <nav className="flex-1 py-3 space-y-1 px-2">
          {SIDEBAR_ITEMS.map(({ icon, label, badge, path }) => (
            <button key={label} onClick={() => navigate(path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150
                ${activeNav === label ? "bg-[#2E86DE] text-white shadow-lg shadow-[#2E86DE]/30" : "text-white/50 hover:bg-white/10 hover:text-white"}`}>
              <span className="text-base shrink-0">{icon}</span>
              {sidebarOpen && <span className="text-sm font-medium whitespace-nowrap flex-1 text-left">{label}</span>}
              {sidebarOpen && badge && (
                <span className="w-5 h-5 bg-white/20 text-white text-[9px] font-bold rounded-full flex items-center justify-center shrink-0">{badge}</span>
              )}
            </button>
          ))}
        </nav>

        <div className={`p-3 border-t border-white/10 ${sidebarOpen ? "flex items-center gap-3" : "flex justify-center"}`}>
          <div className="w-8 h-8 bg-[#2E86DE] rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">{userInitials}</div>
          {sidebarOpen && (
            <div className="min-w-0">
              <div className="text-white text-xs font-semibold truncate">{userName}</div>
              <div className="text-white/40 text-[10px] truncate">Recruiter</div>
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
              <span className="text-[#6B7C93]">Recruiter</span>
              <svg className="w-3.5 h-3.5 text-[#D8E2EE]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>
              <span className="font-semibold text-[#1E3A5F]">Interviews</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 bg-[#F4F6F9] border border-[#D8E2EE] rounded-xl px-3 py-2 w-52">
              <svg className="w-4 h-4 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input value={search} onChange={(e) => setSearch(e.target.value)} type="text" placeholder="Search interviews…" className="bg-transparent outline-none text-sm text-[#1E3A5F] placeholder-[#aab8cb] w-full" />
            </div>
            <button onClick={openCreate}
              className="flex items-center gap-2 bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold px-4 py-2 rounded-xl transition-all shadow-md hover:-translate-y-0.5">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Schedule
            </button>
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
                    { icon: "📅", text: "Carlos Reyes interview in 30 minutes",     time: "Now",    color: "bg-amber-50"   },
                    { icon: "✅", text: "Priya Nair interview marked complete",      time: "2h ago", color: "bg-emerald-50" },
                    { icon: "❌", text: "James Rivera cancelled their interview",    time: "4h ago", color: "bg-red-50"     },
                  ].map((n, i) => (
                    <div key={i} className="px-4 py-3 flex items-start gap-3 hover:bg-[#F4F6F9] cursor-pointer border-b border-[#F4F6F9] last:border-0">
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
                {userInitials}
              </button>
              {profileMenuOpen && (
                <div className="absolute right-0 top-12 w-48 bg-white rounded-xl border border-[#D8E2EE] shadow-lg shadow-black/10 py-1 z-50">
                  <div className="px-4 py-2.5 border-b border-[#D8E2EE]">
                    <p className="text-xs font-semibold text-[#1E3A5F] truncate">{userName}</p>
                    <p className="text-[10px] text-[#6B7C93] truncate">Recruiter</p>
                  </div>
                  <button
                    onClick={() => { setProfileMenuOpen(false); navigate("/recruiter/settings"); }}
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
              {toast.type === "error" ? "✕" : "✓"} {toast.msg}
            </div>
          )}

          {/* Page header */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-[#1E3A5F]">Interviews</h1>
              <p className="text-[#6B7C93] text-sm mt-0.5">Schedule, track, and review all candidate interviews.</p>
            </div>
          </div>

          {/* ── Stats row ── */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[
              { label: "Today",     value: interviews.filter((i) => getDisplayStatus(i) === "Today").length,     icon: "⚡", color: "text-amber-500",   bg: "bg-amber-50"    },
              { label: "Upcoming",  value: interviews.filter((i) => getDisplayStatus(i) === "Scheduled").length, icon: "📅", color: "text-[#2E86DE]",   bg: "bg-[#EBF4FF]"   },
              { label: "Completed", value: interviews.filter((i) => getDisplayStatus(i) === "Completed").length, icon: "✅", color: "text-emerald-600", bg: "bg-emerald-50"  },
              { label: "Cancelled", value: interviews.filter((i) => getDisplayStatus(i) === "Cancelled").length, icon: "❌", color: "text-red-500",     bg: "bg-red-50"      },
            ].map(({ label, value, icon, color, bg }) => (
              <div key={label} className="bg-white rounded-2xl border border-[#D8E2EE] p-5 flex items-center gap-4 cursor-pointer hover:shadow-md transition-all"
                onClick={() => setFilterStatus(filterStatus === label ? "All Status" : label)}>
                <div className={`w-11 h-11 ${bg} rounded-xl flex items-center justify-center text-xl shrink-0`}>{icon}</div>
                <div>
                  <div className={`text-2xl font-bold ${color}`}>{value}</div>
                  <div className="text-xs text-[#6B7C93]">{label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* ── Today's interviews spotlight ── */}
          {todayInterviews.length > 0 && (
            <div className="bg-white rounded-2xl border border-amber-200 p-5 mb-5">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-base">⚡</span>
                <h2 className="text-sm font-bold text-[#1E3A5F]">Today's Interviews</h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-600 ml-1">{todayInterviews.length}</span>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-1">
                {todayInterviews.map((i) => {
                  const tc = TYPE_COLORS[i.type];
                  return (
                    <div key={i.id} onClick={() => setDetailIntv(detailIntv?.id === i.id ? null : i)}
                      className={`shrink-0 w-56 bg-[#F4F6F9] hover:bg-[#EBF4FF] rounded-2xl p-4 cursor-pointer transition-all border ${detailIntv?.id === i.id ? "border-[#2E86DE]" : "border-transparent"}`}>
                      <div className="flex items-center gap-2 mb-2">
                        <div className={`w-8 h-8 ${i.avatarColor} rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0`}>{i.avatar}</div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#1E3A5F] truncate">{i.candidate}</div>
                          <div className="text-[10px] text-[#6B7C93] truncate">{i.round}</div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-[#1E3A5F]">{i.time}</span>
                        <span className="text-[10px] text-[#6B7C93]">{i.duration}min</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <TypePill type={i.type} />
                        {i.link
                          ? <button onClick={(e) => { e.stopPropagation(); window.open(i.link, "_blank"); }}
                              className="text-[10px] font-bold px-2.5 py-1 bg-[#2E86DE] hover:bg-[#1a6cbf] text-white rounded-xl transition-all">Join</button>
                          : <span className="text-[10px] text-[#6B7C93]">{i.location || "—"}</span>
                        }
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── View toggle + Filter bar ── */}
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="flex items-center gap-1 bg-white border border-[#D8E2EE] rounded-xl p-1">
              {[
                { mode: "list",     label: "List",     icon: <><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></> },
                { mode: "calendar", label: "Calendar", icon: <><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></> },
              ].map(({ mode, label, icon }) => (
                <button key={mode} onClick={() => setViewMode(mode)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${viewMode === mode ? "bg-[#2E86DE] text-white shadow-sm" : "text-[#6B7C93] hover:text-[#1E3A5F]"}`}>
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{icon}</svg>
                  {label}
                </button>
              ))}
            </div>

            <select value={filterRound} onChange={(e) => setFilterRound(e.target.value)}
              className="bg-white border border-[#D8E2EE] rounded-xl px-3 py-2 text-sm text-[#1E3A5F] outline-none cursor-pointer">
              {ROUNDS.map((r) => <option key={r}>{r}</option>)}
            </select>

            <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
              className="bg-white border border-[#D8E2EE] rounded-xl px-3 py-2 text-sm text-[#1E3A5F] outline-none cursor-pointer">
              {TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>

            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-white border border-[#D8E2EE] rounded-xl px-3 py-2 text-sm text-[#1E3A5F] outline-none cursor-pointer">
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>

            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}
              className="bg-white border border-[#D8E2EE] rounded-xl px-3 py-2 text-sm text-[#1E3A5F] outline-none cursor-pointer">
              {SORT_OPT.map((s) => <option key={s}>{s}</option>)}
            </select>

            <span className="text-xs text-[#6B7C93] ml-auto">{filtered.length} interview{filtered.length !== 1 ? "s" : ""}</span>
          </div>

          {/* ── LIST VIEW + Detail Panel ── */}
          {viewMode === "list" && (
            <div className={`flex gap-5 ${detailIntv ? "xl:flex-row items-start" : ""}`}>
              <div className="flex-1 bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden min-w-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#F4F6F9] bg-[#F4F6F9]/60">
                        <th className="px-5 py-3 text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Candidate</th>
                        <th className="px-5 py-3 text-left text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider hidden lg:table-cell">Job</th>
                        <th className="px-5 py-3 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider hidden md:table-cell">Round</th>
                        <th className="px-5 py-3 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Type</th>
                        <th className="px-5 py-3 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Date & Time</th>
                        <th className="px-5 py-3 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider hidden xl:table-cell">Duration</th>
                        <th className="px-5 py-3 text-center text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Status</th>
                        <th className="px-5 py-3 text-right text-[10px] font-bold text-[#6B7C93] uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F4F6F9]">
                      {filtered.length === 0 ? (
                        <tr><td colSpan={8} className="px-5 py-16 text-center text-sm text-[#6B7C93]">No interviews match your filters.</td></tr>
                      ) : filtered.map((i) => (
                        <tr key={i.id} onClick={() => setDetailIntv(detailIntv?.id === i.id ? null : i)}
                          className={`hover:bg-[#F4F6F9]/60 transition-colors cursor-pointer group ${detailIntv?.id === i.id ? "bg-[#EBF4FF]/30" : ""}`}>
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 ${i.avatarColor} rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0`}>{i.avatar}</div>
                              <div className="min-w-0">
                                <div className="font-semibold text-[#1E3A5F] text-sm truncate">{i.candidate}</div>
                                {i.notes && <span className="text-[10px] text-amber-500">📝 Note</span>}
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3 hidden lg:table-cell">
                            <div className="text-xs text-[#6B7C93] truncate max-w-[140px]">{i.job}</div>
                          </td>
                          <td className="px-5 py-3 text-center hidden md:table-cell">
                            <span className="text-xs text-[#6B7C93] bg-[#F4F6F9] px-2.5 py-0.5 rounded-lg whitespace-nowrap">{i.round}</span>
                          </td>
                          <td className="px-5 py-3 text-center"><TypePill type={i.type} /></td>
                          <td className="px-5 py-3 text-center">
                            <div className="text-xs font-semibold text-[#1E3A5F] whitespace-nowrap">{i.time}</div>
                            <div className="text-[10px] text-[#6B7C93] whitespace-nowrap">{i.date}</div>
                          </td>
                          <td className="px-5 py-3 text-center text-xs text-[#6B7C93] hidden xl:table-cell">{i.duration}min</td>
                          <td className="px-5 py-3 text-center"><StatusBadge status={getDisplayStatus(i)} /></td>
                          <td className="px-5 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              {i.link && (getDisplayStatus(i) === "Today" || getDisplayStatus(i) === "Scheduled") && (
                                <button onClick={() => window.open(i.link, "_blank")}
                                  className="text-[10px] font-bold px-2.5 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl transition-all" title="Join">Join</button>
                              )}
                              <button onClick={() => openEdit(i)}
                                className="w-7 h-7 bg-[#EBF4FF] hover:bg-[#2E86DE] text-[#2E86DE] hover:text-white rounded-lg flex items-center justify-center transition-all" title="Edit">
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                                </svg>
                              </button>
                              <button onClick={() => { setReschedDate(i.date); setReschedTime(i.time); setReschedModal(i); }}
                                className="w-7 h-7 bg-purple-50 hover:bg-purple-500 text-purple-500 hover:text-white rounded-lg flex items-center justify-center transition-all" title="Reschedule">
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" />
                                  <polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" />
                                </svg>
                              </button>
                              {(getDisplayStatus(i) === "Today" || getDisplayStatus(i) === "Scheduled") && (
                                <button onClick={() => setCancelTarget(i)}
                                  className="w-7 h-7 bg-red-50 hover:bg-red-500 text-red-400 hover:text-white rounded-lg flex items-center justify-center transition-all" title="Cancel">
                                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
                                  </svg>
                                </button>
                              )}
                              {(getDisplayStatus(i) === "Today" || getDisplayStatus(i) === "Completed") && (
                                <button onClick={() => { setFeedbackText(i.feedback || ""); setFeedbackScore(i.feedbackScore || 3); setFeedbackModal(i); }}
                                  className="w-7 h-7 bg-amber-50 hover:bg-amber-500 text-amber-500 hover:text-white rounded-lg flex items-center justify-center transition-all" title="Feedback">
                                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                  </svg>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* ══ DETAIL PANEL ══════════════════════════════════════ */}
              {detailIntv && (
                <div className="w-80 shrink-0 bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden self-start sticky top-24">
                  <div className="px-5 py-4 border-b border-[#D8E2EE] flex items-center justify-between">
                    <span className="text-sm font-bold text-[#1E3A5F]">Interview Details</span>
                    <button onClick={() => setDetailIntv(null)} className="w-7 h-7 bg-[#F4F6F9] hover:bg-[#D8E2EE] rounded-lg flex items-center justify-center text-[#6B7C93] transition-all">
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                    </button>
                  </div>
                  <div className="p-5 space-y-4 max-h-[calc(100vh-10rem)] overflow-y-auto">
                    {/* Candidate */}
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 ${detailIntv.avatarColor} rounded-full flex items-center justify-center text-white text-lg font-bold shrink-0`}>{detailIntv.avatar}</div>
                      <div>
                        <div className="font-bold text-[#1E3A5F]">{detailIntv.candidate}</div>
                        <div className="text-xs text-[#6B7C93]">{detailIntv.job}</div>
                        <div className="mt-1 flex items-center gap-2">
                          <StatusBadge status={getDisplayStatus(detailIntv)} />
                          <TypePill type={detailIntv.type} />
                        </div>
                      </div>
                    </div>

                    {/* Schedule info */}
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { icon: "📅", label: "Date",     value: detailIntv.date       },
                        { icon: "🕐", label: "Time",     value: detailIntv.time       },
                        { icon: "⏱",  label: "Duration", value: `${detailIntv.duration} min` },
                        { icon: "🎯", label: "Round",    value: detailIntv.round      },
                        { icon: "🏢", label: "Location", value: detailIntv.location || (detailIntv.link ? "Online" : "—") },
                        { icon: "👥", label: "Interviewers", value: detailIntv.interviewers.join(", ") },
                      ].map(({ icon, label, value }) => (
                        <div key={label} className={`bg-[#F4F6F9] rounded-xl p-3 ${label === "Interviewers" ? "col-span-2" : ""}`}>
                          <div className="text-[10px] text-[#6B7C93] mb-0.5">{icon} {label}</div>
                          <div className="text-xs font-semibold text-[#1E3A5F]">{value}</div>
                        </div>
                      ))}
                    </div>

                    {/* Join link */}
                    {detailIntv.link && (
                    <button onClick={() => window.open(detailIntv.link, "_blank")}
                        className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polygon points="23 7 16 12 23 17 23 7" /><rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                        </svg>
                        Join Meeting
                      </button>
                    )}

                    {/* Notes */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-bold text-[#1E3A5F]">Interview Notes</span>
                        <button onClick={() => { setNoteText(detailIntv.notes || ""); setNoteModal(detailIntv); }} className="text-[10px] text-[#2E86DE] font-semibold hover:underline">
                          {detailIntv.notes ? "Edit" : "+ Add"}
                        </button>
                      </div>
                      {detailIntv.notes
                        ? <p className="text-xs text-[#6B7C93] bg-amber-50 border border-amber-100 rounded-xl px-3 py-2.5 leading-relaxed">{detailIntv.notes}</p>
                        : <p className="text-xs text-[#aab8cb] italic">No notes yet.</p>
                      }
                    </div>

                    {/* Feedback (if completed) */}
                    {(detailIntv.status === "Completed" && detailIntv.feedback) && (
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs font-bold text-[#1E3A5F]">Feedback</span>
                          <div className="flex items-center gap-0.5">
                            {[1,2,3,4,5].map((s) => (
                              <svg key={s} className={`w-3.5 h-3.5 ${s <= detailIntv.feedbackScore ? "fill-amber-400 text-amber-400" : "fill-none text-[#D8E2EE]"}`} viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                              </svg>
                            ))}
                          </div>
                        </div>
                        <p className="text-xs text-[#6B7C93] bg-[#F4F6F9] rounded-xl px-3 py-2.5 leading-relaxed">{detailIntv.feedback}</p>
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={() => openEdit(detailIntv)}
                        className="py-2.5 text-xs font-semibold bg-[#EBF4FF] text-[#2E86DE] hover:bg-[#2E86DE] hover:text-white rounded-xl transition-all">Edit</button>
                      <button onClick={() => { setReschedDate(detailIntv.date); setReschedTime(detailIntv.time); setReschedModal(detailIntv); }}
                        className="py-2.5 text-xs font-semibold bg-purple-50 text-purple-600 hover:bg-purple-500 hover:text-white rounded-xl transition-all">Reschedule</button>
                      {(getDisplayStatus(detailIntv) === "Today" || getDisplayStatus(detailIntv) === "Scheduled") && (
                        <button onClick={() => setCancelTarget(detailIntv)}
                          className="py-2.5 text-xs font-semibold bg-red-50 text-red-500 hover:bg-red-500 hover:text-white rounded-xl transition-all border border-red-100">Cancel</button>
                      )}
                      {(getDisplayStatus(detailIntv) === "Today" || getDisplayStatus(detailIntv) === "Completed") && (
                        <button onClick={() => { setFeedbackText(detailIntv.feedback || ""); setFeedbackScore(detailIntv.feedbackScore || 3); setFeedbackModal(detailIntv); }}
                          className="py-2.5 text-xs font-semibold bg-amber-50 text-amber-600 hover:bg-amber-500 hover:text-white rounded-xl transition-all">
                          {detailIntv.feedback ? "Edit Feedback" : "Add Feedback"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── CALENDAR VIEW ── */}
          {viewMode === "calendar" && (
            <div className="bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden">
              {/* Week strip */}
              <div className="grid grid-cols-7 border-b border-[#D8E2EE]">
                {WEEK_DAYS.map((d) => {
                  const count = interviews.filter((i) => i.date.startsWith(d.date)).length;
                  const todayShort = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" });
                  const isToday = d.date === todayShort;
                  const isSelected = calendarDay === d.date;
                  return (
                    <button key={d.date} onClick={() => setCalendarDay(d.date)}
                      className={`py-4 flex flex-col items-center gap-1 transition-all border-b-2 ${isSelected ? "border-[#2E86DE] bg-[#EBF4FF]" : "border-transparent hover:bg-[#F4F6F9]"}`}>
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${isToday ? "text-[#2E86DE]" : "text-[#6B7C93]"}`}>{d.label}</span>
                      <span className={`text-lg font-bold ${isToday ? "text-[#2E86DE]" : isSelected ? "text-[#1E3A5F]" : "text-[#6B7C93]"}`}>{d.date.split(" ")[1]}</span>
                      {count > 0 && (
                        <span className={`w-5 h-5 text-[9px] font-bold rounded-full flex items-center justify-center ${isSelected ? "bg-[#2E86DE] text-white" : "bg-[#D8E2EE] text-[#6B7C93]"}`}>{count}</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Day schedule */}
              <div className="p-6">
                <h3 className="text-sm font-bold text-[#1E3A5F] mb-4">{calendarDay}, 2026</h3>
                {calendarDayInterviews.length === 0 ? (
                  <div className="py-16 text-center text-sm text-[#6B7C93]">No interviews scheduled for this day.</div>
                ) : (
                  <div className="space-y-3">
                    {calendarDayInterviews.sort((a, b) => a.time.localeCompare(b.time)).map((i) => {
                      const tc = TYPE_COLORS[i.type];
                      return (
                        <div key={i.id} onClick={() => setDetailIntv(detailIntv?.id === i.id ? null : i)}
                          className={`flex items-center gap-4 p-4 rounded-2xl border cursor-pointer transition-all hover:shadow-md ${detailIntv?.id === i.id ? "border-[#2E86DE] bg-[#EBF4FF]/40" : "border-[#D8E2EE] hover:border-[#2E86DE]/30"}`}>
                          <div className="w-16 text-center shrink-0">
                            <div className="text-sm font-bold text-[#1E3A5F]">{i.time}</div>
                            <div className="text-[10px] text-[#6B7C93]">{i.duration}min</div>
                          </div>
                          <div className={`w-1 self-stretch rounded-full shrink-0 ${tc.bg.replace("bg-", "bg-")}`} style={{ background: TYPE_COLORS[i.type] === TYPE_COLORS.Video ? "#2E86DE" : i.type === "Phone" ? "#10B981" : "#8B5CF6" }} />
                          <div className={`w-9 h-9 ${i.avatarColor} rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0`}>{i.avatar}</div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-[#1E3A5F] text-sm">{i.candidate}</span>
                              <StatusBadge status={i.status} />
                            </div>
                            <div className="text-xs text-[#6B7C93] mt-0.5">{i.round} · {i.job}</div>
                            <div className="text-[10px] text-[#aab8cb] mt-0.5">with {i.interviewers.join(", ")}</div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <TypePill type={i.type} />
                            {i.link && (
                              <button onClick={(e) => { e.stopPropagation(); window.open(i.link, "_blank"); }}
                                className="text-[10px] font-bold px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl transition-all">Join</button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>

        {/* ── Footer ── */}
        <footer className="bg-white border-t border-[#D8E2EE] px-6 py-4 flex items-center justify-between text-xs text-[#6B7C93]">
          <span>© 2026 TalentBridge · Recruiter Portal · All rights reserved</span>
          <div className="flex items-center gap-4">
            <a href="#" className="hover:text-[#2E86DE] transition-colors">Help</a>
            <a href="#" className="hover:text-[#2E86DE] transition-colors">Privacy</a>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full inline-block animate-pulse" />
              All systems operational
            </span>
          </div>
        </footer>
      </div>

      {/* ══ SCHEDULE / EDIT MODAL ════════════════════════════════════ */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setModalOpen(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-5 border-b border-[#D8E2EE] flex items-center justify-between sticky top-0 bg-white z-10">
              <h3 className="text-base font-bold text-[#1E3A5F]">{editIntv ? "Edit Interview" : "Schedule Interview"}</h3>
              <button onClick={() => setModalOpen(false)} className="w-7 h-7 bg-[#F4F6F9] hover:bg-[#D8E2EE] rounded-lg flex items-center justify-center text-[#6B7C93] transition-all">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-[#1E3A5F] mb-1.5">Candidate Name <span className="text-red-400">*</span></label>
                  <input value={form.candidate} onChange={(e) => f("candidate", e.target.value)} placeholder="e.g. Sarah Johnson"
                    className="w-full border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl px-4 py-2.5 text-sm outline-none transition-colors text-[#1E3A5F]" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-[#1E3A5F] mb-1.5">Job Role <span className="text-red-400">*</span></label>
                  <input value={form.job} onChange={(e) => f("job", e.target.value)} placeholder="e.g. Senior Frontend Developer"
                    className="w-full border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl px-4 py-2.5 text-sm outline-none transition-colors text-[#1E3A5F]" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1E3A5F] mb-1.5">Interview Round</label>
                  <select value={form.round} onChange={(e) => f("round", e.target.value)}
                    className="w-full border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl px-4 py-2.5 text-sm outline-none transition-colors text-[#1E3A5F]">
                    {ROUNDS.filter((r) => r !== "All Rounds").map((r) => <option key={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1E3A5F] mb-1.5">Interview Type</label>
                  <select value={form.type} onChange={(e) => f("type", e.target.value)}
                    className="w-full border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl px-4 py-2.5 text-sm outline-none transition-colors text-[#1E3A5F]">
                    {TYPES.filter((t) => t !== "All Types").map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1E3A5F] mb-1.5">Date <span className="text-red-400">*</span></label>
                  <input type="text" value={form.date} onChange={(e) => f("date", e.target.value)} placeholder="e.g. Feb 25, 2026"
                    className="w-full border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl px-4 py-2.5 text-sm outline-none transition-colors text-[#1E3A5F]" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1E3A5F] mb-1.5">Time <span className="text-red-400">*</span></label>
                  <input type="text" value={form.time} onChange={(e) => f("time", e.target.value)} placeholder="e.g. 02:00 PM"
                    className="w-full border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl px-4 py-2.5 text-sm outline-none transition-colors text-[#1E3A5F]" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1E3A5F] mb-1.5">Duration (min)</label>
                  <select value={form.duration} onChange={(e) => f("duration", Number(e.target.value))}
                    className="w-full border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl px-4 py-2.5 text-sm outline-none transition-colors text-[#1E3A5F]">
                    {[15, 30, 45, 60, 90, 120].map((d) => <option key={d} value={d}>{d} min</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1E3A5F] mb-1.5">Location (in-person)</label>
                  <input value={form.location} onChange={(e) => f("location", e.target.value)} placeholder="e.g. HQ Room 4A"
                    className="w-full border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl px-4 py-2.5 text-sm outline-none transition-colors text-[#1E3A5F]" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-[#1E3A5F] mb-1.5">Meeting Link</label>
                  <input value={form.link} onChange={(e) => f("link", e.target.value)} placeholder="https://meet.google.com/…"
                    className="w-full border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl px-4 py-2.5 text-sm outline-none transition-colors text-[#1E3A5F]" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-[#1E3A5F] mb-1.5">Interviewers (comma-separated)</label>
                  <input value={form.interviewers} onChange={(e) => f("interviewers", e.target.value)} placeholder="e.g. Rachel Chen, Sara Lin"
                    className="w-full border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl px-4 py-2.5 text-sm outline-none transition-colors text-[#1E3A5F]" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-[#1E3A5F] mb-1.5">Notes</label>
                  <textarea value={form.notes} onChange={(e) => f("notes", e.target.value)} rows={3} placeholder="Preparation notes, topics to cover…"
                    className="w-full border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl px-4 py-3 text-sm outline-none transition-colors text-[#1E3A5F] resize-none placeholder-[#aab8cb]" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setModalOpen(false)} className="flex-1 border border-[#D8E2EE] text-[#6B7C93] hover:bg-[#F4F6F9] text-sm font-semibold py-3 rounded-xl transition-all">Cancel</button>
                <button onClick={saveInterview} disabled={apiLoading} className="flex-1 bg-[#2E86DE] hover:bg-[#1a6cbf] disabled:opacity-60 text-white text-sm font-semibold py-3 rounded-xl transition-all shadow-md shadow-[#2E86DE]/20">
                  {apiLoading ? "Saving…" : editIntv ? "Save Changes" : "Schedule Interview"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══ RESCHEDULE MODAL ═════════════════════════════════════════ */}
      {reschedModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setReschedModal(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-[#1E3A5F] mb-1">Reschedule Interview</h3>
            <p className="text-xs text-[#6B7C93] mb-4">Rescheduling for <span className="font-semibold text-[#1E3A5F]">{reschedModal.candidate}</span></p>
            <div className="space-y-3 mb-4">
              <div>
                <label className="block text-xs font-bold text-[#1E3A5F] mb-1.5">New Date</label>
                <input type="text" value={reschedDate} onChange={(e) => setReschedDate(e.target.value)} placeholder="e.g. Feb 26, 2026"
                  className="w-full border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl px-4 py-2.5 text-sm outline-none transition-colors text-[#1E3A5F]" />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1E3A5F] mb-1.5">New Time</label>
                <input type="text" value={reschedTime} onChange={(e) => setReschedTime(e.target.value)} placeholder="e.g. 03:00 PM"
                  className="w-full border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl px-4 py-2.5 text-sm outline-none transition-colors text-[#1E3A5F]" />
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setReschedModal(null)} className="flex-1 border border-[#D8E2EE] text-[#6B7C93] hover:bg-[#F4F6F9] text-sm font-semibold py-2.5 rounded-xl transition-all">Cancel</button>
              <button onClick={saveReschedule} className="flex-1 bg-purple-500 hover:bg-purple-600 text-white text-sm font-semibold py-2.5 rounded-xl transition-all">Reschedule</button>
            </div>
          </div>
        </div>
      )}

      {/* ══ CANCEL MODAL ═════════════════════════════════════════════ */}
      {cancelTarget && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setCancelTarget(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
            <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center mb-4 mx-auto">
              <svg className="w-6 h-6 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            </div>
            <h3 className="text-base font-bold text-[#1E3A5F] text-center mb-2">Cancel Interview?</h3>
            <p className="text-sm text-[#6B7C93] text-center mb-6">
              Cancel the interview with <span className="font-semibold text-[#1E3A5F]">{cancelTarget.candidate}</span> scheduled for <span className="font-semibold text-[#1E3A5F]">{cancelTarget.date} at {cancelTarget.time}</span>?
            </p>
            <div className="flex gap-3">
              <button onClick={() => setCancelTarget(null)} className="flex-1 border border-[#D8E2EE] text-[#6B7C93] hover:bg-[#F4F6F9] text-sm font-semibold py-2.5 rounded-xl transition-all">Keep It</button>
              <button onClick={confirmCancel} className="flex-1 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold py-2.5 rounded-xl transition-all shadow-md shadow-red-500/20">Cancel Interview</button>
            </div>
          </div>
        </div>
      )}

      {/* ══ NOTE MODAL ═══════════════════════════════════════════════ */}
      {noteModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setNoteModal(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#1E3A5F]">Interview Notes</h3>
                <p className="text-xs text-[#6B7C93] mt-0.5">For {noteModal.candidate} — {noteModal.round}</p>
              </div>
              <button onClick={() => setNoteModal(null)} className="w-7 h-7 bg-[#F4F6F9] hover:bg-[#D8E2EE] rounded-lg flex items-center justify-center text-[#6B7C93] transition-all">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <textarea value={noteText} onChange={(e) => setNoteText(e.target.value)} rows={5}
              placeholder="Prep notes, questions to ask, topics to cover…"
              className="w-full border border-[#D8E2EE] rounded-xl px-4 py-3 text-sm text-[#1E3A5F] placeholder-[#aab8cb] outline-none focus:border-[#2E86DE] transition-colors resize-none mb-4" />
            <div className="flex gap-3">
              <button onClick={() => setNoteModal(null)} className="flex-1 border border-[#D8E2EE] text-[#6B7C93] hover:bg-[#F4F6F9] text-sm font-semibold py-2.5 rounded-xl transition-all">Cancel</button>
              <button onClick={saveNote} className="flex-1 bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold py-2.5 rounded-xl transition-all shadow-md shadow-[#2E86DE]/20">Save Notes</button>
            </div>
          </div>
        </div>
      )}

      {/* ══ FEEDBACK MODAL ═══════════════════════════════════════════ */}
      {feedbackModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setFeedbackModal(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#1E3A5F]">Interview Feedback</h3>
                <p className="text-xs text-[#6B7C93] mt-0.5">For {feedbackModal.candidate} — {feedbackModal.round}</p>
              </div>
              <button onClick={() => setFeedbackModal(null)} className="w-7 h-7 bg-[#F4F6F9] hover:bg-[#D8E2EE] rounded-lg flex items-center justify-center text-[#6B7C93] transition-all">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="mb-4">
              <label className="block text-xs font-bold text-[#1E3A5F] mb-2">Rating</label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} onClick={() => setFeedbackScore(s)}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all text-lg ${s <= feedbackScore ? "bg-amber-400 text-white shadow-sm" : "bg-[#F4F6F9] text-[#aab8cb] hover:bg-amber-100"}`}>
                    ★
                  </button>
                ))}
                <span className="text-sm font-bold text-[#1E3A5F] ml-2">{["", "Poor", "Fair", "Good", "Great", "Excellent"][feedbackScore]}</span>
              </div>
            </div>
            <div className="mb-4">
              <label className="block text-xs font-bold text-[#1E3A5F] mb-1.5">Feedback Notes</label>
              <textarea value={feedbackText} onChange={(e) => setFeedbackText(e.target.value)} rows={5}
                placeholder="Overall impression, strengths, areas of concern, recommendation…"
                className="w-full border border-[#D8E2EE] rounded-xl px-4 py-3 text-sm text-[#1E3A5F] placeholder-[#aab8cb] outline-none focus:border-[#2E86DE] transition-colors resize-none" />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setFeedbackModal(null)} className="flex-1 border border-[#D8E2EE] text-[#6B7C93] hover:bg-[#F4F6F9] text-sm font-semibold py-2.5 rounded-xl transition-all">Cancel</button>
              <button onClick={saveFeedback} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold py-2.5 rounded-xl transition-all shadow-md shadow-amber-500/20">Submit Feedback</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecruiterInterviews;

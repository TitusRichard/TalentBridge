import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getProfileAPI, updateProfileAPI, changePasswordAPI, uploadProfileImageAPI } from "../services/allAPIs";
import { serverURL } from "../services/serverURL";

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

// ── Helpers ────────────────────────────────────────────────────────
const Toggle = ({ checked, onChange }) => (
  <button onClick={() => onChange(!checked)}
    className={`relative w-10 h-5.5 rounded-full transition-all duration-200 shrink-0 ${checked ? "bg-[#2E86DE]" : "bg-[#D8E2EE]"}`}
    style={{ height: "22px", width: "42px" }}>
    <span className={`absolute top-0.5 w-4.5 h-4.5 bg-white rounded-full shadow transition-all duration-200 ${checked ? "left-5.5" : "left-0.5"}`}
      style={{ width: "18px", height: "18px" }} />
  </button>
);


const Field = ({ label, hint, children }) => (
  <div className="flex items-start justify-between gap-6 py-3.5 border-b border-[#F4F6F9] last:border-0">
    <div className="min-w-0">
      <div className="text-sm font-medium text-[#1E3A5F]">{label}</div>
      {hint && <div className="text-xs text-[#6B7C93] mt-0.5">{hint}</div>}
    </div>
    <div className="shrink-0">{children}</div>
  </div>
);

const Input = ({ value, onChange, placeholder, type = "text", className = "" }) => (
  <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
    className={`bg-[#F4F6F9] border border-[#D8E2EE] focus:border-[#2E86DE] focus:ring-2 focus:ring-[#2E86DE]/10 rounded-xl px-3 py-2 text-sm text-[#1E3A5F] outline-none transition-all placeholder-[#aab8cb] ${className}`} />
);

const Select = ({ value, onChange, options, className = "" }) => (
  <select value={value} onChange={(e) => onChange(e.target.value)}
    className={`bg-[#F4F6F9] border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl px-3 py-2 text-sm text-[#1E3A5F] outline-none transition-all cursor-pointer ${className}`}>
    {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
  </select>
);

const SectionCard = ({ title, icon, children, id }) => (
  <div id={id} className="bg-white rounded-2xl border border-[#D8E2EE] overflow-hidden shadow-sm">
    <div className="px-6 py-4 border-b border-[#F4F6F9] flex items-center gap-3">
      <span className="text-xl">{icon}</span>
      <h2 className="text-base font-bold text-[#1E3A5F]">{title}</h2>
    </div>
    <div className="px-6 py-2">{children}</div>
  </div>
);

// ── Toast ──────────────────────────────────────────────────────────
const Toast = ({ msg, onClose }) => (
  <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-[#1E3A5F] text-white px-5 py-3.5 rounded-2xl shadow-2xl animate-bounce-in">
    <span className="text-lg">✅</span>
    <span className="text-sm font-medium">{msg}</span>
    <button onClick={onClose} className="ml-2 text-white/60 hover:text-white text-lg leading-none">&times;</button>
  </div>
);

// ══════════════════════════════════════════════════════════════════
const RecruiterSettings = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeNav,   setActiveNav]   = useState("Settings");
  const [activeSection, setActiveSection] = useState("profile");
  const [toast, setToast] = useState(null);

  // ─ Seed from sessionStorage so fields are pre-filled immediately ─
  const _stored = JSON.parse(sessionStorage.getItem("user") || "{}");
  const _nameParts = (_stored?.name || "").split(" ");

  // ─ Profile ─────────────────────────────────────────────────────
  const [firstName,  setFirstName]  = useState(_nameParts[0] || "");
  const [lastName,   setLastName]   = useState(_nameParts.slice(1).join(" ") || "");
  const [title,      setTitle]      = useState(_stored?.currentJobTitle || "");
  const [email,      setEmail]      = useState(_stored?.email || "");
  const [phone,      setPhone]      = useState(_stored?.phone || "");
  const [location,   setLocation]   = useState(_stored?.address || "");
  const [bio,        setBio]        = useState(_stored?.bio || "");
  const [linkedin,   setLinkedin]   = useState(_stored?.linkedIn || "");
  const [avatarColor, setAvatarColor] = useState("#2E86DE");
  const [profileImage, setProfileImage] = useState(_stored?.profileImage || "");
  const [imageUploading, setImageUploading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);

  // ─ Company ─────────────────────────────────────────────────────
  const [company,    setCompany]    = useState(_stored?.currentCompany || "");
  const [companyUrl, setCompanyUrl] = useState("");
  const [department, setDepartment] = useState("");
  const [teamSize,   setTeamSize]   = useState("enterprise");

  // ─ Password ────────────────────────────────────────────────────
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword,     setNewPassword]     = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwdError,        setPwdError]        = useState("");
  const [pwdLoading,      setPwdLoading]      = useState(false);

  // ─ Computed display ────────────────────────────────────────────
  const userName     = `${firstName} ${lastName}`.trim() || "Recruiter";
  const userInitials = userName.split(" ").filter(Boolean).map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "RC";

  // ─ Notifications (persisted to localStorage) ───────────────────
  const _savedNotifs = JSON.parse(localStorage.getItem("recruiter_notifs") || "null");
  const [notifs, setNotifs] = useState(_savedNotifs || {
    newApplication:     true,
    applicationStatus:  true,
    interviewReminder:  true,
    interviewFeedback:  true,
    candidateMessage:   true,
    offerUpdate:        false,
    weeklyDigest:       true,
    systemAlerts:       false,
    desktopPush:        true,
    emailSummary:       true,
    smsAlerts:          false,
  });
  const setNotif = (k, v) => setNotifs((n) => ({ ...n, [k]: v }));

  // ─ Interview Preferences (persisted to localStorage) ──────────
  const _savedInt = JSON.parse(localStorage.getItem("recruiter_interview_defaults") || "null");
  const [defaultDuration, setDefaultDuration] = useState(_savedInt?.defaultDuration || "60");
  const [defaultType,     setDefaultType]     = useState(_savedInt?.defaultType     || "Video");
  const [defaultPlatform, setDefaultPlatform] = useState(_savedInt?.defaultPlatform || "Google Meet");
  const [bufferTime,      setBufferTime]       = useState(_savedInt?.bufferTime     || "15");
  const [autoReminder,    setAutoReminder]     = useState(_savedInt?.autoReminder   ?? true);
  const [reminderHours,   setReminderHours]    = useState(_savedInt?.reminderHours  || "24");
  const [autoFeedback,    setAutoFeedback]     = useState(_savedInt?.autoFeedback   ?? true);
  const [calendarSync,    setCalendarSync]     = useState(_savedInt?.calendarSync   || "google");

  // ─ Blackout Days ───────────────────────────────────────────────
  const [blackoutDays,       setBlackoutDays]      = useState([]);
  const [blackoutInput,      setBlackoutInput]     = useState("");
  const [showBlackoutInput,  setShowBlackoutInput] = useState(false);
  const removeBlackout = (day) => setBlackoutDays((prev) => prev.filter((d) => d !== day));
  const addBlackout    = () => {
    const v = blackoutInput.trim();
    if (v && !blackoutDays.includes(v)) setBlackoutDays((prev) => [...prev, v]);
    setBlackoutInput("");
    setShowBlackoutInput(false);
  };

  // ─ Email Templates ─────────────────────────────────────────────
  const [templates, setTemplates] = useState([
    { id: 1, name: "Interview Invite",     subject: "Interview Invitation — {{role}} at Stripe", body: "Hi {{name}},\n\nWe'd love to invite you for an interview for the {{role}} position.\n\nDate: {{date}}\nTime: {{time}}\nFormat: {{type}}\nMeeting Link: {{link}}\n\nPlease confirm your availability by replying to this email.\n\nBest,\nRachel Chen\nSenior Recruiter · Stripe Inc." },
    { id: 2, name: "Application Received", subject: "We received your application — {{role}}",   body: "Hi {{name}},\n\nThank you for applying for the {{role}} position at Stripe. We've received your application and will review it within 3–5 business days.\n\nWe'll keep you updated on your application status.\n\nBest regards,\nRachel Chen\nStripe Recruiting Team" },
    { id: 3, name: "Offer Letter",         subject: "Congratulations! Offer for {{role}} at Stripe", body: "Hi {{name}},\n\nWe are thrilled to extend an offer for the {{role}} position at Stripe.\n\nPlease review the attached offer letter and sign by {{deadline}}.\n\nLooking forward to welcoming you to the team!\n\nWarm regards,\nRachel Chen\nSenior Recruiter · Stripe Inc." },
    { id: 4, name: "Rejection Notice",     subject: "Update on your application — {{role}}",      body: "Hi {{name}},\n\nThank you for your interest in the {{role}} role at Stripe. After careful consideration, we've decided to move forward with other candidates.\n\nWe appreciate your time and wish you the best in your job search.\n\nSincerely,\nRachel Chen\nStripe Recruiting Team" },
  ]);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [tplName,   setTplName]   = useState("");
  const [tplSubject, setTplSubject] = useState("");
  const [tplBody,   setTplBody]   = useState("");

  const openTemplate = (tpl) => {
    setEditingTemplate(tpl.id);
    setTplName(tpl.name);
    setTplSubject(tpl.subject);
    setTplBody(tpl.body);
  };
  const saveTemplate = () => {
    setTemplates((prev) => {
      const exists = prev.some((t) => t.id === editingTemplate);
      if (exists) {
        return prev.map((t) => t.id === editingTemplate ? { ...t, name: tplName, subject: tplSubject, body: tplBody } : t);
      }
      return [...prev, { id: editingTemplate, name: tplName, subject: tplSubject, body: tplBody }];
    });
    setEditingTemplate(null);
    showToast("Template saved.");
  };

  // ─ Integrations ────────────────────────────────────────────────
  const [integrations, setIntegrations] = useState([
    { id: "google",    name: "Google Calendar",  icon: "📅", desc: "Sync interviews with your Google Calendar",   connected: true  },
    { id: "outlook",   name: "Microsoft Outlook", icon: "📧", desc: "Sync emails and calendar via Outlook",        connected: false },
    { id: "slack",     name: "Slack",             icon: "💬", desc: "Receive recruiter alerts in Slack channels",  connected: true  },
    { id: "greenhouse",name: "Greenhouse ATS",    icon: "🌱", desc: "Import/export candidate data with Greenhouse",connected: false },
    { id: "linkedin",  name: "LinkedIn Recruiter",icon: "🔗", desc: "Source candidates directly from LinkedIn",    connected: true  },
    { id: "zoom",      name: "Zoom",              icon: "🎥", desc: "Auto-generate Zoom links for video interviews",connected: false },
  ]);
  const toggleIntegration = (id) =>
    setIntegrations((prev) => prev.map((i) => i.id === id ? { ...i, connected: !i.connected } : i));

  // ─ Privacy / Security ──────────────────────────────────────────
  const [twoFactor,      setTwoFactor]      = useState(true);
  const [sessionTimeout, setSessionTimeout] = useState("60");
  const [profileVisible, setProfileVisible] = useState(true);
  const [activityLog,    setActivityLog]    = useState(true);
  const [dataDownload,   setDataDownload]   = useState(false);

  // ─ Appearance (persisted to localStorage) ─────────────────────
  const _savedApp = JSON.parse(localStorage.getItem("recruiter_appearance") || "null");
  const [theme,       setTheme]       = useState(_savedApp?.theme      || "light");
  const [density,     setDensity]     = useState(_savedApp?.density    || "comfortable");
  const [language,    setLanguage]    = useState(_savedApp?.language   || "en");
  const [timezone,    setTimezone]    = useState(_savedApp?.timezone   || "America/Los_Angeles");
  const [dateFormat,  setDateFormat]  = useState(_savedApp?.dateFormat || "MMM D, YYYY");
  const [timeFormat,  setTimeFormat]  = useState(_savedApp?.timeFormat || "12h");

  // ─ Fetch fresh profile from API on mount ──────────────────────
  useEffect(() => {
    getProfileAPI().then((res) => {
      if (res?.status === 200) {
        const u = res.data.user;
        const parts = (u.name || "").split(" ");
        setFirstName(parts[0] || "");
        setLastName(parts.slice(1).join(" ") || "");
        setTitle(u.currentJobTitle || "");
        setEmail(u.email || "");
        setPhone(u.phone || "");
        setLocation(u.address || "");
        setBio(u.bio || "");
        setLinkedin(u.linkedIn || "");
        setCompany(u.currentCompany || "");
        setProfileImage(u.profileImage || "");
        sessionStorage.setItem("user", JSON.stringify(u));
      }
    }).catch(() => {});
  }, []);

  // ─ Save helpers ────────────────────────────────────────────────
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageUploading(true);
    try {
      const formData = new FormData();
      formData.append("profileImage", file);
      const res = await uploadProfileImageAPI(formData);
      if (res?.status === 200) {
        const newImage = res.data.user.profileImage;
        setProfileImage(newImage);
        const stored = JSON.parse(sessionStorage.getItem("user") || "{}");
        sessionStorage.setItem("user", JSON.stringify({ ...stored, profileImage: newImage }));
        showToast("Profile image updated");
      } else {
        showToast("Failed to upload image");
      }
    } catch {
      showToast("Failed to upload image");
    } finally {
      setImageUploading(false);
    }
  };

  const saveProfile = async () => {
    setProfileLoading(true);
    try {
      const res = await updateProfileAPI({
        name:           `${firstName} ${lastName}`.trim(),
        phone,
        address:        location,
        currentJobTitle: title,
        bio,
        linkedIn:       linkedin,
        currentCompany: company,
      });
      if (res?.status === 200) {
        sessionStorage.setItem("user", JSON.stringify(res.data.user));
        showToast("Profile saved successfully.");
      } else {
        showToast(res?.data?.message || "Failed to save profile.");
      }
    } catch { showToast("Failed to save profile."); }
    finally  { setProfileLoading(false); }
  };

  const saveCompany = async () => {
    setProfileLoading(true);
    try {
      const res = await updateProfileAPI({ currentCompany: company });
      if (res?.status === 200) {
        sessionStorage.setItem("user", JSON.stringify(res.data.user));
        showToast("Company info saved.");
      } else {
        showToast(res?.data?.message || "Failed to save company info.");
      }
    } catch { showToast("Failed to save company info."); }
    finally  { setProfileLoading(false); }
  };

  const handleChangePassword = async () => {
    setPwdError("");
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPwdError("All fields are required."); return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError("New passwords do not match."); return;
    }
    if (newPassword.length < 6) {
      setPwdError("Password must be at least 6 characters."); return;
    }
    setPwdLoading(true);
    try {
      const res = await changePasswordAPI({ currentPassword, newPassword });
      if (res?.status === 200) {
        setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
        showToast("Password updated successfully.");
      } else {
        setPwdError(res?.data?.message || "Failed to update password.");
      }
    } catch { setPwdError("Failed to update password."); }
    finally  { setPwdLoading(false); }
  };

  const saveNotifications = () => {
    localStorage.setItem("recruiter_notifs", JSON.stringify(notifs));
    showToast("Notification preferences saved.");
  };

  const saveInterviewDefaults = () => {
    localStorage.setItem("recruiter_interview_defaults", JSON.stringify({
      defaultDuration, defaultType, defaultPlatform, bufferTime,
      autoReminder, reminderHours, autoFeedback, calendarSync,
    }));
    showToast("Interview defaults saved.");
  };

  const saveAppearance = () => {
    localStorage.setItem("recruiter_appearance", JSON.stringify({
      theme, density, language, timezone, dateFormat, timeFormat,
    }));
    showToast("Appearance settings saved.");
  };

  const SECTIONS = [
    { id: "profile",       label: "Profile",             icon: "👤" },
    { id: "company",       label: "Company",             icon: "🏢" },
    { id: "notifications", label: "Notifications",        icon: "🔔" },
    { id: "interviews",    label: "Interview Defaults",   icon: "📅" },
    { id: "templates",     label: "Email Templates",      icon: "✉️" },
    { id: "integrations",  label: "Integrations",         icon: "🔌" },
    { id: "appearance",    label: "Appearance",           icon: "🎨" },
    { id: "privacy",       label: "Privacy & Security",   icon: "🛡️" },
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

        {sidebarOpen && (
          <div className="mx-3 mt-4 mb-2 px-3 py-2 bg-white/10 rounded-xl">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-[#2E86DE] rounded-md flex items-center justify-center text-white text-xs font-bold shrink-0">
                {company ? company[0].toUpperCase() : "R"}
              </div>
              <div className="min-w-0">
                <div className="text-white text-[11px] font-semibold truncate">{company || "My Company"}</div>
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
                <span className={`w-5 h-5 text-white text-[9px] font-bold rounded-full flex items-center justify-center shrink-0 ${activeNav === label ? "bg-white/30" : "bg-[#2E86DE]"}`}>
                  {badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className={`p-3 border-t border-white/10 ${sidebarOpen ? "flex items-center gap-3" : "flex justify-center"}`}>
          <div className="w-8 h-8 bg-[#2E86DE] rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">{userInitials}</div>
          {sidebarOpen && (
            <div className="min-w-0">
              <div className="text-white text-xs font-semibold truncate">{userName}</div>
              <div className="text-white/40 text-[10px] truncate">{title || "Recruiter"}</div>
            </div>
          )}
        </div>
      </aside>

      {/* ══ MAIN ═════════════════════════════════════════════════════ */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Top bar */}
        <header className="h-16 bg-white border-b border-[#D8E2EE] flex items-center px-6 gap-4 shrink-0">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-[#6B7C93] hover:text-[#1E3A5F] transition-colors shrink-0">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-bold text-[#1E3A5F]">Settings</h1>
            <p className="text-xs text-[#6B7C93]">Manage your recruiter profile, preferences, and integrations</p>
          </div>
          <div className="flex items-center gap-3">
            <button className="relative w-9 h-9 bg-[#F4F6F9] hover:bg-[#EBF4FF] rounded-xl flex items-center justify-center text-[#6B7C93] hover:text-[#2E86DE] transition-all">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-[#2E86DE] text-white text-[8px] font-bold rounded-full flex items-center justify-center">4</span>
            </button>
            <div className="w-9 h-9 bg-[#2E86DE] rounded-xl flex items-center justify-center text-white text-xs font-bold">{userInitials}</div>
          </div>
        </header>

        {/* Body */}
        <div className="flex flex-1 min-h-0 overflow-hidden">

          {/* Settings Nav */}
          <aside className="w-52 shrink-0 bg-white border-r border-[#D8E2EE] overflow-y-auto py-4 px-3">
            <p className="text-[10px] font-bold text-[#aab8cb] uppercase tracking-widest px-3 mb-2">Settings</p>
            {SECTIONS.map(({ id, label, icon }) => (
              <button key={id} onClick={() => setActiveSection(id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm transition-all mb-0.5
                  ${activeSection === id ? "bg-[#EBF4FF] text-[#2E86DE] font-semibold" : "text-[#6B7C93] hover:bg-[#F4F6F9] hover:text-[#1E3A5F]"}`}>
                <span className="text-base">{icon}</span>
                {label}
              </button>
            ))}
          </aside>

          {/* Settings Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">

            {/* ── PROFILE ─────────────────────────────────────── */}
            {activeSection === "profile" && (
              <>
                <SectionCard title="Your Profile" icon="👤" id="profile">
                  {/* Avatar */}
                  <div className="py-5 flex items-center gap-5">
                    <div className="relative">
                      {profileImage && !profileImage.includes("flaticon") ? (
                        <img
                          src={profileImage.startsWith("http") ? profileImage : `${serverURL}/uploads/${profileImage}`}
                          alt="Profile"
                          className="w-20 h-20 rounded-2xl object-cover shadow-lg"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-white text-3xl font-bold shadow-lg" style={{ backgroundColor: avatarColor }}>
                          {userInitials}
                        </div>
                      )}
                      <label className="absolute -bottom-1 -right-1 w-6 h-6 bg-white border-2 border-[#D8E2EE] rounded-full flex items-center justify-center text-xs cursor-pointer hover:border-[#2E86DE] transition-colors">
                        {imageUploading ? "⏳" : "✏️"}
                        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={handleImageUpload} disabled={imageUploading} />
                      </label>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#1E3A5F]">{firstName} {lastName}</p>
                      <p className="text-xs text-[#6B7C93] mb-1">{title} · {company}</p>
                      <p className="text-xs text-[#6B7C93]">Click the pencil icon to upload a profile photo</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pb-4">
                    <div>
                      <label className="text-xs font-semibold text-[#6B7C93] block mb-1">First Name</label>
                      <Input value={firstName} onChange={setFirstName} placeholder="First name" className="w-full" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Last Name</label>
                      <Input value={lastName} onChange={setLastName} placeholder="Last name" className="w-full" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Job Title</label>
                      <Input value={title} onChange={setTitle} placeholder="e.g. Senior Recruiter" className="w-full" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Location</label>
                      <Input value={location} onChange={setLocation} placeholder="City, State" className="w-full" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Email Address</label>
                      <Input type="email" value={email} onChange={setEmail} placeholder="you@company.com" className="w-full" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Phone Number</label>
                      <Input value={phone} onChange={setPhone} placeholder="+1 (555) 000-0000" className="w-full" />
                    </div>
                    <div className="col-span-2">
                      <label className="text-xs font-semibold text-[#6B7C93] block mb-1">LinkedIn Profile</label>
                      <Input value={linkedin} onChange={setLinkedin} placeholder="linkedin.com/in/yourname" className="w-full" />
                    </div>
                    <div className="col-span-2">
                      <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Bio</label>
                      <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} placeholder="A brief bio visible to candidates…"
                        className="w-full bg-[#F4F6F9] border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl px-3 py-2 text-sm text-[#1E3A5F] outline-none transition-all placeholder-[#aab8cb] resize-none leading-relaxed" />
                    </div>
                  </div>

                  <div className="flex justify-end pb-3">
                    <button onClick={saveProfile} disabled={profileLoading}
                      className="px-5 py-2.5 bg-[#2E86DE] hover:bg-[#1a6cbf] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-all shadow-md shadow-[#2E86DE]/20">
                      {profileLoading ? "Saving…" : "Save Profile"}
                    </button>
                  </div>
                </SectionCard>

                <SectionCard title="Change Password" icon="🔑" id="password">
                  <div className="grid grid-cols-1 gap-4 py-4 max-w-md">
                    <div>
                      <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Current Password</label>
                      <Input type="password" value={currentPassword} onChange={setCurrentPassword} placeholder="••••••••" className="w-full" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#6B7C93] block mb-1">New Password</label>
                      <Input type="password" value={newPassword} onChange={setNewPassword} placeholder="••••••••" className="w-full" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Confirm New Password</label>
                      <Input type="password" value={confirmPassword} onChange={setConfirmPassword} placeholder="••••••••" className="w-full" />
                    </div>
                    {pwdError && <p className="text-xs text-red-500 font-medium">{pwdError}</p>}
                    <button onClick={handleChangePassword} disabled={pwdLoading}
                      className="px-5 py-2.5 bg-[#1E3A5F] hover:bg-[#0f2240] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-all w-fit">
                      {pwdLoading ? "Updating…" : "Update Password"}
                    </button>
                  </div>
                </SectionCard>
              </>
            )}

            {/* ── COMPANY ─────────────────────────────────────── */}
            {activeSection === "company" && (
              <SectionCard title="Company Information" icon="🏢" id="company">
                <div className="grid grid-cols-2 gap-4 py-4">
                  <div className="col-span-2 flex items-center gap-4 pb-2 border-b border-[#F4F6F9]">
                    <div className="w-16 h-16 bg-[#2E86DE] rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-md">
                      {company ? company[0].toUpperCase() : "?"}
                    </div>
                    <div>
                      <div className="font-bold text-[#1E3A5F] text-base">{company || "—"}</div>
                      <div className="text-xs text-[#6B7C93]">{companyUrl || "company website"}</div>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Company Name</label>
                    <Input value={company} onChange={setCompany} placeholder="Company" className="w-full" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Company Website</label>
                    <Input value={companyUrl} onChange={setCompanyUrl} placeholder="company.com" className="w-full" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Department</label>
                    <Input value={department} onChange={setDepartment} placeholder="e.g. Engineering Talent" className="w-full" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Team Size</label>
                    <Select value={teamSize} onChange={setTeamSize} className="w-full" options={[
                      { value: "startup",    label: "1–10 (Startup)"   },
                      { value: "small",      label: "11–50 (Small)"    },
                      { value: "medium",     label: "51–200 (Medium)"  },
                      { value: "large",      label: "201–500 (Large)"  },
                      { value: "enterprise", label: "500+ (Enterprise)" },
                    ]} />
                  </div>
                </div>
                <div className="flex justify-end pb-3">
                  <button onClick={saveCompany} disabled={profileLoading}
                    className="px-5 py-2.5 bg-[#2E86DE] hover:bg-[#1a6cbf] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-all shadow-md shadow-[#2E86DE]/20">
                    {profileLoading ? "Saving…" : "Save Company Info"}
                  </button>
                </div>
              </SectionCard>
            )}

            {/* ── NOTIFICATIONS ───────────────────────────────── */}
            {activeSection === "notifications" && (
              <>
                <SectionCard title="Application Notifications" icon="📋" id="notif-app">
                  <Field label="New Application Received"        hint="Notify when a candidate applies to one of your jobs">          <Toggle checked={notifs.newApplication}    onChange={(v) => setNotif("newApplication",    v)} /></Field>
                  <Field label="Application Status Change"       hint="Notify when an application stage changes">                    <Toggle checked={notifs.applicationStatus} onChange={(v) => setNotif("applicationStatus", v)} /></Field>
                </SectionCard>
                <SectionCard title="Interview Notifications" icon="📅" id="notif-int">
                  <Field label="Interview Reminder"              hint="Remind me before scheduled interviews">                       <Toggle checked={notifs.interviewReminder}  onChange={(v) => setNotif("interviewReminder",  v)} /></Field>
                  <Field label="Feedback Request"                hint="Prompt for feedback after an interview completes">            <Toggle checked={notifs.interviewFeedback} onChange={(v) => setNotif("interviewFeedback", v)} /></Field>
                </SectionCard>
                <SectionCard title="Messaging & Offers" icon="💬" id="notif-msg">
                  <Field label="New Candidate Message"           hint="Notify when a candidate sends you a message">                 <Toggle checked={notifs.candidateMessage}  onChange={(v) => setNotif("candidateMessage",  v)} /></Field>
                  <Field label="Offer Letter Update"             hint="Notify when a candidate accepts or declines an offer">        <Toggle checked={notifs.offerUpdate}       onChange={(v) => setNotif("offerUpdate",       v)} /></Field>
                </SectionCard>
                <SectionCard title="Delivery Channels" icon="📡" id="notif-ch">
                  <Field label="Desktop Push Notifications"      hint="Show browser notifications on your desktop">                  <Toggle checked={notifs.desktopPush}       onChange={(v) => setNotif("desktopPush",       v)} /></Field>
                  <Field label="Weekly Email Digest"             hint="A weekly summary of your recruiting activity">                <Toggle checked={notifs.emailSummary}      onChange={(v) => setNotif("emailSummary",      v)} /></Field>
                  <Field label="SMS Alerts"                      hint="Critical alerts sent to your registered phone number">        <Toggle checked={notifs.smsAlerts}         onChange={(v) => setNotif("smsAlerts",         v)} /></Field>
                  <Field label="Weekly Digest Email"             hint="Receive a summary of the past week every Monday">             <Toggle checked={notifs.weeklyDigest}      onChange={(v) => setNotif("weeklyDigest",      v)} /></Field>
                  <Field label="System Alerts"                   hint="Platform updates, maintenance windows, and policy changes">   <Toggle checked={notifs.systemAlerts}      onChange={(v) => setNotif("systemAlerts",      v)} /></Field>
                </SectionCard>
                <div className="flex justify-end">
                  <button onClick={saveNotifications}
                    className="px-5 py-2.5 bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold rounded-xl transition-all shadow-md shadow-[#2E86DE]/20">
                    Save Preferences
                  </button>
                </div>
              </>
            )}

            {/* ── INTERVIEW DEFAULTS ───────────────────────────── */}
            {activeSection === "interviews" && (
              <>
                <SectionCard title="Default Interview Settings" icon="📅" id="int-defaults">
                  <div className="grid grid-cols-2 gap-4 py-4">
                    <div>
                      <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Default Duration</label>
                      <Select value={defaultDuration} onChange={setDefaultDuration} className="w-full" options={[
                        { value: "15",  label: "15 minutes"  },
                        { value: "30",  label: "30 minutes"  },
                        { value: "45",  label: "45 minutes"  },
                        { value: "60",  label: "1 hour"      },
                        { value: "90",  label: "1.5 hours"   },
                        { value: "120", label: "2 hours"     },
                      ]} />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Default Interview Type</label>
                      <Select value={defaultType} onChange={setDefaultType} className="w-full" options={[
                        { value: "Video",     label: "🎥 Video"      },
                        { value: "Phone",     label: "📞 Phone"      },
                        { value: "In-Person", label: "🏢 In-Person"  },
                      ]} />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Video Platform</label>
                      <Select value={defaultPlatform} onChange={setDefaultPlatform} className="w-full" options={[
                        { value: "Google Meet", label: "Google Meet" },
                        { value: "Zoom",        label: "Zoom"        },
                        { value: "Teams",       label: "MS Teams"    },
                        { value: "Webex",       label: "Webex"       },
                        { value: "Other",       label: "Other"       },
                      ]} />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Buffer Between Interviews</label>
                      <Select value={bufferTime} onChange={setBufferTime} className="w-full" options={[
                        { value: "0",  label: "No buffer"   },
                        { value: "5",  label: "5 minutes"   },
                        { value: "10", label: "10 minutes"  },
                        { value: "15", label: "15 minutes"  },
                        { value: "30", label: "30 minutes"  },
                      ]} />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Calendar Integration</label>
                      <Select value={calendarSync} onChange={setCalendarSync} className="w-full" options={[
                        { value: "google",  label: "Google Calendar"  },
                        { value: "outlook", label: "Outlook Calendar" },
                        { value: "none",    label: "None"             },
                      ]} />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Reminder Before Interview</label>
                      <Select value={reminderHours} onChange={setReminderHours} className="w-full" options={[
                        { value: "1",  label: "1 hour before"   },
                        { value: "2",  label: "2 hours before"  },
                        { value: "24", label: "24 hours before" },
                        { value: "48", label: "48 hours before" },
                      ]} />
                    </div>
                  </div>
                  <Field label="Automatic Reminders" hint="Auto-send reminder to candidate before interview">
                    <Toggle checked={autoReminder} onChange={setAutoReminder} />
                  </Field>
                  <Field label="Prompt for Feedback After Interview" hint="Automatically remind you to submit interview feedback">
                    <Toggle checked={autoFeedback} onChange={setAutoFeedback} />
                  </Field>
                  <div className="flex justify-end py-3">
                    <button onClick={saveInterviewDefaults}
                      className="px-5 py-2.5 bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold rounded-xl transition-all shadow-md shadow-[#2E86DE]/20">
                      Save Defaults
                    </button>
                  </div>
                </SectionCard>

                <SectionCard title="Availability Blackout Days" icon="🚫" id="blackout">
                  <div className="py-4 text-sm text-[#6B7C93]">
                    {blackoutDays.length > 0 && (
                      <div className="grid grid-cols-3 gap-2 mb-3">
                        {blackoutDays.map((d) => (
                          <div key={d} className="flex items-center justify-between bg-[#F4F6F9] rounded-xl px-3 py-2">
                            <span className="text-xs font-medium text-[#1E3A5F]">📅 {d}</span>
                            <button onClick={() => removeBlackout(d)} className="text-[#aab8cb] hover:text-red-500 transition-colors text-sm ml-2">&times;</button>
                          </div>
                        ))}
                      </div>
                    )}
                    {!showBlackoutInput ? (
                      <button onClick={() => setShowBlackoutInput(true)} className="flex items-center gap-2 text-xs text-[#2E86DE] font-semibold hover:text-[#1a6cbf] transition-colors">
                        <span className="w-5 h-5 bg-[#EBF4FF] rounded-lg flex items-center justify-center">+</span> Add Blackout Day
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 mt-1">
                        <input
                          type="date"
                          value={blackoutInput}
                          onChange={(e) => setBlackoutInput(e.target.value)}
                          className="bg-[#F4F6F9] border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl px-3 py-1.5 text-xs text-[#1E3A5F] outline-none transition-all"
                        />
                        <button onClick={addBlackout} className="px-3 py-1.5 text-xs font-semibold bg-[#2E86DE] text-white rounded-xl hover:bg-[#1a6cbf] transition-colors">Add</button>
                        <button onClick={() => { setShowBlackoutInput(false); setBlackoutInput(""); }} className="px-3 py-1.5 text-xs text-[#6B7C93] hover:text-[#1E3A5F] transition-colors">Cancel</button>
                      </div>
                    )}
                  </div>
                </SectionCard>
              </>
            )}

            {/* ── EMAIL TEMPLATES ─────────────────────────────── */}
            {activeSection === "templates" && (
              <SectionCard title="Email Templates" icon="✉️" id="templates">
                <div className="py-4 space-y-3">
                  {templates.map((tpl) => (
                    <div key={tpl.id} className="bg-[#F4F6F9] rounded-2xl p-4 hover:bg-[#EBF4FF]/60 transition-all group">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-bold text-[#1E3A5F]">{tpl.name}</span>
                            <span className="text-[10px] bg-[#EBF4FF] text-[#2E86DE] font-bold px-2 py-0.5 rounded-full">Template</span>
                          </div>
                          <p className="text-xs text-[#6B7C93] truncate"><span className="font-medium text-[#1E3A5F]">Subject:</span> {tpl.subject}</p>
                          <p className="text-xs text-[#aab8cb] mt-0.5 line-clamp-2">{tpl.body.slice(0, 100)}…</p>
                        </div>
                        <button onClick={() => openTemplate(tpl)}
                          className="shrink-0 px-3 py-1.5 text-xs font-semibold text-[#2E86DE] bg-white hover:bg-[#2E86DE] hover:text-white border border-[#2E86DE] rounded-xl transition-all">
                          Edit
                        </button>
                      </div>
                    </div>
                  ))}

                  <button
                    onClick={() => {
                      const newId = Math.max(0, ...templates.map((t) => t.id)) + 1;
                      setEditingTemplate(newId);
                      setTplName(""); setTplSubject(""); setTplBody("");
                    }}
                    className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-[#D8E2EE] rounded-2xl text-sm text-[#6B7C93] hover:border-[#2E86DE] hover:text-[#2E86DE] hover:bg-[#EBF4FF]/30 transition-all">
                    + New Template
                  </button>
                </div>

                <p className="text-xs text-[#aab8cb] pb-3">Use <span className="font-mono bg-[#F4F6F9] px-1 rounded">{"{{name}}"}</span>, <span className="font-mono bg-[#F4F6F9] px-1 rounded">{"{{role}}"}</span>, <span className="font-mono bg-[#F4F6F9] px-1 rounded">{"{{date}}"}</span>, <span className="font-mono bg-[#F4F6F9] px-1 rounded">{"{{time}}"}</span> as dynamic variables.</p>
              </SectionCard>
            )}

            {/* ── INTEGRATIONS ────────────────────────────────── */}
            {activeSection === "integrations" && (
              <SectionCard title="Connected Integrations" icon="🔌" id="integrations">
                <div className="py-3 space-y-3">
                  {integrations.map((intg) => (
                    <div key={intg.id} className="flex items-center gap-4 p-4 bg-[#F4F6F9] rounded-2xl hover:bg-[#F4F6F9]/80 transition-all">
                      <div className="w-10 h-10 bg-white border border-[#D8E2EE] rounded-xl flex items-center justify-center text-xl shrink-0 shadow-sm">
                        {intg.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-[#1E3A5F]">{intg.name}</span>
                          {intg.connected
                            ? <span className="text-[10px] bg-emerald-100 text-emerald-600 font-bold px-2 py-0.5 rounded-full">Connected</span>
                            : <span className="text-[10px] bg-[#F4F6F9] text-[#aab8cb] border border-[#D8E2EE] font-bold px-2 py-0.5 rounded-full">Not connected</span>}
                        </div>
                        <p className="text-xs text-[#6B7C93] truncate">{intg.desc}</p>
                      </div>
                      <button onClick={() => toggleIntegration(intg.id)}
                        className={`shrink-0 px-4 py-1.5 text-xs font-semibold rounded-xl border transition-all ${intg.connected
                          ? "border-red-300 text-red-500 hover:bg-red-500 hover:text-white"
                          : "border-[#2E86DE] text-[#2E86DE] hover:bg-[#2E86DE] hover:text-white"}`}>
                        {intg.connected ? "Disconnect" : "Connect"}
                      </button>
                    </div>
                  ))}
                </div>
              </SectionCard>
            )}

            {/* ── APPEARANCE ──────────────────────────────────── */}
            {activeSection === "appearance" && (
              <SectionCard title="Appearance & Localization" icon="🎨" id="appearance">
                <div className="space-y-0 py-2">
                  <Field label="Theme" hint="Choose your preferred colour scheme">
                    <div className="flex gap-2">
                      {["light", "dark", "system"].map((t) => (
                        <button key={t} onClick={() => setTheme(t)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-xl capitalize transition-all border ${theme === t ? "bg-[#2E86DE] text-white border-[#2E86DE] shadow-sm" : "bg-[#F4F6F9] text-[#6B7C93] border-[#D8E2EE] hover:border-[#2E86DE] hover:text-[#2E86DE]"}`}>
                          {t === "light" ? "☀️ Light" : t === "dark" ? "🌙 Dark" : "💻 System"}
                        </button>
                      ))}
                    </div>
                  </Field>
                  <Field label="Display Density" hint="Adjust the space between UI elements">
                    <div className="flex gap-2">
                      {["compact", "comfortable", "spacious"].map((d) => (
                        <button key={d} onClick={() => setDensity(d)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-xl capitalize transition-all border ${density === d ? "bg-[#2E86DE] text-white border-[#2E86DE] shadow-sm" : "bg-[#F4F6F9] text-[#6B7C93] border-[#D8E2EE] hover:border-[#2E86DE] hover:text-[#2E86DE]"}`}>
                          {d}
                        </button>
                      ))}
                    </div>
                  </Field>
                  <Field label="Language" hint="Interface display language">
                    <Select value={language} onChange={setLanguage} className="w-40" options={[
                      { value: "en", label: "English (US)" },
                      { value: "en-gb", label: "English (UK)" },
                      { value: "es", label: "Español" },
                      { value: "fr", label: "Français" },
                      { value: "de", label: "Deutsch" },
                      { value: "ja", label: "日本語" },
                    ]} />
                  </Field>
                  <Field label="Timezone" hint="Used for scheduling and display times">
                    <Select value={timezone} onChange={setTimezone} className="w-56" options={[
                      { value: "America/Los_Angeles", label: "PT — Los Angeles"   },
                      { value: "America/Denver",      label: "MT — Denver"        },
                      { value: "America/Chicago",     label: "CT — Chicago"       },
                      { value: "America/New_York",    label: "ET — New York"      },
                      { value: "Europe/London",       label: "GMT — London"       },
                      { value: "Europe/Berlin",       label: "CET — Berlin"       },
                      { value: "Asia/Tokyo",          label: "JST — Tokyo"        },
                    ]} />
                  </Field>
                  <Field label="Date Format" hint="How dates are displayed across the platform">
                    <Select value={dateFormat} onChange={setDateFormat} className="w-40" options={[
                      { value: "MMM D, YYYY",  label: "Feb 23, 2026"  },
                      { value: "MM/DD/YYYY",   label: "02/23/2026"    },
                      { value: "DD/MM/YYYY",   label: "23/02/2026"    },
                      { value: "YYYY-MM-DD",   label: "2026-02-23"    },
                    ]} />
                  </Field>
                  <Field label="Time Format" hint="12-hour or 24-hour clock display">
                    <div className="flex gap-2">
                      {[["12h", "12-hour"], ["24h", "24-hour"]].map(([v, l]) => (
                        <button key={v} onClick={() => setTimeFormat(v)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all border ${timeFormat === v ? "bg-[#2E86DE] text-white border-[#2E86DE] shadow-sm" : "bg-[#F4F6F9] text-[#6B7C93] border-[#D8E2EE] hover:border-[#2E86DE] hover:text-[#2E86DE]"}`}>
                          {l}
                        </button>
                      ))}
                    </div>
                  </Field>
                </div>
                <div className="flex justify-end py-3">
                  <button onClick={saveAppearance}
                    className="px-5 py-2.5 bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold rounded-xl transition-all shadow-md shadow-[#2E86DE]/20">
                    Save Appearance
                  </button>
                </div>
              </SectionCard>
            )}

            {/* ── PRIVACY & SECURITY ──────────────────────────── */}
            {activeSection === "privacy" && (
              <>
                <SectionCard title="Security" icon="🔒" id="security">
                  <Field label="Two-Factor Authentication" hint="Require a verification code when signing in">
                    <Toggle checked={twoFactor} onChange={setTwoFactor} />
                  </Field>
                  <Field label="Session Timeout" hint="Automatically log out after inactivity">
                    <Select value={sessionTimeout} onChange={setSessionTimeout} className="w-40" options={[
                      { value: "15",  label: "15 minutes"  },
                      { value: "30",  label: "30 minutes"  },
                      { value: "60",  label: "1 hour"      },
                      { value: "240", label: "4 hours"     },
                      { value: "0",   label: "Never"       },
                    ]} />
                  </Field>
                  <div className="py-3">
                    <button className="text-xs font-semibold text-[#2E86DE] hover:text-[#1a6cbf] transition-colors flex items-center gap-1">
                      🖥️ View active sessions →
                    </button>
                  </div>
                </SectionCard>

                <SectionCard title="Privacy" icon="🛡️" id="privacy-card">
                  <Field label="Profile Visible to Candidates" hint="Let candidates see your recruiter profile on TalentBridge">
                    <Toggle checked={profileVisible} onChange={setProfileVisible} />
                  </Field>
                  <Field label="Activity Logging" hint="Keep a log of your recruiter actions for audit purposes">
                    <Toggle checked={activityLog} onChange={setActivityLog} />
                  </Field>
                </SectionCard>

                <SectionCard title="Data & Account" icon="📦" id="data">
                  <div className="py-4 space-y-3">
                    <div className="flex items-center justify-between p-3 bg-[#F4F6F9] rounded-xl">
                      <div>
                        <div className="text-sm font-semibold text-[#1E3A5F]">Download My Data</div>
                        <div className="text-xs text-[#6B7C93]">Export all your TalentBridge data as a ZIP archive</div>
                      </div>
                      <button onClick={() => showToast("Data export requested. You'll receive an email shortly.")}
                        className="px-4 py-1.5 text-xs font-semibold text-[#2E86DE] border border-[#2E86DE] hover:bg-[#2E86DE] hover:text-white rounded-xl transition-all shrink-0">
                        Request Export
                      </button>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-red-50 rounded-xl border border-red-100">
                      <div>
                        <div className="text-sm font-semibold text-red-600">Delete Account</div>
                        <div className="text-xs text-red-400">Permanently delete your account and all associated data</div>
                      </div>
                      <button className="px-4 py-1.5 text-xs font-semibold text-red-500 border border-red-300 hover:bg-red-500 hover:text-white rounded-xl transition-all shrink-0">
                        Delete Account
                      </button>
                    </div>
                  </div>
                </SectionCard>

                <div className="flex justify-end">
                  <button onClick={() => showToast("Security settings saved.")}
                    className="px-5 py-2.5 bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold rounded-xl transition-all shadow-md shadow-[#2E86DE]/20">
                    Save Security Settings
                  </button>
                </div>
              </>
            )}

          </div>
        </div>

        {/* Footer */}
        <footer className="h-10 bg-white border-t border-[#D8E2EE] flex items-center justify-center shrink-0">
          <span className="text-[11px] text-[#aab8cb]">© 2026 TalentBridge · Recruiter Portal · All rights reserved</span>
        </footer>
      </div>

      {/* ══ TEMPLATE EDIT MODAL ══════════════════════════════════════ */}
      {editingTemplate !== null && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-[#F4F6F9] flex items-center justify-between shrink-0">
              <h3 className="font-bold text-[#1E3A5F]">Edit Template</h3>
              <button onClick={() => setEditingTemplate(null)} className="w-8 h-8 bg-[#F4F6F9] hover:bg-[#D8E2EE] rounded-xl flex items-center justify-center text-[#6B7C93] text-lg">&times;</button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Template Name</label>
                <Input value={tplName} onChange={setTplName} placeholder="Template name" className="w-full" />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Email Subject</label>
                <Input value={tplSubject} onChange={setTplSubject} placeholder="Subject line…" className="w-full" />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#6B7C93] block mb-1">Email Body</label>
                <textarea value={tplBody} onChange={(e) => setTplBody(e.target.value)} rows={10}
                  className="w-full bg-[#F4F6F9] border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl px-4 py-3 text-sm text-[#1E3A5F] outline-none transition-all placeholder-[#aab8cb] resize-none leading-relaxed font-mono" />
              </div>
              <p className="text-xs text-[#aab8cb]">Variables: <span className="font-mono bg-[#F4F6F9] px-1 rounded">{"{{name}}"}</span> <span className="font-mono bg-[#F4F6F9] px-1 rounded">{"{{role}}"}</span> <span className="font-mono bg-[#F4F6F9] px-1 rounded">{"{{date}}"}</span> <span className="font-mono bg-[#F4F6F9] px-1 rounded">{"{{time}}"}</span> <span className="font-mono bg-[#F4F6F9] px-1 rounded">{"{{deadline}}"}</span> <span className="font-mono bg-[#F4F6F9] px-1 rounded">{"{{link}}"}</span></p>
            </div>
            <div className="px-6 py-4 border-t border-[#F4F6F9] flex justify-end gap-3 shrink-0">
              <button onClick={() => setEditingTemplate(null)} className="px-4 py-2 text-sm font-semibold text-[#6B7C93] bg-[#F4F6F9] hover:bg-[#D8E2EE] rounded-xl transition-all">Cancel</button>
              <button onClick={saveTemplate} className="px-5 py-2 text-sm font-semibold text-white bg-[#2E86DE] hover:bg-[#1a6cbf] rounded-xl transition-all shadow-md shadow-[#2E86DE]/20">Save Template</button>
            </div>
          </div>
        </div>
      )}

      {/* ══ TOAST ════════════════════════════════════════════════════ */}
      {toast && <Toast msg={toast} onClose={() => setToast(null)} />}
    </div>
  );
};

export default RecruiterSettings;

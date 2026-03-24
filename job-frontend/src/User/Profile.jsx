import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getProfileAPI, updateProfileAPI, uploadProfileImageAPI, getUserApplicationsAPI,
         getConversationsAPI, getOrCreateConversationAPI, getMessagesAPI, markReadAPI, listRecruitersAPI } from "../services/allAPIs";
import { getSocket } from "../services/socket";
import { serverURL } from "../services/serverURL";

// ── tiny reusable input ────────────────────────────────────────────
const Field = ({ label, children }) => (
  <div>
    <label className="block text-xs font-semibold text-[#1E3A5F] mb-1">{label}</label>
    {children}
  </div>
);
const Input = (props) => (
  <input {...props} className="w-full text-sm border border-[#D8E2EE] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2E86DE] text-[#1E3A5F] placeholder:text-[#A0AEBF]" />
);
const Textarea = (props) => (
  <textarea {...props} rows={3} className="w-full text-sm border border-[#D8E2EE] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2E86DE] text-[#1E3A5F] placeholder:text-[#A0AEBF] resize-none" />
);

const TABS = ["Basic Info", "Skills & Links", "Experience", "Education"];

const emptyExp = () => ({ jobTitle: "", company: "", location: "", startDate: "", endDate: "", description: "" });
const emptyEdu = () => ({ institution: "", degree: "", fieldOfStudy: "", startYear: "", endYear: "" });

const Profile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(JSON.parse(sessionStorage.getItem("user") || "{}"));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [saving, setSaving] = useState(false);
  const [imgUploading, setImgUploading] = useState(false);
  const [toast, setToast] = useState(null); // { msg, ok }
  const imgRef = useRef();

  // ── Chat widget state ────────────────────────────────────────────
  const [chatOpen,       setChatOpen]       = useState(false);
  const [chatView,       setChatView]       = useState("list"); // "list" | "thread" | "recruiters"
  const [chatConvs,      setChatConvs]      = useState([]);
  const [chatConvsLoading, setChatConvsLoading] = useState(false);
  const [chatActiveConv, setChatActiveConv] = useState(null);
  const [chatMessages,   setChatMessages]   = useState([]);
  const [chatMsgsLoading,setChatMsgsLoading]= useState(false);
  const [chatDraft,      setChatDraft]      = useState("");
  const [chatPeerTyping, setChatPeerTyping] = useState(false);
  const [recruiters,     setRecruiters]     = useState([]);
  const [recLoading,     setRecLoading]     = useState(false);
  const [totalChatUnread,setTotalChatUnread]= useState(0);
  const chatBottomRef   = useRef(null);
  const chatInputRef    = useRef(null);
  const chatSocketRef   = useRef(null);
  const chatActiveRef   = useRef(null);
  const chatTypingTimer = useRef(null);
  const [applications, setApplications] = useState([]);
  const [appsLoading, setAppsLoading] = useState(true);

  // form state
  const [form, setForm] = useState({});

  // fetch fresh profile on mount
  useEffect(() => {
    const token = sessionStorage.getItem("token");
    if (!token) return;
    getProfileAPI().then((res) => {
      if (res?.data?.user) {
        setUser(res.data.user);
        sessionStorage.setItem("user", JSON.stringify(res.data.user));
      }
    }).catch(() => {});

    getUserApplicationsAPI().then((res) => {
      if (res?.data?.applications) setApplications(res.data.applications);
    }).catch(() => {}).finally(() => setAppsLoading(false));
  }, []);

  // ── Chat helpers ─────────────────────────────────────────────────
  const chatInitials = (name = "") =>
    name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "??";
  const CHAT_COLORS = ["bg-[#14B8A6]","bg-[#8B5CF6]","bg-[#635BFF]","bg-[#1E3A5F]","bg-[#F59E0B]","bg-[#10B981]"];
  const chatColor   = (name = "") => CHAT_COLORS[(name?.charCodeAt(0) || 65) % CHAT_COLORS.length];
  const chatFmtTime = (iso) => {
    if (!iso) return "";
    const d = new Date(iso), now = new Date();
    const diff = Math.floor((now - d) / 86400000);
    if (diff === 0) return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    if (diff === 1) return "Yesterday";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const loadChatConvs = useCallback(async () => {
    setChatConvsLoading(true);
    try {
      const res = await getConversationsAPI();
      if (res.status === 200) {
        const convs = res.data.conversations || [];
        setChatConvs(convs);
        setTotalChatUnread(convs.reduce((n, c) => n + (c.unread || 0), 0));
      }
    } catch { /* silent */ }
    finally { setChatConvsLoading(false); }
  }, []);

  // socket setup when chat is first opened
  useEffect(() => {
    if (!chatOpen) return;
    loadChatConvs();
    const socket = getSocket();
    chatSocketRef.current = socket;
    if (!socket) return;

    socket.on("new_message", (msg) => {
      const convId = msg.conversation?._id || msg.conversation;
      if (chatActiveRef.current?._id === convId) {
        setChatMessages((prev) => {
          const withoutOpt = prev.filter(
            (m) => !(String(m._id).startsWith("opt-") && m.text === msg.text)
          );
          return withoutOpt.find((m) => m._id === msg._id)
            ? withoutOpt
            : [...withoutOpt, msg];
        });
        markReadAPI(convId).catch(() => {});
      }
      setChatConvs((prev) =>
        prev.map((c) => c._id === convId
          ? { ...c, lastMessage: msg.text, lastMessageAt: msg.createdAt,
              unread: chatActiveRef.current?._id === convId ? 0 : (c.unread || 0) + 1 }
          : c)
      );
      setTotalChatUnread((n) => chatActiveRef.current?._id === convId ? n : n + 1);
    });
    socket.on("peer_typing",      () => setChatPeerTyping(true));
    socket.on("peer_stop_typing", () => setChatPeerTyping(false));

    return () => {
      socket.off("new_message");
      socket.off("peer_typing");
      socket.off("peer_stop_typing");
    };
  }, [chatOpen, loadChatConvs]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, chatPeerTyping]);

  const openChatConv = async (conv) => {
    if (chatActiveRef.current && chatSocketRef.current)
      chatSocketRef.current.emit("leave_conversation", chatActiveRef.current._id);
    setChatActiveConv(conv); chatActiveRef.current = conv;
    setChatMessages([]); setChatPeerTyping(false); setChatMsgsLoading(true);
    setChatView("thread");
    chatSocketRef.current?.emit("join_conversation", conv._id);
    try {
      const res = await getMessagesAPI(conv._id);
      if (res.status === 200) setChatMessages(res.data.messages || []);
    } catch { /* silent */ }
    finally { setChatMsgsLoading(false); }
    await markReadAPI(conv._id).catch(() => {});
    setChatConvs((prev) => prev.map((c) => c._id === conv._id ? { ...c, unread: 0 } : c));
    setTotalChatUnread((n) => Math.max(0, n - (conv.unread || 0)));
    setTimeout(() => chatInputRef.current?.focus(), 100);
  };

  const sendChatMessage = () => {
    if (!chatDraft.trim() || !chatActiveRef.current || !chatSocketRef.current) return;
    const myUser = JSON.parse(sessionStorage.getItem("user") || "null");
    chatSocketRef.current.emit("send_message", { conversationId: chatActiveRef.current._id, text: chatDraft.trim() });
    const opt = { _id: `opt-${Date.now()}`, conversation: chatActiveRef.current._id,
      sender: { _id: myUser?._id || myUser?.id, name: myUser?.name }, text: chatDraft.trim(), createdAt: new Date().toISOString() };
    setChatMessages((prev) => [...prev, opt]);
    setChatDraft("");
    chatSocketRef.current.emit("stop_typing", { conversationId: chatActiveRef.current._id });
  };

  const handleChatDraftChange = (val) => {
    setChatDraft(val);
    if (!chatActiveRef.current || !chatSocketRef.current) return;
    chatSocketRef.current.emit("typing", { conversationId: chatActiveRef.current._id });
    clearTimeout(chatTypingTimer.current);
    chatTypingTimer.current = setTimeout(() => {
      chatSocketRef.current?.emit("stop_typing", { conversationId: chatActiveRef.current._id });
    }, 2000);
  };

  const openRecruiters = async () => {
    setChatView("recruiters"); setRecLoading(true);
    try {
      const res = await listRecruitersAPI();
      setRecruiters(res.data.recruiters || []);
    } catch { setRecruiters([]); }
    finally { setRecLoading(false); }
  };

  const startChatWithRecruiter = async (rec) => {
    try {
      const res = await getOrCreateConversationAPI(rec._id);
      if (res.status === 200) {
        const conv = res.data.conversation;
        setChatConvs((prev) => prev.find((c) => c._id === conv._id) ? prev : [conv, ...prev]);
        openChatConv(conv);
      }
    } catch (err) { console.error("startChatWithRecruiter error:", err?.response?.data || err?.message || err); }
  };

  const myId = (() => { const u = JSON.parse(sessionStorage.getItem("user") || "null"); return u?._id || u?.id || ""; })();

  const openEdit = () => {
    setForm({
      name: user.name || "",
      headline: user.headline || "",
      bio: user.bio || "",
      phone: user.phone || "",
      address: user.address || "",
      currentCompany: user.currentCompany || "",
      currentJobTitle: user.currentJobTitle || "",
      yearsOfExperience: user.yearsOfExperience || "",
      skills: (user.skills || []).join(", "),
      linkedIn: user.linkedIn || "",
      github: user.github || "",
      portfolio: user.portfolio || "",
      resumeURL: user.resumeURL || "",
      experience: user.experience?.length ? user.experience.map(e => ({ ...e })) : [emptyExp()],
      education: user.education?.length ? user.education.map(e => ({ ...e })) : [emptyEdu()],
    });
    setActiveTab(0);
    setEditOpen(true);
  };

  const showToast = (msg, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  const setField = (key, val) => setForm(f => ({ ...f, [key]: val }));

  // experience helpers
  const setExp = (i, key, val) => setForm(f => {
    const exp = f.experience.map((e, idx) => idx === i ? { ...e, [key]: val } : e);
    return { ...f, experience: exp };
  });
  const addExp = () => setForm(f => ({ ...f, experience: [...f.experience, emptyExp()] }));
  const removeExp = (i) => setForm(f => ({ ...f, experience: f.experience.filter((_, idx) => idx !== i) }));

  // education helpers
  const setEdu = (i, key, val) => setForm(f => {
    const education = f.education.map((e, idx) => idx === i ? { ...e, [key]: val } : e);
    return { ...f, education };
  });
  const addEdu = () => setForm(f => ({ ...f, education: [...f.education, emptyEdu()] }));
  const removeEdu = (i) => setForm(f => ({ ...f, education: f.education.filter((_, idx) => idx !== i) }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        skills: form.skills ? form.skills.split(",").map(s => s.trim()).filter(Boolean) : [],
        yearsOfExperience: Number(form.yearsOfExperience) || 0,
        experience: form.experience.filter(e => e.jobTitle || e.company),
        education: form.education.filter(e => e.institution || e.degree),
      };
      const res = await updateProfileAPI(payload);
      if (res?.data?.user) {
        setUser(res.data.user);
        sessionStorage.setItem("user", JSON.stringify(res.data.user));
        setEditOpen(false);
        showToast("Profile updated successfully!");
      }
    } catch (err) {
      console.error("Update profile error:", err?.response?.data || err);
      showToast(err?.response?.data?.message || "Failed to update profile.", false);
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImgUploading(true);
    try {
      const fd = new FormData();
      fd.append("profileImage", file);
      const res = await uploadProfileImageAPI(fd);
      if (res?.data?.user) {
        setUser(res.data.user);
        sessionStorage.setItem("user", JSON.stringify(res.data.user));
        showToast("Photo updated!");
      }
    } catch {
      showToast("Image upload failed.", false);
    } finally {
      setImgUploading(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/");
  };

  const getRoleBadgeColor = (role) => {
    if (role === "admin") return "bg-purple-100 text-purple-700 border-purple-200";
    if (role === "recruiter") return "bg-blue-100 text-blue-700 border-blue-200";
    return "bg-green-100 text-green-700 border-green-200";
  };

  const getInitials = (name = "") =>
    name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "U";

  const avatarSrc = user.profileImage && !user.profileImage.includes("3177440")
    ? (user.profileImage.startsWith("http") ? user.profileImage : `${serverURL}/uploads/${user.profileImage}`)
    : null;

  return (
    <div className="min-h-screen bg-[#F4F6F9] font-sans text-[#1E3A5F]">

      {/* Toast */}
      {toast && (
        <div className={`fixed top-5 right-5 z-[100] px-5 py-3 rounded-xl shadow-lg text-sm font-semibold text-white transition-all ${
          toast.ok ? "bg-green-500" : "bg-red-500"
        }`}>
          {toast.msg}
        </div>
      )}

      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-[#D8E2EE]">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/home" className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-[#2E86DE] rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
                <path d="M20 6h-2.18c.07-.44.18-.88.18-1.35C18 2.99 16.54 1.5 14.72 1.5c-1.22 0-2.3.72-2.97 1.8L12 4.35l-.75-1.05C10.58 2.22 9.5 1.5 8.28 1.5 6.46 1.5 5 2.99 5 4.65c0 .47.11.91.18 1.35H3c-1.1 0-2 .9-2 2v13c0 1.1.9 2 2 2h17c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z" />
              </svg>
            </div>
            <span className="text-[#1E3A5F] font-bold text-lg tracking-wide">TalentBridge</span>
          </Link>
          <div className="hidden md:flex items-center gap-4">
            <Link to="/home" className="text-sm text-[#6B7C93] hover:text-[#2E86DE] font-medium transition-colors">Home</Link>
            <Link to="/jobs" className="text-sm text-[#6B7C93] hover:text-[#2E86DE] font-medium transition-colors">Jobs</Link>
            <button onClick={handleLogout} className="text-sm font-semibold text-white bg-red-500 hover:bg-red-600 px-4 py-2 rounded-lg transition-colors duration-200">
              Log Out
            </button>
          </div>
          <button className="md:hidden text-[#1E3A5F]" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              {mobileMenuOpen ? <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /> : <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />}
            </svg>
          </button>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-[#D8E2EE] px-6 py-4 space-y-3">
            <Link to="/home" className="block text-sm text-[#6B7C93] font-medium py-1">Home</Link>
            <Link to="/jobs" className="block text-sm text-[#6B7C93] font-medium py-1">Jobs</Link>
            <button onClick={handleLogout} className="w-full text-left text-sm font-semibold text-red-500 py-1">Log Out</button>
          </div>
        )}
      </nav>

      {/* Cover */}
      <div className="bg-gradient-to-br from-[#1E3A5F] via-[#16304f] to-[#0f2240] h-44 relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-[#2E86DE] opacity-10 pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-[#2E86DE] opacity-10 pointer-events-none" />
      </div>

      <div className="max-w-5xl mx-auto px-6">

        {/* Avatar + Name */}
        <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-14 mb-6 relative z-10">
          {/* Avatar with upload overlay */}
          <div className="relative flex-shrink-0 group">
            <div className="w-28 h-28 rounded-2xl border-4 border-white shadow-xl overflow-hidden bg-[#2E86DE] flex items-center justify-center">
              {avatarSrc ? (
                <img src={avatarSrc} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="text-white text-4xl font-bold">{getInitials(user.name)}</span>
              )}
            </div>
            <button
              onClick={() => imgRef.current.click()}
              disabled={imgUploading}
              className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              {imgUploading
                ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
              }
            </button>
            <input ref={imgRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
          </div>

          <div className="pb-1 flex-1">
            <h1 className="text-2xl font-bold text-[#1E3A5F]">{user.name || "Unknown User"}</h1>
            {user.headline && <p className="text-[#2E86DE] text-sm font-medium mt-0.5">{user.headline}</p>}
            <div className="flex flex-wrap items-center gap-2 mt-1.5">
              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border capitalize ${getRoleBadgeColor(user.role)}`}>
                {user.role || "jobseeker"}
              </span>
              {user.currentCompany && <span className="text-xs text-[#6B7C93]">@ {user.currentCompany}</span>}
              {user.address && (
                <span className="flex items-center gap-1 text-xs text-[#6B7C93]">
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                  </svg>
                  {user.address}
                </span>
              )}
            </div>
          </div>

          {/* Social + Edit */}
          <div className="flex items-center gap-2 pb-1 flex-wrap">
            {user.linkedIn && (
              <a href={user.linkedIn} target="_blank" rel="noreferrer" className="w-9 h-9 rounded-lg border border-[#D8E2EE] flex items-center justify-center text-[#6B7C93] hover:text-[#0A66C2] hover:border-[#0A66C2] transition-colors">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z"/><circle cx="4" cy="4" r="2"/></svg>
              </a>
            )}
            {user.github && (
              <a href={user.github} target="_blank" rel="noreferrer" className="w-9 h-9 rounded-lg border border-[#D8E2EE] flex items-center justify-center text-[#6B7C93] hover:text-[#1E3A5F] hover:border-[#1E3A5F] transition-colors">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z"/></svg>
              </a>
            )}
            {user.portfolio && (
              <a href={user.portfolio} target="_blank" rel="noreferrer" className="w-9 h-9 rounded-lg border border-[#D8E2EE] flex items-center justify-center text-[#6B7C93] hover:text-[#2E86DE] hover:border-[#2E86DE] transition-colors">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
              </a>
            )}
            {user.resumeURL && (
              <a href={user.resumeURL} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs font-semibold text-white bg-[#2E86DE] hover:bg-[#1a6cbf] px-3 py-2 rounded-lg transition-colors">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                Resume
              </a>
            )}
            <button
              onClick={openEdit}
              className="flex items-center gap-1.5 text-xs font-semibold text-[#2E86DE] border border-[#2E86DE] hover:bg-[#EBF4FF] px-3 py-2 rounded-lg transition-colors"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              Edit Profile
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-10">
          {/* Left Column */}
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <h2 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-4">Contact</h2>
              <div className="space-y-3">
                {[
                  { label: "Email", value: user.email },
                  { label: "Phone", value: user.phone || "—" },
                  { label: "Location", value: user.address || "—" },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <p className="text-xs text-[#6B7C93]">{label}</p>
                    <p className="text-sm font-medium text-[#1E3A5F] break-all">{value}</p>
                  </div>
                ))}
              </div>
            </div>

            {user.skills?.length > 0 && (
              <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
                <h2 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-4">Skills</h2>
                <div className="flex flex-wrap gap-2">
                  {user.skills.map((skill) => (
                    <span key={skill} className="text-xs bg-[#EBF4FF] text-[#2E86DE] font-medium px-3 py-1 rounded-full">{skill}</span>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
              <h2 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-4">Account</h2>
              <div className="space-y-2">
                <div>
                  <p className="text-xs text-[#6B7C93]">User ID</p>
                  <p className="text-xs font-mono text-[#1E3A5F] break-all">{user._id || "—"}</p>
                </div>
                {user.yearsOfExperience > 0 && (
                  <div>
                    <p className="text-xs text-[#6B7C93]">Experience</p>
                    <p className="text-sm font-medium text-[#1E3A5F]">{user.yearsOfExperience} year{user.yearsOfExperience !== 1 ? "s" : ""}</p>
                  </div>
                )}
                {user.createdAt && (
                  <div>
                    <p className="text-xs text-[#6B7C93]">Joined</p>
                    <p className="text-sm font-medium text-[#1E3A5F]">{new Date(user.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-2 space-y-5">
            {user.bio && (
              <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
                <h2 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-3">About</h2>
                <p className="text-sm text-[#6B7C93] leading-relaxed">{user.bio}</p>
              </div>
            )}

            {user.experience?.length > 0 && (
              <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
                <h2 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-4">Work Experience</h2>
                <div className="space-y-5">
                  {user.experience.map((exp, i) => (
                    <div key={i} className="flex gap-4">
                      <div className="w-9 h-9 rounded-xl bg-[#EBF4FF] flex items-center justify-center text-[#2E86DE] flex-shrink-0 text-sm font-bold">
                        {exp.company?.[0] || "?"}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-[#1E3A5F]">{exp.jobTitle}</p>
                        <p className="text-xs text-[#2E86DE] font-medium">{exp.company}</p>
                        <p className="text-xs text-[#6B7C93] mt-0.5">{exp.startDate} – {exp.endDate || "Present"} {exp.location && `· ${exp.location}`}</p>
                        {exp.description && <p className="text-xs text-[#6B7C93] mt-1.5 leading-relaxed">{exp.description}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {user.education?.length > 0 && (
              <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5">
                <h2 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider mb-4">Education</h2>
                <div className="space-y-4">
                  {user.education.map((edu, i) => (
                    <div key={i} className="flex gap-4">
                      <div className="w-9 h-9 rounded-xl bg-[#EBF4FF] flex items-center justify-center text-[#2E86DE] flex-shrink-0">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>
                        </svg>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#1E3A5F]">{edu.institution}</p>
                        <p className="text-xs text-[#2E86DE] font-medium">{edu.degree}{edu.fieldOfStudy && ` · ${edu.fieldOfStudy}`}</p>
                        {(edu.startYear || edu.endYear) && (
                          <p className="text-xs text-[#6B7C93] mt-0.5">{edu.startYear} – {edu.endYear || "Present"}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!user.bio && !user.experience?.length && !user.education?.length && (
              <div className="bg-white rounded-2xl border border-dashed border-[#D8E2EE] p-10 text-center">
                <div className="w-12 h-12 bg-[#EBF4FF] rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <svg className="w-6 h-6 text-[#2E86DE]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                  </svg>
                </div>
                <p className="text-sm font-semibold text-[#1E3A5F] mb-1">Profile incomplete</p>
                <p className="text-xs text-[#6B7C93] mb-4">Add your bio, experience, and education to stand out to recruiters.</p>
                <button onClick={openEdit} className="text-xs font-semibold text-white bg-[#2E86DE] hover:bg-[#1a6cbf] px-4 py-2 rounded-lg transition-colors">
                  Complete Profile
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ── Applied Applications ── */}
        <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5 mb-5">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider">My Applications</h2>
            <span className="text-xs font-semibold text-[#2E86DE] bg-[#EBF4FF] px-2.5 py-0.5 rounded-full">
              {applications.length} total
            </span>
          </div>

          {appsLoading ? (
            <div className="flex justify-center py-8">
              <div className="w-7 h-7 border-3 border-[#2E86DE] border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : applications.length === 0 ? (
            <div className="text-center py-10">
              <div className="w-12 h-12 bg-[#EBF4FF] rounded-2xl flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-[#2E86DE]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
                </svg>
              </div>
              <p className="text-sm font-semibold text-[#1E3A5F] mb-1">No applications yet</p>
              <p className="text-xs text-[#6B7C93] mb-4">Start applying to jobs to track them here.</p>
              <a href="/jobs" className="text-xs font-semibold text-white bg-[#2E86DE] hover:bg-[#1a6cbf] px-4 py-2 rounded-lg transition-colors">Browse Jobs</a>
            </div>
          ) : (
            <div className="divide-y divide-[#F4F6F9]">
              {applications.map((app) => {
                const statusStyles = {
                  Pending:     "bg-amber-50 text-amber-700 border-amber-200",
                  Reviewed:    "bg-blue-50 text-blue-700 border-blue-200",
                  Shortlisted: "bg-purple-50 text-purple-700 border-purple-200",
                  Interviewed: "bg-indigo-50 text-indigo-700 border-indigo-200",
                  Offered:     "bg-green-50 text-green-700 border-green-200",
                  Rejected:    "bg-red-50 text-red-600 border-red-200",
                  Withdrawn:   "bg-gray-50 text-gray-500 border-gray-200",
                };
                const badge = statusStyles[app.status] || statusStyles.Pending;
                const job = app.job || {};
                const appliedDate = app.appliedAt
                  ? new Date(app.appliedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
                  : "";
                return (
                  <div key={app._id} className="flex flex-col sm:flex-row sm:items-center gap-3 py-4 first:pt-0 last:pb-0">
                    {/* Company logo initial */}
                    <div className="w-10 h-10 rounded-xl bg-[#EBF4FF] flex items-center justify-center text-[#2E86DE] font-bold text-sm flex-shrink-0">
                      {(job.company?.[0] || "?").toUpperCase()}
                    </div>
                    {/* Job info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#1E3A5F] truncate">{job.title || "Unknown Job"}</p>
                      <p className="text-xs text-[#6B7C93]">{job.company || ""}{job.location ? ` · ${job.location}` : ""}</p>
                      {job.jobType && (
                        <span className="inline-block mt-1 text-xs bg-[#F4F6F9] text-[#6B7C93] px-2 py-0.5 rounded-full">{job.jobType}</span>
                      )}
                    </div>
                    {/* Status + Date */}
                    <div className="flex sm:flex-col items-start sm:items-end gap-2 flex-shrink-0">
                      <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${badge}`}>
                        {app.status}
                      </span>
                      {appliedDate && (
                        <span className="text-xs text-[#6B7C93]">Applied {appliedDate}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 mb-10">
          <Link to="/home" className="flex-1 text-center py-3 rounded-xl border border-[#D8E2EE] text-sm font-semibold text-[#1E3A5F] hover:border-[#2E86DE] hover:text-[#2E86DE] transition-all duration-200">
            ← Back to Home
          </Link>
          <button onClick={handleLogout} className="flex-1 py-3 rounded-xl bg-red-50 border border-red-200 text-sm font-semibold text-red-600 hover:bg-red-100 transition-all duration-200">
            Log Out
          </button>
        </div>
      </div>

      {/* ── Edit Modal ─────────────────────────────────────────────── */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">

            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#D8E2EE]">
              <h2 className="text-base font-bold text-[#1E3A5F]">Edit Profile</h2>
              <button onClick={() => setEditOpen(false)} className="text-[#6B7C93] hover:text-[#1E3A5F]">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-[#D8E2EE] px-6 gap-1 overflow-x-auto">
              {TABS.map((tab, i) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(i)}
                  className={`text-xs font-semibold px-4 py-3 whitespace-nowrap border-b-2 transition-colors ${
                    activeTab === i
                      ? "border-[#2E86DE] text-[#2E86DE]"
                      : "border-transparent text-[#6B7C93] hover:text-[#1E3A5F]"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

              {/* Tab 0: Basic Info */}
              {activeTab === 0 && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Full Name">
                      <Input value={form.name} onChange={e => setField("name", e.target.value)} placeholder="John Doe" />
                    </Field>
                    <Field label="Headline">
                      <Input value={form.headline} onChange={e => setField("headline", e.target.value)} placeholder="Senior Frontend Developer" />
                    </Field>
                  </div>
                  <Field label="Bio">
                    <Textarea value={form.bio} onChange={e => setField("bio", e.target.value)} placeholder="Brief about yourself..." />
                  </Field>
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Phone">
                      <Input value={form.phone} onChange={e => setField("phone", e.target.value)} placeholder="+1 234 567 890" />
                    </Field>
                    <Field label="Location">
                      <Input value={form.address} onChange={e => setField("address", e.target.value)} placeholder="New York, NY" />
                    </Field>
                    <Field label="Current Company">
                      <Input value={form.currentCompany} onChange={e => setField("currentCompany", e.target.value)} placeholder="Acme Inc." />
                    </Field>
                    <Field label="Current Job Title">
                      <Input value={form.currentJobTitle} onChange={e => setField("currentJobTitle", e.target.value)} placeholder="Software Engineer" />
                    </Field>
                    <Field label="Years of Experience">
                      <Input type="number" min="0" value={form.yearsOfExperience} onChange={e => setField("yearsOfExperience", e.target.value)} placeholder="3" />
                    </Field>
                  </div>
                </>
              )}

              {/* Tab 1: Skills & Links */}
              {activeTab === 1 && (
                <>
                  <Field label="Skills (comma-separated)">
                    <Input value={form.skills} onChange={e => setField("skills", e.target.value)} placeholder="React, Node.js, MongoDB" />
                  </Field>
                  <Field label="LinkedIn URL">
                    <Input value={form.linkedIn} onChange={e => setField("linkedIn", e.target.value)} placeholder="https://linkedin.com/in/..." />
                  </Field>
                  <Field label="GitHub URL">
                    <Input value={form.github} onChange={e => setField("github", e.target.value)} placeholder="https://github.com/..." />
                  </Field>
                  <Field label="Portfolio URL">
                    <Input value={form.portfolio} onChange={e => setField("portfolio", e.target.value)} placeholder="https://mysite.com" />
                  </Field>
                  <Field label="Resume URL">
                    <Input value={form.resumeURL} onChange={e => setField("resumeURL", e.target.value)} placeholder="https://drive.google.com/..." />
                  </Field>
                </>
              )}

              {/* Tab 2: Experience */}
              {activeTab === 2 && (
                <>
                  {form.experience?.map((exp, i) => (
                    <div key={i} className="border border-[#D8E2EE] rounded-xl p-4 space-y-3 relative">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider">Position {i + 1}</span>
                        {form.experience.length > 1 && (
                          <button onClick={() => removeExp(i)} className="text-xs text-red-500 hover:text-red-700 font-medium">Remove</button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Job Title"><Input value={exp.jobTitle} onChange={e => setExp(i, "jobTitle", e.target.value)} placeholder="Software Engineer" /></Field>
                        <Field label="Company"><Input value={exp.company} onChange={e => setExp(i, "company", e.target.value)} placeholder="Acme Inc." /></Field>
                        <Field label="Location"><Input value={exp.location} onChange={e => setExp(i, "location", e.target.value)} placeholder="Remote" /></Field>
                        <Field label="Start Date"><Input value={exp.startDate} onChange={e => setExp(i, "startDate", e.target.value)} placeholder="Jan 2022" /></Field>
                        <Field label="End Date"><Input value={exp.endDate} onChange={e => setExp(i, "endDate", e.target.value)} placeholder="Present" /></Field>
                      </div>
                      <Field label="Description"><Textarea value={exp.description} onChange={e => setExp(i, "description", e.target.value)} placeholder="Responsibilities..." /></Field>
                    </div>
                  ))}
                  <button onClick={addExp} className="w-full py-2.5 rounded-xl border border-dashed border-[#2E86DE] text-xs font-semibold text-[#2E86DE] hover:bg-[#EBF4FF] transition-colors">
                    + Add Position
                  </button>
                </>
              )}

              {/* Tab 3: Education */}
              {activeTab === 3 && (
                <>
                  {form.education?.map((edu, i) => (
                    <div key={i} className="border border-[#D8E2EE] rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#1E3A5F] uppercase tracking-wider">Entry {i + 1}</span>
                        {form.education.length > 1 && (
                          <button onClick={() => removeEdu(i)} className="text-xs text-red-500 hover:text-red-700 font-medium">Remove</button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Institution"><Input value={edu.institution} onChange={e => setEdu(i, "institution", e.target.value)} placeholder="MIT" /></Field>
                        <Field label="Degree"><Input value={edu.degree} onChange={e => setEdu(i, "degree", e.target.value)} placeholder="B.Sc." /></Field>
                        <Field label="Field of Study"><Input value={edu.fieldOfStudy} onChange={e => setEdu(i, "fieldOfStudy", e.target.value)} placeholder="Computer Science" /></Field>
                        <Field label="Start Year"><Input type="number" value={edu.startYear} onChange={e => setEdu(i, "startYear", e.target.value)} placeholder="2018" /></Field>
                        <Field label="End Year"><Input type="number" value={edu.endYear} onChange={e => setEdu(i, "endYear", e.target.value)} placeholder="2022" /></Field>
                      </div>
                    </div>
                  ))}
                  <button onClick={addEdu} className="w-full py-2.5 rounded-xl border border-dashed border-[#2E86DE] text-xs font-semibold text-[#2E86DE] hover:bg-[#EBF4FF] transition-colors">
                    + Add Education
                  </button>
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-[#D8E2EE]">
              <div className="flex gap-1">
                {TABS.map((_, i) => (
                  <div key={i} className={`w-2 h-2 rounded-full transition-colors ${ activeTab === i ? "bg-[#2E86DE]" : "bg-[#D8E2EE]" }`} />
                ))}
              </div>
              <div className="flex gap-3">
                <button onClick={() => setEditOpen(false)} className="text-sm font-semibold text-[#6B7C93] hover:text-[#1E3A5F] px-4 py-2 rounded-lg border border-[#D8E2EE] hover:border-[#1E3A5F] transition-colors">
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="text-sm font-semibold text-white bg-[#2E86DE] hover:bg-[#1a6cbf] disabled:opacity-60 px-5 py-2 rounded-lg transition-colors flex items-center gap-2"
                >
                  {saving && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══ FLOATING CHAT WIDGET ══════════════════════════════════════════════ */}
      {/* Floating button */}
      <button
        onClick={() => { setChatOpen((v) => !v); if (!chatOpen) setChatView("list"); }}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-[#2E86DE] hover:bg-[#1a6cbf] rounded-full shadow-xl shadow-[#2E86DE]/40 flex items-center justify-center text-white transition-all hover:scale-110 active:scale-95"
        aria-label="Messages"
      >
        {chatOpen ? (
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        ) : (
          <>
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            {totalChatUnread > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {totalChatUnread > 9 ? "9+" : totalChatUnread}
              </span>
            )}
          </>
        )}
      </button>

      {/* Chat panel */}
      {chatOpen && (
        <div className="fixed bottom-24 right-6 z-50 w-[370px] max-h-[540px] bg-white rounded-2xl shadow-2xl shadow-black/20 flex flex-col overflow-hidden border border-[#D8E2EE]"
          style={{ animation: "chatSlideUp 0.2s ease-out" }}>

          {/* Panel header */}
          <div className="bg-[#1E3A5F] px-4 py-3 flex items-center gap-3 shrink-0">
            {chatView === "thread" ? (
              <>
                <button onClick={() => { setChatView("list"); setChatActiveConv(null); chatActiveRef.current = null; }}
                  className="text-white/70 hover:text-white transition-colors">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="15 18 9 12 15 6"/>
                  </svg>
                </button>
                <div className={`${chatColor(chatActiveConv?.other?.name)} w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0`}>
                  {chatInitials(chatActiveConv?.other?.name)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-white text-sm font-semibold truncate">{chatActiveConv?.other?.name}</div>
                  <div className="text-white/50 text-[10px] capitalize">{chatActiveConv?.other?.role || "Recruiter"}</div>
                </div>
              </>
            ) : chatView === "recruiters" ? (
              <>
                <button onClick={() => setChatView("list")} className="text-white/70 hover:text-white transition-colors">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="15 18 9 12 15 6"/>
                  </svg>
                </button>
                <span className="text-white text-sm font-bold flex-1">Choose a Recruiter</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4 text-white/80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
                <span className="text-white text-sm font-bold flex-1">Messages</span>
                {totalChatUnread > 0 && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 bg-red-500 text-white rounded-full">
                    {totalChatUnread}
                  </span>
                )}
              </>
            )}
          </div>

          {/* Panel body */}
          {chatView === "list" && (
            <div className="flex-1 overflow-y-auto min-h-0">
              {chatConvsLoading ? (
                <div className="flex items-center justify-center h-24 text-[#6B7C93] text-sm">Loading…</div>
              ) : chatConvs.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 gap-3 px-6 text-center">
                  <span className="text-4xl">💬</span>
                  <p className="text-sm text-[#6B7C93]">No conversations yet. Start chatting with a recruiter!</p>
                  <button onClick={openRecruiters}
                    className="px-4 py-2 bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold rounded-xl transition-all">
                    Browse Recruiters
                  </button>
                </div>
              ) : (
                <>
                  {chatConvs.sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt)).map((conv) => (
                    <button key={conv._id} onClick={() => openChatConv(conv)}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[#F4F6F9] transition-all border-b border-[#F4F6F9] text-left">
                      <div className={`${chatColor(conv.other?.name)} w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0`}>
                        {chatInitials(conv.other?.name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="text-sm font-semibold text-[#1E3A5F] truncate">{conv.other?.name}</span>
                          <span className="text-[10px] text-[#6B7C93] shrink-0 ml-1">{chatFmtTime(conv.lastMessageAt)}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-[#6B7C93] truncate">{conv.lastMessage || "No messages yet"}</span>
                          {conv.unread > 0 && (
                            <span className="ml-1 bg-[#2E86DE] text-white text-[10px] font-bold min-w-[16px] h-4 rounded-full flex items-center justify-center shrink-0">
                              {conv.unread}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                  <button onClick={openRecruiters}
                    className="w-full py-3 text-xs text-[#2E86DE] font-semibold hover:bg-[#EBF4FF] transition-colors border-t border-[#D8E2EE]">
                    + Start chat with a recruiter
                  </button>
                </>
              )}
            </div>
          )}

          {chatView === "recruiters" && (
            <div className="flex-1 overflow-y-auto min-h-0">
              {recLoading ? (
                <div className="flex items-center justify-center h-24 text-[#6B7C93] text-sm">Loading recruiters…</div>
              ) : recruiters.length === 0 ? (
                <div className="flex items-center justify-center h-24 text-[#6B7C93] text-sm">No recruiters found.</div>
              ) : recruiters.map((rec) => (
                <button key={rec._id} onClick={() => startChatWithRecruiter(rec)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[#F4F6F9] transition-all border-b border-[#F4F6F9] text-left">
                  <div className={`${chatColor(rec.name)} w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0`}>
                    {chatInitials(rec.name)}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#1E3A5F]">{rec.name}</div>
                    <div className="text-xs text-[#6B7C93] capitalize">Recruiter</div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {chatView === "thread" && (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5 min-h-0" style={{ maxHeight: "340px" }}>
                {chatMsgsLoading ? (
                  <div className="flex items-center justify-center h-20 text-[#6B7C93] text-sm">Loading…</div>
                ) : chatMessages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-20 gap-1 text-center">
                    <p className="text-sm text-[#6B7C93]">Say hi to {chatActiveConv?.other?.name?.split(" ")[0]}!</p>
                  </div>
                ) : chatMessages.map((msg) => {
                  const senderId = msg.sender?._id || msg.sender;
                  const isMe = senderId?.toString() === myId;
                  return (
                    <div key={msg._id} className={`flex ${isMe ? "justify-end" : "justify-start"} items-end gap-1.5`}>
                      {!isMe && (
                        <div className={`${chatColor(chatActiveConv?.other?.name)} w-6 h-6 rounded-full flex items-center justify-center text-white text-[9px] font-bold shrink-0`}>
                          {chatInitials(chatActiveConv?.other?.name)}
                        </div>
                      )}
                      <div className={`max-w-[70%] px-3 py-2 rounded-2xl text-sm break-words ${
                        isMe ? "bg-[#2E86DE] text-white rounded-br-sm" : "bg-[#F4F6F9] text-[#1E3A5F] border border-[#D8E2EE] rounded-bl-sm"
                      }`}>
                        {msg.text}
                        <div className={`text-[9px] mt-0.5 ${isMe ? "text-white/60" : "text-[#aab8cb]"} text-right`}>
                          {new Date(msg.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {chatPeerTyping && (
                  <div className="flex items-end gap-1.5">
                    <div className={`${chatColor(chatActiveConv?.other?.name)} w-6 h-6 rounded-full flex items-center justify-center text-white text-[9px] font-bold shrink-0`}>
                      {chatInitials(chatActiveConv?.other?.name)}
                    </div>
                    <div className="bg-[#F4F6F9] border border-[#D8E2EE] rounded-2xl rounded-bl-sm px-3 py-2 flex items-center gap-1">
                      {[0,1,2].map((i) => (
                        <div key={i} className="w-1.5 h-1.5 bg-[#aab8cb] rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </div>
                  </div>
                )}
                <div ref={chatBottomRef} />
              </div>

              {/* Input */}
              <div className="px-3 py-2.5 border-t border-[#D8E2EE] shrink-0 flex items-end gap-2">
                <textarea
                  ref={chatInputRef}
                  rows={1}
                  value={chatDraft}
                  onChange={(e) => {
                    handleChatDraftChange(e.target.value);
                    e.target.style.height = "auto";
                    e.target.style.height = Math.min(e.target.scrollHeight, 80) + "px";
                  }}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChatMessage(); } }}
                  placeholder="Type a message…"
                  className="flex-1 resize-none text-sm border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl px-3 py-2 outline-none text-[#1E3A5F] placeholder-[#aab8cb] bg-[#F8FAFC] max-h-[80px]"
                  style={{ overflow: "hidden" }}
                />
                <button onClick={sendChatMessage} disabled={!chatDraft.trim()}
                  className="w-9 h-9 bg-[#2E86DE] hover:bg-[#1a6cbf] disabled:opacity-40 disabled:cursor-not-allowed rounded-full flex items-center justify-center text-white transition-all shrink-0">
                  <svg className="w-3.5 h-3.5 translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                  </svg>
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* chat slide-up animation */}
      <style>{`@keyframes chatSlideUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }`}</style>

    </div>
  );
};

export default Profile;

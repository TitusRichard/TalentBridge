import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  getConversationsAPI,
  getOrCreateConversationAPI,
  getMessagesAPI,
  markReadAPI,
  searchChatUsersAPI,
} from "../services/allAPIs";
import { getSocket } from "../services/socket";

// â”€â”€ Sidebar â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const SIDEBAR_ITEMS = [
  { icon: "📊", label: "Dashboard",    path: "/recruiter"              },
  { icon: "💼", label: "My Jobs",      path: "/recruiter/jobs"         },
  { icon: "📋", label: "Applications", path: "/recruiter/applications" },
  { icon: "👤", label: "Candidates",   path: "/recruiter/candidates"   },
  { icon: "📅", label: "Interviews",   path: "/recruiter/interviews"   },
  { icon: "💬", label: "Messages",     path: "/recruiter/messages"     },
  { icon: "📈", label: "Analytics",    path: "/recruiter/analytics"    },
  { icon: "⚙️", label: "Settings",     path: "/recruiter/settings"     },
];

// â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const initials = (name = "") =>
  name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "??";

const COLORS = [
  "bg-[#14B8A6]","bg-[#8B5CF6]","bg-[#635BFF]","bg-[#1E3A5F]",
  "bg-[#F59E0B]","bg-[#7C3AED]","bg-[#10B981]","bg-[#FF5A5F]",
];
const avatarColor = (name = "") =>
  COLORS[(name?.charCodeAt(0) || 65) % COLORS.length];

const fmtTime = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  const diffDays = Math.floor((now - d) / 86400000);
  if (diffDays === 0)
    return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return d.toLocaleDateString("en-US", { weekday: "short" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const fmtMsgTime = (iso) =>
  new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

// â”€â”€ Component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const RecruiterMessages = () => {
  const navigate = useNavigate();
  const me = JSON.parse(sessionStorage.getItem("user") || "null");
  const myId = me?._id || me?.id || "";

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [toast,       setToast]       = useState(null);

  // Conversations list
  const [conversations,  setConversations]  = useState([]);
  const [convsLoading,   setConvsLoading]   = useState(true);
  const [searchQuery,    setSearchQuery]    = useState("");

  // Active conversation
  const [activeConv,  setActiveConv]  = useState(null);
  const [messages,    setMessages]    = useState([]);
  const [msgsLoading, setMsgsLoading] = useState(false);

  // Compose
  const [draft,      setDraft]      = useState("");
  const [peerTyping, setPeerTyping] = useState(false);
  const typingTimer = useRef(null);

  // New chat search
  const [newChatOpen,   setNewChatOpen]   = useState(false);
  const [userSearch,    setUserSearch]    = useState("");
  const [userResults,   setUserResults]   = useState([]);
  const [userSearching, setUserSearching] = useState(false);

  const bottomRef     = useRef(null);
  const inputRef      = useRef(null);
  const socketRef     = useRef(null);
  const activeConvRef = useRef(null);

  const showToast = (msg, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  // â”€â”€ Load conversations â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const loadConversations = useCallback(async () => {
    try {
      const res = await getConversationsAPI();
      if (res.status === 200) setConversations(res.data.conversations || []);
    } catch {
      showToast("Failed to load conversations.", false);
    } finally {
      setConvsLoading(false);
    }
  }, []);

  // â”€â”€ Connect socket â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  useEffect(() => {
    loadConversations();

    const socket = getSocket();
    socketRef.current = socket;
    if (!socket) return;

    socket.on("new_message", (msg) => {
      const convId = msg.conversation?._id || msg.conversation;
      if (activeConvRef.current?._id === convId) {
        setMessages((prev) => {
          // Replace any matching optimistic message, or add if not present
          const withoutOpt = prev.filter(
            (m) => !(String(m._id).startsWith("opt-") && m.text === msg.text)
          );
          return withoutOpt.find((m) => m._id === msg._id)
            ? withoutOpt
            : [...withoutOpt, msg];
        });
        markReadAPI(convId).catch(() => {});
      }
      setConversations((prev) =>
        prev.map((c) =>
          c._id === convId
            ? { ...c, lastMessage: msg.text, lastMessageAt: msg.createdAt,
                unread: activeConvRef.current?._id === convId ? 0 : (c.unread || 0) + 1 }
            : c
        )
      );
    });

    socket.on("conversation_updated", ({ conversationId, lastMessage, lastMessageAt }) => {
      setConversations((prev) =>
        prev.map((c) => c._id === conversationId ? { ...c, lastMessage, lastMessageAt } : c)
      );
    });

    socket.on("peer_typing",      () => setPeerTyping(true));
    socket.on("peer_stop_typing", () => setPeerTyping(false));

    return () => {
      socket.off("new_message");
      socket.off("conversation_updated");
      socket.off("peer_typing");
      socket.off("peer_stop_typing");
    };
  }, [loadConversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, peerTyping]);

  // â”€â”€ Open conversation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const openConversation = async (conv) => {
    if (activeConvRef.current && socketRef.current)
      socketRef.current.emit("leave_conversation", activeConvRef.current._id);

    setActiveConv(conv);
    activeConvRef.current = conv;
    setMessages([]);
    setPeerTyping(false);
    setMsgsLoading(true);
    socketRef.current?.emit("join_conversation", conv._id);

    try {
      const res = await getMessagesAPI(conv._id);
      if (res.status === 200) setMessages(res.data.messages || []);
    } catch { showToast("Failed to load messages.", false); }
    finally { setMsgsLoading(false); }

    await markReadAPI(conv._id).catch(() => {});
    setConversations((prev) => prev.map((c) => c._id === conv._id ? { ...c, unread: 0 } : c));
    inputRef.current?.focus();
  };

  // â”€â”€ Send message â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const sendMessage = () => {
    if (!draft.trim() || !activeConv || !socketRef.current) return;
    socketRef.current.emit("send_message", { conversationId: activeConv._id, text: draft.trim() });

    const optimistic = {
      _id: `opt-${Date.now()}`,
      conversation: activeConv._id,
      sender: { _id: myId, name: me?.name, role: me?.role },
      text: draft.trim(),
      read: false,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    setConversations((prev) =>
      prev.map((c) =>
        c._id === activeConv._id
          ? { ...c, lastMessage: draft.trim(), lastMessageAt: optimistic.createdAt }
          : c
      )
    );
    setDraft("");
    socketRef.current.emit("stop_typing", { conversationId: activeConv._id });
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const handleDraftChange = (val) => {
    setDraft(val);
    if (!activeConv || !socketRef.current) return;
    socketRef.current.emit("typing", { conversationId: activeConv._id });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      socketRef.current?.emit("stop_typing", { conversationId: activeConv._id });
    }, 2000);
  };

  // â”€â”€ New chat â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleUserSearch = async (q) => {
    setUserSearch(q);
    if (!q.trim()) { setUserResults([]); return; }
    setUserSearching(true);
    try {
      const res = await searchChatUsersAPI(q);
      setUserResults(res.data.users || []);
    } catch { setUserResults([]); }
    finally { setUserSearching(false); }
  };

  const startChatWith = async (user) => {
    setNewChatOpen(false); setUserSearch(""); setUserResults([]);
    try {
      const res = await getOrCreateConversationAPI(user._id);
      if (res.status === 200) {
        const conv = res.data.conversation;
        setConversations((prev) => prev.find((c) => c._id === conv._id) ? prev : [conv, ...prev]);
        openConversation(conv);
      }
    } catch (err) { console.error("startChatWith error:", err?.response?.data || err?.message || err); showToast("Could not start conversation.", false); }
  };

  const filteredConvs = conversations
    .filter((c) =>
      !searchQuery ||
      c.other?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.lastMessage?.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));

  const totalUnread = conversations.reduce((n, c) => n + (c.unread || 0), 0);

  // â”€â”€ Render â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  return (
    <div className="min-h-screen bg-[#F4F6F9] font-sans text-[#1E3A5F] flex">

      {/* â•â• SIDEBAR â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <aside className={`${sidebarOpen ? "w-56" : "w-16"} bg-linear-to-b from-[#1E3A5F] to-[#0f2240] shrink-0 flex flex-col transition-all duration-300 z-20 min-h-screen`}>
        <div className="h-16 flex items-center px-4 border-b border-white/10 gap-3 overflow-hidden">
          <div className="w-8 h-8 bg-[#2E86DE] rounded-lg flex items-center justify-center shrink-0">
            <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
              <path d="M20 6h-2.18c.07-.44.18-.88.18-1.35C18 2.99 16.54 1.5 14.72 1.5c-1.22 0-2.3.72-2.97 1.8L12 4.35l-.75-1.05C10.58 2.22 9.5 1.5 8.28 1.5 6.46 1.5 5 2.99 5 4.65c0 .47.11.91.18 1.35H3c-1.1 0-2 .9-2 2v13c0 1.1.9 2 2 2h17c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z" />
            </svg>
          </div>
          {sidebarOpen && <span className="text-white font-bold text-sm truncate">HireWave</span>}
        </div>

        <nav className="flex-1 py-3 space-y-0.5 px-2 overflow-hidden">
          {SIDEBAR_ITEMS.map((item) => {
            const active = item.label === "Messages";
            return (
              <button key={item.label} onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active ? "bg-[#2E86DE] text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}>
                <span className="text-base shrink-0">{item.icon}</span>
                {sidebarOpen && <span className="truncate">{item.label}</span>}
                {sidebarOpen && item.label === "Messages" && totalUnread > 0 && (
                  <span className="ml-auto bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0">
                    {totalUnread}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10">
          <div className={`flex items-center gap-2.5 ${!sidebarOpen && "justify-center"}`}>
            <div className={`${avatarColor(me?.name)} w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0`}>
              {initials(me?.name)}
            </div>
            {sidebarOpen && (
              <div className="min-w-0">
                <div className="text-white text-xs font-semibold truncate">{me?.name || "Recruiter"}</div>
                <div className="text-white/50 text-[10px] truncate">{me?.email || ""}</div>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* â•â• MAIN â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#D8E2EE] flex items-center px-6 gap-4 shrink-0">
          <button onClick={() => setSidebarOpen((v) => !v)}
            className="w-8 h-8 bg-[#F4F6F9] hover:bg-[#D8E2EE] rounded-lg flex items-center justify-center text-[#6B7C93] transition-all">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
          <h1 className="text-lg font-bold text-[#1E3A5F]">Messages</h1>
          {totalUnread > 0 && (
            <span className="text-xs font-semibold px-2.5 py-1 bg-red-50 text-red-600 border border-red-200 rounded-full">
              {totalUnread} unread
            </span>
          )}
        </header>

        <div className="flex-1 flex min-h-0">
          {/* â”€â”€ Conversation list â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
          <div className="w-80 shrink-0 border-r border-[#D8E2EE] bg-white flex flex-col min-h-0">
            <div className="p-4 border-b border-[#D8E2EE] space-y-2.5">
              <div className="relative">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search conversations…"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[#F4F6F9] border border-transparent focus:border-[#2E86DE] focus:bg-white rounded-xl outline-none transition-all text-[#1E3A5F] placeholder-[#aab8cb]" />
              </div>
              <button onClick={() => setNewChatOpen(true)}
                className="w-full flex items-center justify-center gap-2 py-2 bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold rounded-xl transition-all shadow-md shadow-[#2E86DE]/20">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                New Chat
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {convsLoading ? (
                <div className="flex items-center justify-center h-32 text-[#6B7C93] text-sm">Loading…</div>
              ) : filteredConvs.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 text-[#6B7C93] text-sm gap-2 px-4 text-center">
                  <span className="text-3xl">💬</span>
                  {conversations.length === 0
                    ? "No conversations yet. Start one!"
                    : "No results."}
                </div>
              ) : filteredConvs.map((conv) => {
                const isActive = activeConv?._id === conv._id;
                const name     = conv.other?.name || "Unknown";
                return (
                  <button key={conv._id} onClick={() => openConversation(conv)}
                    className={`w-full flex items-center gap-3 px-4 py-3.5 text-left transition-all border-b border-[#F4F6F9] ${
                      isActive ? "bg-[#EBF4FF] border-l-2 border-l-[#2E86DE]" : "hover:bg-[#F4F6F9]"
                    }`}>
                    <div className={`${avatarColor(name)} w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0`}>
                      {initials(name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className={`text-sm font-semibold truncate ${isActive ? "text-[#2E86DE]" : "text-[#1E3A5F]"}`}>{name}</span>
                        <span className="text-[10px] text-[#6B7C93] shrink-0 ml-2">{fmtTime(conv.lastMessageAt)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#6B7C93] truncate">{conv.lastMessage || "No messages yet"}</span>
                        {conv.unread > 0 && (
                          <span className="ml-1.5 bg-[#2E86DE] text-white text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center shrink-0">
                            {conv.unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* â”€â”€ Message thread â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
          <div className="flex-1 flex flex-col min-h-0 bg-[#F8FAFC]">
            {!activeConv ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center px-8">
                <div className="w-20 h-20 bg-[#EBF4FF] rounded-3xl flex items-center justify-center">
                  <svg className="w-10 h-10 text-[#2E86DE]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#1E3A5F] mb-1">Select a conversation</h3>
                  <p className="text-sm text-[#6B7C93]">Choose a conversation or start a new chat with a candidate.</p>
                </div>
                <button onClick={() => setNewChatOpen(true)}
                  className="px-5 py-2.5 bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold rounded-xl transition-all shadow-md shadow-[#2E86DE]/20">
                  Start New Chat
                </button>
              </div>
            ) : (
              <>
                {/* Chat header */}
                <div className="h-16 bg-white border-b border-[#D8E2EE] flex items-center px-5 gap-4 shrink-0">
                  <div className={`${avatarColor(activeConv.other?.name)} w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0`}>
                    {initials(activeConv.other?.name)}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#1E3A5F]">{activeConv.other?.name || "Unknown"}</div>
                    <div className="text-xs text-[#6B7C93] capitalize">{activeConv.other?.role || "User"}</div>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3">
                  {msgsLoading ? (
                    <div className="flex items-center justify-center h-32 text-[#6B7C93] text-sm">Loading messages…</div>
                  ) : messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full gap-2 text-[#6B7C93] text-sm">
                      <span className="text-2xl">👋</span>
                      Say hello to {activeConv.other?.name?.split(" ")[0]}!
                    </div>
                  ) : (() => {
                    let lastDate = "";
                    return messages.map((msg) => {
                      const senderId = msg.sender?._id || msg.sender;
                      const isMe = senderId?.toString() === myId;
                      const msgDate = new Date(msg.createdAt).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
                      const showDate = msgDate !== lastDate;
                      lastDate = msgDate;
                      return (
                        <div key={msg._id}>
                          {showDate && (
                            <div className="flex items-center gap-3 my-3">
                              <div className="flex-1 h-px bg-[#D8E2EE]" />
                              <span className="text-[10px] font-semibold text-[#6B7C93] px-2">{msgDate}</span>
                              <div className="flex-1 h-px bg-[#D8E2EE]" />
                            </div>
                          )}
                          <div className={`flex ${isMe ? "justify-end" : "justify-start"} items-end gap-2`}>
                            {!isMe && (
                              <div className={`${avatarColor(activeConv.other?.name)} w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0 mb-0.5`}>
                                {initials(activeConv.other?.name)}
                              </div>
                            )}
                            <div className="max-w-[65%]">
                              <div className={`px-4 py-2.5 rounded-2xl text-sm break-words ${
                                isMe
                                  ? "bg-[#2E86DE] text-white rounded-br-sm"
                                  : "bg-white text-[#1E3A5F] border border-[#D8E2EE] rounded-bl-sm shadow-sm"
                              }`}>
                                {msg.text}
                              </div>
                              <div className={`flex items-center gap-1 mt-0.5 ${isMe ? "justify-end" : "justify-start"}`}>
                                <span className="text-[10px] text-[#aab8cb]">{fmtMsgTime(msg.createdAt)}</span>
                                {isMe && (
                                  <svg className={`w-3 h-3 ${msg.read ? "text-[#2E86DE]" : "text-[#aab8cb]"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="20 6 9 17 4 12"/>
                                  </svg>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    });
                  })()}

                  {peerTyping && (
                    <div className="flex items-end gap-2">
                      <div className={`${avatarColor(activeConv.other?.name)} w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0`}>
                        {initials(activeConv.other?.name)}
                      </div>
                      <div className="bg-white border border-[#D8E2EE] rounded-2xl rounded-bl-sm px-4 py-2.5 shadow-sm flex items-center gap-1">
                        {[0,1,2].map((i) => (
                          <div key={i} className="w-1.5 h-1.5 bg-[#aab8cb] rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                        ))}
                      </div>
                    </div>
                  )}
                  <div ref={bottomRef} />
                </div>

                {/* Input */}
                <div className="bg-white border-t border-[#D8E2EE] px-5 py-4 shrink-0">
                  <div className="flex items-end gap-3">
                    <textarea
                      ref={inputRef}
                      rows={1}
                      value={draft}
                      onChange={(e) => {
                        handleDraftChange(e.target.value);
                        e.target.style.height = "auto";
                        e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
                      }}
                      onKeyDown={handleKeyDown}
                      placeholder={`Message ${activeConv.other?.name?.split(" ")[0] || ""}…`}
                      className="flex-1 resize-none border border-[#D8E2EE] focus:border-[#2E86DE] rounded-2xl px-4 py-3 text-sm outline-none transition-colors text-[#1E3A5F] placeholder-[#aab8cb] bg-[#F8FAFC] max-h-[120px]"
                      style={{ overflow: "hidden" }}
                    />
                    <button onClick={sendMessage} disabled={!draft.trim()}
                      className="w-10 h-10 bg-[#2E86DE] hover:bg-[#1a6cbf] disabled:opacity-40 disabled:cursor-not-allowed rounded-full flex items-center justify-center text-white transition-all shrink-0 shadow-md shadow-[#2E86DE]/25">
                      <svg className="w-4 h-4 translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                      </svg>
                    </button>
                  </div>
                  <p className="text-[10px] text-[#aab8cb] mt-1.5 pl-1">Enter to send · Shift+Enter for new line</p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* â•â• NEW CHAT MODAL â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {newChatOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => { setNewChatOpen(false); setUserSearch(""); setUserResults([]); }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-bold text-[#1E3A5F]">Start New Chat</h3>
              <button onClick={() => { setNewChatOpen(false); setUserSearch(""); setUserResults([]); }}
                className="w-7 h-7 bg-[#F4F6F9] hover:bg-[#D8E2EE] rounded-lg flex items-center justify-center text-[#6B7C93] transition-all">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
            <div className="relative mb-4">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7C93]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input autoFocus value={userSearch} onChange={(e) => handleUserSearch(e.target.value)}
                placeholder="Search candidates by name or email…"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-[#D8E2EE] focus:border-[#2E86DE] rounded-xl outline-none transition-colors text-[#1E3A5F] placeholder-[#aab8cb]" />
            </div>
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {userSearching ? (
                <div className="text-center py-6 text-sm text-[#6B7C93]">Searching…</div>
              ) : userResults.length === 0 && userSearch ? (
                <div className="text-center py-6 text-sm text-[#6B7C93]">No candidates found.</div>
              ) : userResults.length === 0 ? (
                <div className="text-center py-6 text-sm text-[#6B7C93]">Type to search candidates…</div>
              ) : userResults.map((u) => (
                <button key={u._id} onClick={() => startChatWith(u)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-[#F4F6F9] rounded-xl transition-all text-left">
                  <div className={`${avatarColor(u.name)} w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0`}>
                    {initials(u.name)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#1E3A5F]">{u.name}</div>
                    <div className="text-xs text-[#6B7C93] truncate">{u.email}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* â•â• TOAST â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold text-white flex items-center gap-2 ${toast.ok ? "bg-emerald-500" : "bg-red-500"}`}>
          {toast.ok ? "✓" : "✕"} {toast.msg}
        </div>
      )}
    </div>
  );
};

export default RecruiterMessages;

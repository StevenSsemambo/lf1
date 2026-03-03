import { useEffect, useState, useContext, useRef } from "react"
import { supabase } from "../lib/supabase"
import { AuthContext } from "../context/AuthContext"
import { v4 as uuidv4 } from "uuid"

/* ─── tiny icon helpers ─────────────────────────────────────────────── */
const Icon = ({ d, size = 20, color = "currentColor", strokeWidth = 1.8 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)
const SendIcon    = () => <Icon d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
const PlusIcon    = () => <Icon d="M12 5v14M5 12h14" />
const UsersIcon   = () => <Icon d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
const ChatBubble  = () => <Icon d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
const SearchIcon  = () => <Icon d="M21 21l-6-6m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0z" />
const XIcon       = () => <Icon d="M18 6L6 18M6 6l12 12" />
const LogoutIcon  = () => <Icon d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
const MenuIcon    = () => <Icon d="M3 12h18M3 6h18M3 18h18" />
const BackIcon    = () => <Icon d="M19 12H5M12 5l-7 7 7 7" />
const SettingsIcon= () => <Icon d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />

/* ─── colour palette ─────────────────────────────────────────────── */
const C = {
  bg:         "#0f1a13",
  sidebar:    "#141f17",
  card:       "#192319",
  border:     "#243028",
  accent:     "#3ecf6e",
  accentDim:  "#2a9e52",
  accentBg:   "#1a3327",
  text:       "#e8f5ec",
  textMuted:  "#7a9e85",
  bubble:     "#1e3328",
  bubbleSelf: "#2d7a4f",
  input:      "#1a2b1e",
  danger:     "#e05252",
  avatarColors: ["#2d7a4f","#1d6e8a","#7a4f2d","#6a2d7a","#2d4f7a","#7a2d4f"]
}

function avatarColor(str = "") {
  let h = 0; for (const c of str) h = (h * 31 + c.charCodeAt(0)) & 0xffff
  return C.avatarColors[h % C.avatarColors.length]
}

/* ─── Avatar ─────────────────────────────────────────────────────── */
function Avatar({ name = "?", size = 36, bg = "#2d7a4f" }) {
  const initials = (name || "?").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", background: bg,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.38, fontWeight: 700, color: "#fff",
      flexShrink: 0, letterSpacing: "0.03em", userSelect: "none"
    }}>{initials}</div>
  )
}

/* ═══════════════════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════════════════ */
export default function Chat() {
  const { user } = useContext(AuthContext)

  const [profile, setProfile]               = useState(null)
  const [conversations, setConversations]   = useState([])
  const [current, setCurrent]               = useState(null)
  const [currentConv, setCurrentConv]       = useState(null)
  const [messages, setMessages]             = useState([])
  const [text, setText]                     = useState("")
  const [allProfiles, setAllProfiles]       = useState([])
  const [searchSidebar, setSearchSidebar]   = useState("")
  const [searchModal, setSearchModal]       = useState("")

  // UI
  const [isMobile, setIsMobile]             = useState(window.innerWidth < 768)
  const [showSidebar, setShowSidebar]       = useState(true)
  const [showNewChat, setShowNewChat]       = useState(false)
  const [showNewGroup, setShowNewGroup]     = useState(false)
  const [showDrawer, setShowDrawer]         = useState(false)
  const [groupName, setGroupName]           = useState("")
  const [groupMembers, setGroupMembers]     = useState([])

  const msgEnd    = useRef(null)
  const channelRef= useRef(null)

  /* ── responsive ── */
  useEffect(() => {
    const handler = () => {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
      if (!mobile) setShowSidebar(true)
    }
    window.addEventListener("resize", handler)
    return () => window.removeEventListener("resize", handler)
  }, [])

  /* ── bootstrap ── */
  useEffect(() => {
    loadProfile()
    loadAllProfiles()
    loadConversations()
  }, [])

  useEffect(() => {
    if (!current) return
    loadMessages()
    subscribeMessages()
    return () => { if (channelRef.current) supabase.removeChannel(channelRef.current) }
  }, [current])

  useEffect(() => { msgEnd.current?.scrollIntoView({ behavior: "smooth" }) }, [messages])

  /* ── data ── */
  async function loadProfile() {
    const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single()
    setProfile(data)
  }

  async function loadAllProfiles() {
    const { data } = await supabase.from("profiles").select("*").neq("id", user.id)
    setAllProfiles(data || [])
  }

  async function loadConversations() {
    const { data: parts } = await supabase
      .from("conversation_participants").select("conversation_id").eq("user_id", user.id)
    if (!parts?.length) { setConversations([]); return }

    const ids = parts.map(p => p.conversation_id)
    const { data: convs } = await supabase
      .from("conversations").select("*").in("id", ids).order("created_at", { ascending: false })

    const enriched = await Promise.all((convs || []).map(async conv => {
      if (!conv.is_group) {
        const { data: others } = await supabase
          .from("conversation_participants")
          .select("user_id, profiles(username)")
          .eq("conversation_id", conv.id)
          .neq("user_id", user.id)
        const other = others?.[0]
        return { ...conv, displayName: other?.profiles?.username || "Chat", otherUserId: other?.user_id }
      }
      return { ...conv, displayName: conv.name || "Group" }
    }))
    setConversations(enriched)
  }

  async function loadMessages() {
    const { data } = await supabase
      .from("messages")
      .select("*, profiles(username)")
      .eq("conversation_id", current)
      .order("created_at", { ascending: true })
    setMessages(data || [])
    const conv = conversations.find(c => c.id === current)
    setCurrentConv(conv || null)
  }

  function subscribeMessages() {
    if (channelRef.current) supabase.removeChannel(channelRef.current)
    const ch = supabase.channel("room-" + current)
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "messages",
        filter: `conversation_id=eq.${current}`
      }, async payload => {
        const { data } = await supabase
          .from("profiles").select("username").eq("id", payload.new.sender_id).single()
        setMessages(prev => [...prev, { ...payload.new, profiles: data }])
      }).subscribe()
    channelRef.current = ch
  }

  /* ── start DM (FIX: properly check for existing DM) ── */
  async function startDM(otherUser) {
    setShowNewChat(false)
    setSearchModal("")

    const { data: myParts }    = await supabase.from("conversation_participants").select("conversation_id").eq("user_id", user.id)
    const { data: theirParts } = await supabase.from("conversation_participants").select("conversation_id").eq("user_id", otherUser.id)

    const myIds = new Set((myParts || []).map(p => p.conversation_id))
    const sharedId = (theirParts || []).find(p => myIds.has(p.conversation_id))?.conversation_id

    if (sharedId) {
      const { data: existing } = await supabase
        .from("conversations").select("*").eq("id", sharedId).eq("is_group", false).maybeSingle()
      if (existing) {
        await loadConversations()
        setCurrent(existing.id)
        setCurrentConv({ ...existing, displayName: otherUser.username })
        if (isMobile) setShowSidebar(false)
        return
      }
    }

    const id = uuidv4()
    const { error: ce } = await supabase.from("conversations").insert({ id, is_group: false })
    if (ce) { alert("Failed to start chat: " + ce.message); return }
    const { error: pe } = await supabase.from("conversation_participants").insert([
      { conversation_id: id, user_id: user.id },
      { conversation_id: id, user_id: otherUser.id }
    ])
    if (pe) { alert("Failed to start chat: " + pe.message); return }

    await loadConversations()
    setCurrent(id)
    setCurrentConv({ id, is_group: false, displayName: otherUser.username })
    if (isMobile) setShowSidebar(false)
  }

  /* ── create group (FIX: correct participant insert) ── */
  async function createGroup() {
    if (!groupName.trim()) { alert("Group name is required"); return }
    if (groupMembers.length === 0) { alert("Add at least one member"); return }

    const id = uuidv4()
    const { error: ce } = await supabase.from("conversations").insert({ id, is_group: true, name: groupName.trim() })
    if (ce) { alert("Failed to create group: " + ce.message); return }
    const { error: pe } = await supabase.from("conversation_participants").insert([
      { conversation_id: id, user_id: user.id },
      ...groupMembers.map(uid => ({ conversation_id: id, user_id: uid }))
    ])
    if (pe) { alert("Failed to create group: " + pe.message); return }

    setGroupName(""); setGroupMembers([]); setShowNewGroup(false)
    await loadConversations()
    setCurrent(id)
    setCurrentConv({ id, is_group: true, displayName: groupName.trim() })
    if (isMobile) setShowSidebar(false)
  }

  async function send() {
    const trimmed = text.trim()
    if (!trimmed || !current) return
    setText("")
    const { error } = await supabase.from("messages").insert({
      id: uuidv4(), conversation_id: current, sender_id: user.id, content: trimmed
    })
    if (error) alert("Send failed: " + error.message)
  }

  function openConv(conv) {
    setCurrent(conv.id)
    setCurrentConv(conv)
    if (isMobile) setShowSidebar(false)
  }

  /* ── filtered ── */
  const filteredConvs    = conversations.filter(c => c.displayName?.toLowerCase().includes(searchSidebar.toLowerCase()))
  const filteredProfiles = allProfiles.filter(p => p.username.toLowerCase().includes(searchModal.toLowerCase()))

  /* ─────────────────────────────────────────────── RENDER ─── */
  return (
    <div style={{
      display: "flex", height: "100dvh", background: C.bg,
      color: C.text, fontFamily: "'DM Sans','Segoe UI',sans-serif",
      overflow: "hidden", position: "relative"
    }}>

      {/* ══ SIDEBAR ══ */}
      <div style={{
        width: isMobile ? "100vw" : 320,
        minWidth: isMobile ? "100vw" : 320,
        background: C.sidebar, borderRight: `1px solid ${C.border}`,
        display: "flex", flexDirection: "column",
        position: isMobile ? "absolute" : "relative",
        left: 0, top: 0, bottom: 0, zIndex: 20,
        transform: isMobile && !showSidebar ? "translateX(-100%)" : "translateX(0)",
        transition: "transform 0.25s cubic-bezier(.4,0,.2,1)"
      }}>
        {/* top header */}
        <div style={{ padding: "16px 14px 12px", borderBottom: `1px solid ${C.border}`,
          display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: C.accent, letterSpacing: "-0.02em" }}>
              🌿 Leafy
            </div>
            <div style={{ fontSize: 11, color: C.textMuted, marginTop: 1 }}>
              {conversations.length} conversation{conversations.length !== 1 ? "s" : ""}
            </div>
          </div>
          <button onClick={() => setShowNewChat(true)} title="New Direct Message" style={btnSt(C.accentBg, C.accent)}>
            <ChatBubble />
          </button>
          <button onClick={() => setShowNewGroup(true)} title="New Group" style={btnSt(C.accentBg, C.accent)}>
            <UsersIcon />
          </button>
          {/* profile avatar button → opens drawer */}
          <button onClick={() => setShowDrawer(true)} title="Profile & More"
            style={{ background: "none", border: "none", cursor: "pointer", padding: 0, borderRadius: "50%" }}>
            <Avatar name={profile?.username || user?.email || "U"} size={36}
              bg={avatarColor(profile?.username || user?.email || "")} />
          </button>
        </div>

        {/* search bar */}
        <div style={{ padding: "10px 12px", borderBottom: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8,
            background: C.input, borderRadius: 10, padding: "7px 12px" }}>
            <span style={{ color: C.textMuted, flexShrink: 0 }}><SearchIcon /></span>
            <input value={searchSidebar} onChange={e => setSearchSidebar(e.target.value)}
              placeholder="Search conversations…"
              style={{ border: "none", background: "transparent", outline: "none",
                color: C.text, fontSize: 13, flex: 1, fontFamily: "inherit" }} />
          </div>
        </div>

        {/* list */}
        <div style={{ flex: 1, overflowY: "auto", padding: "6px 0" }}>
          {filteredConvs.length === 0 && (
            <div style={{ textAlign: "center", color: C.textMuted, fontSize: 13, padding: "40px 20px" }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>💬</div>
              {searchSidebar ? "No results" : "No conversations yet.\nStart a new chat!"}
            </div>
          )}
          {filteredConvs.map(c => (
            <ConvItem key={c.id} conv={c} active={current === c.id} onClick={() => openConv(c)} />
          ))}
        </div>
      </div>

      {/* ══ MAIN ══ */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, position: "relative" }}>

        {/* topbar */}
        <div style={{ height: 60, borderBottom: `1px solid ${C.border}`, flexShrink: 0,
          display: "flex", alignItems: "center", padding: "0 14px", gap: 10, background: C.sidebar }}>
          {isMobile && (
            <button onClick={() => setShowSidebar(true)} style={btnSt("transparent", C.textMuted)}>
              <BackIcon />
            </button>
          )}
          {currentConv ? (
            <>
              <Avatar name={currentConv.displayName} size={36} bg={avatarColor(currentConv.displayName)} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 15, overflow: "hidden",
                  textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{currentConv.displayName}</div>
                <div style={{ fontSize: 11, color: C.textMuted }}>
                  {currentConv.is_group ? "👥 Group chat" : "💬 Direct message"}
                </div>
              </div>
            </>
          ) : (
            <div style={{ flex: 1, color: C.textMuted, fontSize: 14 }}>Select a conversation to start chatting</div>
          )}
          <button onClick={() => setShowDrawer(true)} style={btnSt("transparent", C.textMuted)}>
            <MenuIcon />
          </button>
        </div>

        {/* messages */}
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 14px 8px",
          display: "flex", flexDirection: "column", gap: 6 }}>
          {!current && (
            <div style={{ margin: "auto", textAlign: "center", color: C.textMuted }}>
              <div style={{ fontSize: 52, marginBottom: 14 }}>🌿</div>
              <div style={{ fontSize: 19, fontWeight: 800, color: C.text, marginBottom: 6 }}>Welcome to Leafy</div>
              <div style={{ fontSize: 13, lineHeight: 1.6 }}>
                Pick a conversation from the sidebar<br />or start a new one with the icons above.
              </div>
            </div>
          )}
          {messages.map(m => (
            <MessageBubble key={m.id} msg={m} isSelf={m.sender_id === user.id} />
          ))}
          <div ref={msgEnd} />
        </div>

        {/* input bar */}
        {current && (
          <div style={{ padding: "10px 12px 16px", borderTop: `1px solid ${C.border}`,
            background: C.sidebar, display: "flex", gap: 8, alignItems: "center" }}>
            <div style={{ flex: 1, background: C.input, borderRadius: 24,
              padding: "10px 16px", display: "flex", alignItems: "center" }}>
              <input value={text}
                onChange={e => setText(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send() } }}
                placeholder="Type a message…"
                style={{ border: "none", background: "transparent", outline: "none",
                  color: C.text, fontSize: 14, flex: 1, fontFamily: "inherit" }} />
            </div>
            <button onClick={send} style={{
              width: 44, height: 44, borderRadius: "50%",
              background: text.trim() ? C.accent : C.accentBg,
              border: "none", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: text.trim() ? "#0f1a13" : C.textMuted,
              transition: "background 0.15s, transform 0.1s",
              flexShrink: 0
            }}>
              <SendIcon />
            </button>
          </div>
        )}
      </div>

      {/* ══ NEW DM MODAL ══ */}
      {showNewChat && (
        <Modal title="New Direct Message" onClose={() => { setShowNewChat(false); setSearchModal("") }}>
          <div style={{ marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8,
              background: C.input, borderRadius: 10, padding: "8px 12px" }}>
              <span style={{ color: C.textMuted }}><SearchIcon /></span>
              <input value={searchModal} onChange={e => setSearchModal(e.target.value)}
                placeholder="Search people…" autoFocus
                style={{ border: "none", background: "transparent", outline: "none",
                  color: C.text, fontSize: 13, flex: 1, fontFamily: "inherit" }} />
            </div>
          </div>
          <div style={{ maxHeight: 320, overflowY: "auto", display: "flex", flexDirection: "column", gap: 3 }}>
            {filteredProfiles.length === 0
              ? <EmptyState emoji="🔍" text="No users found" />
              : filteredProfiles.map(p => (
                <button key={p.id} onClick={() => startDM(p)}
                  style={listItemBtn()} onMouseEnter={hoverIn} onMouseLeave={hoverOut}>
                  <Avatar name={p.username} size={36} bg={avatarColor(p.username)} />
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{p.username}</span>
                </button>
              ))
            }
          </div>
        </Modal>
      )}

      {/* ══ NEW GROUP MODAL ══ */}
      {showNewGroup && (
        <Modal title="New Group Chat" onClose={() => { setShowNewGroup(false); setGroupName(""); setGroupMembers([]) }}>
          <input value={groupName} onChange={e => setGroupName(e.target.value)}
            placeholder="Group name…" autoFocus
            style={{ ...inputSt(), marginBottom: 12 }} />
          <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 6, fontWeight: 600 }}>
            Select members:
          </div>
          <div style={{ maxHeight: 280, overflowY: "auto", display: "flex", flexDirection: "column", gap: 3 }}>
            {allProfiles.map(p => {
              const sel = groupMembers.includes(p.id)
              return (
                <button key={p.id}
                  onClick={() => setGroupMembers(prev => sel ? prev.filter(id => id !== p.id) : [...prev, p.id])}
                  style={{
                    display: "flex", alignItems: "center", gap: 10,
                    background: sel ? C.accentBg : "transparent",
                    border: `1px solid ${sel ? C.accent : "transparent"}`,
                    borderRadius: 10, padding: "9px 10px", cursor: "pointer",
                    color: C.text, fontFamily: "inherit", transition: "all 0.12s", textAlign: "left"
                  }}>
                  <Avatar name={p.username} size={32} bg={avatarColor(p.username)} />
                  <span style={{ flex: 1, fontWeight: 600, fontSize: 14 }}>{p.username}</span>
                  {sel && <span style={{ color: C.accent, fontSize: 18, fontWeight: 700 }}>✓</span>}
                </button>
              )
            })}
          </div>
          {groupMembers.length > 0 && (
            <div style={{ fontSize: 12, color: C.accent, margin: "8px 0 0", fontWeight: 600 }}>
              {groupMembers.length} member{groupMembers.length !== 1 ? "s" : ""} selected
            </div>
          )}
          <button onClick={createGroup} style={{ ...primaryBtnSt(), marginTop: 14, width: "100%" }}>
            Create Group
          </button>
        </Modal>
      )}

      {/* ══ PROFILE DRAWER ══ */}
      {showDrawer && (
        <>
          <div onClick={() => setShowDrawer(false)}
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 40 }} />
          <div style={{
            position: "fixed", right: 0, top: 0, bottom: 0,
            width: Math.min(300, window.innerWidth),
            background: C.sidebar, borderLeft: `1px solid ${C.border}`,
            zIndex: 50, display: "flex", flexDirection: "column",
            padding: "22px 18px 24px",
            animation: "slideIn 0.22s ease"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 26 }}>
              <span style={{ fontWeight: 800, fontSize: 17 }}>Profile & Menu</span>
              <button onClick={() => setShowDrawer(false)} style={iconBtnSt()}><XIcon /></button>
            </div>

            {/* avatar card */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center",
              gap: 10, marginBottom: 22, padding: "20px", background: C.card,
              borderRadius: 14, border: `1px solid ${C.border}` }}>
              <Avatar name={profile?.username || user?.email || "U"} size={72}
                bg={avatarColor(profile?.username || user?.email || "")} />
              <div style={{ textAlign: "center" }}>
                <div style={{ fontWeight: 800, fontSize: 18, color: C.text }}>{profile?.username || "—"}</div>
                <div style={{ color: C.textMuted, fontSize: 12, marginTop: 3 }}>{user?.email}</div>
              </div>
            </div>

            {/* stats */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 20 }}>
              <StatCard label="Chats"    value={conversations.filter(c => !c.is_group).length} />
              <StatCard label="Groups"   value={conversations.filter(c =>  c.is_group).length} />
              <StatCard label="Messages" value={messages.length} />
            </div>

            <DrawerItem icon={<ChatBubble />}   label="New Direct Message" onClick={() => { setShowDrawer(false); setShowNewChat(true) }} />
            <DrawerItem icon={<UsersIcon />}    label="New Group"          onClick={() => { setShowDrawer(false); setShowNewGroup(true) }} />
            <DrawerItem icon={<SettingsIcon />} label="Settings"           onClick={() => alert("Settings – coming soon!")} />

            <div style={{ flex: 1 }} />
            <button onClick={() => supabase.auth.signOut()}
              style={{
                display: "flex", alignItems: "center", gap: 10,
                background: "transparent", border: `1px solid ${C.danger}40`,
                borderRadius: 10, padding: "12px 14px", cursor: "pointer",
                color: C.danger, fontWeight: 700, fontSize: 14, width: "100%",
                fontFamily: "inherit", transition: "background 0.15s"
              }}
              onMouseEnter={e => e.currentTarget.style.background = "#e0525218"}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
              <LogoutIcon /> Sign Out
            </button>
          </div>
        </>
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,600;0,9..40,700;0,9..40,800&display=swap');
        *, *::before, *::after { box-sizing: border-box; }
        body, html { margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 4px; }
        @keyframes slideIn { from { transform: translateX(100%) } to { transform: translateX(0) } }
        @keyframes fadeUp  { from { opacity:0; transform:translateY(12px) scale(.97) } to { opacity:1; transform:none } }
      `}</style>
    </div>
  )
}

/* ── sub-components ──────────────────────────────────────────────── */
function ConvItem({ conv, active, onClick }) {
  return (
    <div onClick={onClick} style={{
      display: "flex", alignItems: "center", gap: 10,
      padding: "10px 14px", cursor: "pointer",
      background: active ? C.accentBg : "transparent",
      borderLeft: `3px solid ${active ? C.accent : "transparent"}`,
      transition: "all 0.12s"
    }} onMouseEnter={e => { if (!active) e.currentTarget.style.background = C.card }}
       onMouseLeave={e => { if (!active) e.currentTarget.style.background = "transparent" }}>
      <Avatar name={conv.displayName} size={42} bg={avatarColor(conv.displayName)} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 14, color: active ? C.accent : C.text,
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{conv.displayName}</div>
        <div style={{ fontSize: 11, color: C.textMuted, marginTop: 1 }}>
          {conv.is_group ? "👥 Group" : "💬 Direct"}
        </div>
      </div>
    </div>
  )
}

function MessageBubble({ msg, isSelf }) {
  const time = new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  return (
    <div style={{ display: "flex", flexDirection: isSelf ? "row-reverse" : "row",
      alignItems: "flex-end", gap: 7, maxWidth: "100%" }}>
      {!isSelf && <Avatar name={msg.profiles?.username || "?"} size={28}
        bg={avatarColor(msg.profiles?.username || "")} />}
      <div style={{ maxWidth: "72%", minWidth: 0 }}>
        {!isSelf && (
          <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 3, marginLeft: 4 }}>
            {msg.profiles?.username}
          </div>
        )}
        <div style={{
          background: isSelf ? C.bubbleSelf : C.bubble,
          borderRadius: isSelf ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
          padding: "10px 14px", fontSize: 14, lineHeight: 1.5,
          wordBreak: "break-word", color: C.text,
          boxShadow: "0 1px 4px rgba(0,0,0,0.25)"
        }}>{msg.content}</div>
        <div style={{ fontSize: 10, color: C.textMuted, marginTop: 4,
          textAlign: isSelf ? "right" : "left",
          marginRight: isSelf ? 4 : 0, marginLeft: isSelf ? 0 : 4 }}>{time}</div>
      </div>
    </div>
  )
}

function Modal({ title, onClose, children }) {
  return (
    <>
      <div onClick={onClose}
        style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 60 }} />
      <div style={{
        position: "fixed", top: "50%", left: "50%",
        transform: "translate(-50%,-50%)",
        background: C.sidebar, borderRadius: 18,
        border: `1px solid ${C.border}`,
        padding: "22px 18px", width: "92%", maxWidth: 400,
        zIndex: 70, animation: "fadeUp 0.2s ease",
        boxShadow: "0 24px 60px rgba(0,0,0,0.55)"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between",
          alignItems: "center", marginBottom: 16 }}>
          <span style={{ fontWeight: 800, fontSize: 17 }}>{title}</span>
          <button onClick={onClose} style={iconBtnSt()}><XIcon /></button>
        </div>
        {children}
      </div>
    </>
  )
}

function StatCard({ label, value }) {
  return (
    <div style={{ background: C.bg, borderRadius: 10, padding: "10px 6px",
      textAlign: "center", border: `1px solid ${C.border}` }}>
      <div style={{ fontWeight: 800, fontSize: 20, color: C.accent }}>{value}</div>
      <div style={{ fontSize: 10, color: C.textMuted, marginTop: 2 }}>{label}</div>
    </div>
  )
}

function DrawerItem({ icon, label, onClick }) {
  return (
    <button onClick={onClick} style={{
      display: "flex", alignItems: "center", gap: 12,
      background: "transparent", border: "none", borderRadius: 10,
      padding: "12px 10px", cursor: "pointer", color: C.text,
      fontWeight: 600, fontSize: 14, width: "100%", marginBottom: 3,
      fontFamily: "inherit", transition: "background 0.12s"
    }} onMouseEnter={e => e.currentTarget.style.background = C.card}
       onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
      <span style={{ color: C.accent }}>{icon}</span>{label}
    </button>
  )
}

function EmptyState({ emoji, text }) {
  return (
    <div style={{ textAlign: "center", color: C.textMuted, padding: "24px 16px", fontSize: 13 }}>
      <div style={{ fontSize: 28, marginBottom: 6 }}>{emoji}</div>{text}
    </div>
  )
}

/* ── style helpers ───────────────────────────────────────────────── */
function btnSt(bg, color) {
  return {
    background: bg, border: "none", borderRadius: 8,
    padding: "7px 8px", cursor: "pointer", color,
    display: "flex", alignItems: "center", justifyContent: "center",
    flexShrink: 0, transition: "opacity 0.15s"
  }
}
function iconBtnSt() {
  return {
    background: "transparent", border: "none", cursor: "pointer",
    color: C.textMuted, display: "flex", alignItems: "center",
    justifyContent: "center", borderRadius: 6, padding: 4
  }
}
function inputSt() {
  return {
    width: "100%", background: C.input, border: `1px solid ${C.border}`,
    borderRadius: 10, padding: "10px 14px", color: C.text,
    fontSize: 14, outline: "none", fontFamily: "inherit"
  }
}
function primaryBtnSt() {
  return {
    background: C.accent, border: "none", borderRadius: 10,
    padding: "12px 20px", color: "#0f1a13", fontWeight: 800,
    fontSize: 14, cursor: "pointer", fontFamily: "inherit"
  }
}
function listItemBtn() {
  return {
    display: "flex", alignItems: "center", gap: 10,
    background: "transparent", border: "none", borderRadius: 10,
    padding: "10px 8px", cursor: "pointer", textAlign: "left",
    color: C.text, fontFamily: "inherit", width: "100%", transition: "background 0.12s"
  }
}
function hoverIn(e) { e.currentTarget.style.background = C.card }
function hoverOut(e) { e.currentTarget.style.background = "transparent" }

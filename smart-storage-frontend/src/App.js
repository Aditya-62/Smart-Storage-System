import React, { useState, useEffect } from "react";
import axios from "axios";
import Upload    from "./components/Upload";
import Dashboard from "./components/Dashboard";
import Login     from "./components/Login";
import AiChat    from "./components/AiChat";
import Profile   from "./components/Profile";

export default function App() {
  const [token,       setToken]       = useState(localStorage.getItem("token"));
  const [refreshKey,  setRefreshKey]  = useState(0);
  const [tab,         setTab]         = useState("files"); // files | upload
  const [chatOpen,    setChatOpen]    = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [fileCount,   setFileCount]   = useState(0);
  const [dark,        setDark]        = useState(() => localStorage.getItem("theme") !== "light");
  const [menuOpen,    setMenuOpen]    = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    if (!token) return;
    axios.get("/api/auth/profile",              { headers: { Authorization: token } }).then(r => setUserProfile(r.data)).catch(() => {});
    axios.get("/api/files/list?showHidden=all", { headers: { Authorization: token } }).then(r => setFileCount(r.data.length)).catch(() => {});
  }, [token, refreshKey]);

  const logout     = () => { localStorage.removeItem("token"); setToken(null); };
  const onUploaded = () => { setRefreshKey(k => k + 1); setTab("files"); };

  if (!token) return <Login setToken={setToken} />;

  const name     = userProfile?.name  || userProfile?.email?.split("@")[0] || "User";
  const email    = userProfile?.email || "";
  const initials = name[0]?.toUpperCase() || "U";

  return (
    <div style={{ minHeight: "100vh", background: "var(--c-bg)" }}>

      {/* ── Top Nav ── */}
      <nav className="topnav">
        {/* Brand */}
        <div className="topnav-brand">
          <div className="topnav-brand-icon">🗄️</div>
          <span className="hide-sm">SmartStorage</span>
        </div>

        {/* Tabs — desktop */}
        <div className="topnav-tabs hide-sm">
          {[
            { id: "files",  label: "📁 Files" },
            { id: "upload", label: "⬆️ Upload" },
          ].map(t => (
            <button key={t.id} className={`topnav-tab ${tab === t.id ? "active" : ""}`}
              onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Right */}
        <div className="topnav-right">
          {/* File count chip */}
          <div className="hide-sm" style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 10px", background: "var(--c-elevated)", border: "1px solid var(--c-border2)", borderRadius: 7, fontSize: 12, fontWeight: 600, color: "var(--c-text2)" }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--c-accent)", display: "inline-block" }} />
            {fileCount} files
          </div>

          {/* Theme */}
          <button className="btn btn-ghost btn-icon" onClick={() => setDark(d => !d)} title="Toggle theme">
            {dark ? "☀️" : "🌙"}
          </button>

          {/* Avatar */}
          <div style={{ position: "relative", cursor: "pointer" }} onClick={() => setProfileOpen(true)}>
            <div className="avatar" style={{ width: 32, height: 32 }}>
              {userProfile?.profilePic
                ? <img src={userProfile.profilePic} alt="av" />
                : <span style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>{initials}</span>}
            </div>
            <div className="dot-online" style={{ border: "2px solid var(--c-bg)" }} />
          </div>

          {/* Mobile menu */}
          <button className="btn btn-ghost btn-icon show-sm" onClick={() => setMenuOpen(o => !o)}>☰</button>
        </div>
      </nav>

      {/* Mobile menu dropdown */}
      {menuOpen && (
        <div className="slide-up" style={{ position: "fixed", top: "var(--nav-h)", left: 0, right: 0, background: "var(--c-surface)", borderBottom: "1px solid var(--c-border)", padding: 16, zIndex: 99, display: "flex", flexDirection: "column", gap: 8 }}>
          {[{ id:"files", label:"📁 Files" }, { id:"upload", label:"⬆️ Upload" }].map(t => (
            <button key={t.id} className={`btn ${tab === t.id ? "btn-primary" : "btn-ghost"} btn-full`}
              style={{ justifyContent: "flex-start" }}
              onClick={() => { setTab(t.id); setMenuOpen(false); }}>
              {t.label}
            </button>
          ))}
          <div className="divider" />
          <button className="btn btn-ghost btn-full" style={{ justifyContent: "flex-start" }} onClick={() => { setProfileOpen(true); setMenuOpen(false); }}>👤 Profile</button>
          <button className="btn btn-danger btn-full" style={{ justifyContent: "flex-start" }} onClick={logout}>🚪 Sign Out</button>
        </div>
      )}

      {/* ── Page ── */}
      <div className="page-wrap">
        <div className="page-content fade-in">

          {/* Stats row */}
          <div className="stats-row">
            <div className="stat-card slide-up d1">
              <div className="stat-card-label">Total Files</div>
              <div className="stat-card-value">{fileCount}</div>
              <div className="stat-card-sub">Encrypted & secure</div>
            </div>
            <div className="stat-card slide-up d2">
              <div className="stat-card-label">Account</div>
              <div className="stat-card-value" style={{ fontSize: 16, marginTop: 4 }}>{name}</div>
              <div className="stat-card-sub">{email.length > 24 ? email.slice(0,22)+"…" : email}</div>
            </div>
            <div className="stat-card slide-up d3">
              <div className="stat-card-label">Encryption</div>
              <div className="stat-card-value" style={{ fontSize: 16, marginTop: 4 }}>AES-256</div>
              <div className="stat-card-sub">End-to-end encrypted</div>
            </div>
            <div className="stat-card slide-up d4" style={{ cursor: "pointer" }} onClick={() => setProfileOpen(true)}>
              <div className="stat-card-label">Profile</div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
                <div className="avatar" style={{ width: 36, height: 36 }}>
                  {userProfile?.profilePic
                    ? <img src={userProfile.profilePic} alt="av" />
                    : <span style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>{initials}</span>}
                </div>
                <span style={{ fontSize: 12, color: "var(--c-text2)" }}>Edit profile →</span>
              </div>
            </div>
          </div>

          {/* Tab content */}
          {tab === "upload" ? (
            <div className="slide-up">
              <div className="section-header">
                <div>
                  <div className="section-title">Upload File</div>
                  <div className="section-sub">Files are encrypted before leaving your device</div>
                </div>
              </div>
              <Upload onUploaded={onUploaded} />
            </div>
          ) : (
            <div className="slide-up">
              <div className="section-header">
                <div>
                  <div className="section-title">My Files</div>
                  <div className="section-sub">{fileCount} file{fileCount !== 1 ? "s" : ""} stored securely</div>
                </div>
                <button className="btn btn-primary" onClick={() => setTab("upload")}>
                  + Upload
                </button>
              </div>
              <Dashboard key={refreshKey} />
            </div>
          )}
        </div>
      </div>

      {/* ── Profile Drawer ── */}
      {profileOpen && (
        <div className="drawer-overlay" onClick={() => setProfileOpen(false)}>
          <div className="drawer slide-r" onClick={e => e.stopPropagation()}>
            <div className="drawer-head">
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "var(--c-text)" }}>Profile</div>
                <div style={{ fontSize: 12, color: "var(--c-text2)", marginTop: 2 }}>Manage your account</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button className="btn btn-danger btn-sm" onClick={logout}>Sign Out</button>
                <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setProfileOpen(false)}>✕</button>
              </div>
            </div>
            <div style={{ flex: 1, overflowY: "auto" }}>
              <Profile onUpdate={p => setUserProfile(p)} />
            </div>
          </div>
        </div>
      )}

      {/* ── AI Chat ── */}
      {chatOpen && <AiChat onClose={() => setChatOpen(false)} />}

      {/* ── AI FAB ── */}
      <div style={{ position: "fixed", bottom: 28, right: 28, zIndex: 400, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 10 }}>
        {!chatOpen && (
          <div style={{ background: "var(--c-surface)", border: "1px solid var(--c-border2)", borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 600, color: "var(--c-text2)", whiteSpace: "nowrap", boxShadow: "0 4px 12px rgba(0,0,0,0.2)" }}>
            ✨ Ask AI
          </div>
        )}
        <button
          onClick={() => setChatOpen(o => !o)}
          style={{ width: 50, height: 50, borderRadius: "50%", border: "none", cursor: "pointer", fontSize: chatOpen ? 16 : 20, display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s", fontFamily: "inherit",
            ...(chatOpen
              ? { background: "var(--c-elevated)", border: "1px solid var(--c-border2)", color: "var(--c-text2)", boxShadow: "none" }
              : { background: "var(--c-accent)", color: "#fff", boxShadow: "0 4px 16px rgba(91,106,240,0.5)" }) }}>
          {chatOpen ? "✕" : "✨"}
        </button>
      </div>
    </div>
  );
}

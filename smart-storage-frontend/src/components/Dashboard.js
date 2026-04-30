import React, { useEffect, useState } from "react";
import axios from "axios";
import Download from "./Download";

const CATS = [
  { key:"Images",    icon:"🖼️", color:"#f59e0b", tag:"tag-yellow",  exts:["jpg","jpeg","png","gif","webp","svg","bmp","ico"] },
  { key:"Videos",    icon:"🎬", color:"#ef4444", tag:"tag-red",     exts:["mp4","mov","avi","mkv","webm","flv"] },
  { key:"Audio",     icon:"🎵", color:"#8b5cf6", tag:"tag-violet",  exts:["mp3","wav","ogg","flac","aac","m4a"] },
  { key:"Documents", icon:"📄", color:"#3b82f6", tag:"tag-blue",    exts:["pdf","doc","docx","xls","xlsx","ppt","pptx","txt","csv"] },
  { key:"Code",      icon:"💻", color:"#22c55e", tag:"tag-green",   exts:["js","ts","py","java","cpp","c","html","css","json","xml","sh","php","rb","go","rs"] },
  { key:"Others",    icon:"📦", color:"#6b7280", tag:"tag-neutral", exts:[] },
];

const getCat = name => {
  const ext = name?.split(".").pop()?.toLowerCase() || "";
  return CATS.find(c => c.exts.includes(ext)) || CATS[5];
};

export default function Dashboard() {
  const [files,        setFiles]        = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [activeFolder, setActiveFolder] = useState(null);
  const [search,       setSearch]       = useState("");
  const [showHidden,   setShowHidden]   = useState(false);
  const [pinInput,     setPinInput]     = useState("");
  const [pinPrompt,    setPinPrompt]    = useState(false);
  const [pinError,     setPinError]     = useState("");
  const [pinConfirm,   setPinConfirm]   = useState("");
  const token = localStorage.getItem("token");

  const fetchFiles = (hidden = false) => {
    setLoading(true);
    axios.get(`/api/files/list?showHidden=${hidden}`, { headers: { Authorization: token } })
      .then(r => setFiles(r.data)).finally(() => setLoading(false));
  };
  useEffect(() => { fetchFiles(false); }, []);

  const toggleHidden = async f => {
    await axios.patch("/api/files/toggle-hidden", { fileName: f.fileName, isHidden: !f.isHidden }, { headers: { Authorization: token } });
    setFiles(p => p.filter(x => x.fileName !== f.fileName));
  };

  const openVault = async () => {
    if (showHidden) { setShowHidden(false); setActiveFolder(null); fetchFiles(false); return; }
    try { await axios.post("/api/auth/vault-pin/verify", { pin: "__check__" }, { headers: { Authorization: token } }); }
    catch (err) { setPinPrompt(err.response?.data?.error === "PIN_NOT_SET" ? "set" : "verify"); }
    setPinInput(""); setPinConfirm(""); setPinError("");
  };

  const submitPin = async () => {
    if (!pinInput) return setPinError("Please enter your PIN");
    try {
      if (pinPrompt === "set") {
        if (pinInput.length < 4) return setPinError("Minimum 4 characters");
        if (pinInput !== pinConfirm) return setPinError("PINs do not match");
        await axios.post("/api/auth/vault-pin/set", { pin: pinInput }, { headers: { Authorization: token } });
        setPinPrompt("verify"); setPinInput(""); setPinConfirm(""); setPinError("");
      } else {
        await axios.post("/api/auth/vault-pin/verify", { pin: pinInput }, { headers: { Authorization: token } });
        setShowHidden(true); setPinPrompt(false); fetchFiles(true);
      }
    } catch (err) { setPinError(err.response?.data?.error || "Incorrect PIN"); }
  };

  const grouped = {};
  CATS.forEach(c => { grouped[c.key] = []; });
  files.forEach(f => { grouped[getCat(f.fileName).key].push(f); });

  const folderFiles = activeFolder
    ? (grouped[activeFolder] || []).filter(f => f.fileName?.toLowerCase().includes(search.toLowerCase()))
    : [];

  const activeCat = CATS.find(c => c.key === activeFolder);

  if (loading) return (
    <div style={{ display: "flex", justifyContent: "center", padding: 60 }}>
      <div className="loader"><span/><span/><span/></div>
    </div>
  );

  return (
    <div>
      {/* PIN Modal */}
      {pinPrompt && (
        <div className="modal-overlay">
          <div className="modal pop-in">
            <div style={{ textAlign: "center", marginBottom: 20 }}>
              <div style={{ fontSize: 36, marginBottom: 10 }}>{pinPrompt === "set" ? "🔐" : "🔒"}</div>
              <h3 style={{ fontSize: 17, fontWeight: 700, color: "var(--c-text)", margin: "0 0 6px" }}>
                {pinPrompt === "set" ? "Create Vault PIN" : "Unlock Vault"}
              </h3>
              <p style={{ fontSize: 13, color: "var(--c-text2)", margin: 0 }}>
                {pinPrompt === "set" ? "Set a PIN to protect your hidden files" : "Enter your PIN to view hidden files"}
              </p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <input className="input input-otp" type="password"
                placeholder={pinPrompt === "set" ? "New PIN" : "••••••"}
                value={pinInput} onChange={e => setPinInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && pinPrompt !== "set" && submitPin()} autoFocus />
              {pinPrompt === "set" && (
                <input className="input input-otp" type="password" placeholder="Confirm PIN"
                  value={pinConfirm} onChange={e => setPinConfirm(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && submitPin()} />
              )}
              {pinError && <div className="alert alert-err"><span>⚠️</span><span>{pinError}</span></div>}
              <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                <button className="btn btn-primary flex-1" onClick={submitPin} style={{ flex: 1 }}>
                  {pinPrompt === "set" ? "Save PIN" : "Unlock"}
                </button>
                <button className="btn btn-ghost" onClick={() => setPinPrompt(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
        {activeFolder && (
          <button className="btn btn-ghost btn-sm" onClick={() => { setActiveFolder(null); setSearch(""); }}>
            ← Back
          </button>
        )}
        <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, background: "var(--c-surface)", border: "1px solid var(--c-border2)", borderRadius: 8, padding: "7px 12px" }}>
          <span style={{ color: "var(--c-text3)", fontSize: 14 }}>🔍</span>
          <input style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: "var(--c-text)", fontSize: 13, fontFamily: "inherit" }}
            placeholder={activeFolder ? `Search in ${activeFolder}...` : "Search..."}
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button className={`btn btn-sm ${showHidden ? "btn-primary" : "btn-ghost"}`} onClick={openVault}
          title="Vault" style={{ fontSize: 16, padding: "6px 10px" }}>
          🧮
        </button>
      </div>

      {/* Category view */}
      {!activeFolder ? (
        <>
          <div className="cat-grid">
            {CATS.filter(c => !search || c.key.toLowerCase().includes(search.toLowerCase())).map((cat, i) => {
              const count = grouped[cat.key]?.length || 0;
              return (
                <div key={cat.key} className={`cat-card fade-in d${i + 1}`}
                  onClick={() => { setActiveFolder(cat.key); setSearch(""); }}>
                  <div className="cat-icon-box" style={{ background: cat.color + "15", border: `1px solid ${cat.color}25` }}>
                    {cat.icon}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="cat-name">{cat.key}</div>
                    <div className="cat-count">{count} {count === 1 ? "file" : "files"}</div>
                  </div>
                  <span style={{ marginLeft: "auto", color: "var(--c-text3)", fontSize: 16 }}>›</span>
                </div>
              );
            })}
          </div>

          {/* Recent files table */}
          {files.length > 0 && (
            <div style={{ marginTop: 32 }}>
              <div className="section-header">
                <div className="section-title">Recent Files</div>
              </div>
              <div style={{ background: "var(--c-surface)", border: "1px solid var(--c-border)", borderRadius: 12, overflow: "hidden" }}>
                <table className="file-table">
                  <thead>
                    <tr className="file-table-head">
                      <th>Name</th>
                      <th className="hide-sm">Type</th>
                      <th className="hide-sm">Date</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {files.slice(0, 8).map((f, i) => {
                      const cat = getCat(f.fileName);
                      return (
                        <tr key={i} className="file-row fade-in" style={{ animationDelay: `${i * 0.04}s` }}>
                          <td>
                            <div className="file-name-cell">
                              <div className="file-icon-sm" style={{ background: cat.color + "15" }}>{cat.icon}</div>
                              <div>
                                <div className="file-name" style={{ maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.fileName}</div>
                              </div>
                            </div>
                          </td>
                          <td className="hide-sm">
                            <span className={`tag ${cat.tag}`}>{f.fileName?.split(".").pop()?.toUpperCase()}</span>
                          </td>
                          <td className="hide-sm">
                            <span style={{ fontSize: 12, color: "var(--c-text2)" }}>
                              {f.createdAt ? new Date(f.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—"}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => toggleHidden(f)} title={f.isHidden ? "Unhide" : "Hide"}>
                                {f.isHidden ? "👁️" : "🙈"}
                              </button>
                              <Download file={f} />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {files.length === 0 && (
            <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--c-text2)" }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>📭</div>
              <p style={{ fontSize: 15, fontWeight: 600, color: "var(--c-text)", margin: "0 0 6px" }}>No files yet</p>
              <p style={{ fontSize: 13, margin: 0 }}>Upload your first file to get started</p>
            </div>
          )}
        </>
      ) : (
        /* Folder view — table */
        <div className="fade-in">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20, padding: "12px 16px", background: "var(--c-surface)", border: "1px solid var(--c-border)", borderRadius: 10 }}>
            <div className="cat-icon-box" style={{ background: activeCat?.color + "15", border: `1px solid ${activeCat?.color}25`, width: 36, height: 36, borderRadius: 8, fontSize: 18 }}>
              {activeCat?.icon}
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "var(--c-text)" }}>{activeFolder}</div>
              <div style={{ fontSize: 12, color: "var(--c-text2)" }}>{folderFiles.length} {folderFiles.length === 1 ? "file" : "files"}</div>
            </div>
          </div>

          {!folderFiles.length ? (
            <div style={{ textAlign: "center", padding: "60px 20px" }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>{search ? "🔍" : "📂"}</div>
              <p style={{ fontSize: 15, fontWeight: 600, color: "var(--c-text)", margin: "0 0 6px" }}>{search ? "No results" : "Empty folder"}</p>
              <p style={{ fontSize: 13, color: "var(--c-text2)", margin: 0 }}>{search ? "Try a different search" : "No files in this category yet"}</p>
            </div>
          ) : (
            <div style={{ background: "var(--c-surface)", border: "1px solid var(--c-border)", borderRadius: 12, overflow: "hidden" }}>
              <table className="file-table">
                <thead>
                  <tr className="file-table-head">
                    <th>Name</th>
                    <th className="hide-sm">Type</th>
                    <th className="hide-sm">Date</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {folderFiles.map((f, i) => {
                    const cat = getCat(f.fileName);
                    return (
                      <tr key={i} className="file-row fade-in" style={{ animationDelay: `${i * 0.04}s` }}>
                        <td>
                          <div className="file-name-cell">
                            <div className="file-icon-sm" style={{ background: cat.color + "15" }}>{cat.icon}</div>
                            <div>
                              <div className="file-name" style={{ maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.fileName}</div>
                            </div>
                          </div>
                        </td>
                        <td className="hide-sm">
                          <span className={`tag ${cat.tag}`}>{f.fileName?.split(".").pop()?.toUpperCase()}</span>
                        </td>
                        <td className="hide-sm">
                          <span style={{ fontSize: 12, color: "var(--c-text2)" }}>
                            {f.createdAt ? new Date(f.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—"}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                            <button className="btn btn-ghost btn-icon btn-sm" onClick={() => toggleHidden(f)} title={f.isHidden ? "Unhide" : "Hide"}>
                              {f.isHidden ? "👁️" : "🙈"}
                            </button>
                            <Download file={f} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

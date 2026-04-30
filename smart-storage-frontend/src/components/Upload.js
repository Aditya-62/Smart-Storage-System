import React, { useState, useRef } from "react";
import axios from "axios";
import { encryptFile } from "../utils/crypto";

const getFileInfo = name => {
  const ext = name?.split(".").pop()?.toLowerCase();
  if (["jpg","jpeg","png","gif","webp","svg"].includes(ext)) return { icon:"🖼️", color:"#f59e0b", tag:"tag-yellow" };
  if (["mp4","mov","avi","mkv"].includes(ext))               return { icon:"🎬", color:"#ef4444", tag:"tag-red" };
  if (["mp3","wav","ogg","flac"].includes(ext))              return { icon:"🎵", color:"#8b5cf6", tag:"tag-violet" };
  if (["pdf","doc","docx","xls","xlsx"].includes(ext))       return { icon:"📄", color:"#3b82f6", tag:"tag-blue" };
  if (["js","ts","py","html","css","json"].includes(ext))    return { icon:"💻", color:"#22c55e", tag:"tag-green" };
  return { icon:"📦", color:"#6b7280", tag:"tag-neutral" };
};

const fmtSize = b => b < 1024 ? b+" B" : b < 1048576 ? (b/1024).toFixed(1)+" KB" : (b/1048576).toFixed(1)+" MB";

export default function Upload({ onUploaded }) {
  const [file,     setFile]     = useState(null);
  const [dragging, setDragging] = useState(false);
  const [status,   setStatus]   = useState(null);
  const [error,    setError]    = useState("");
  const [progress, setProgress] = useState(0);
  const inputRef = useRef();
  const token = localStorage.getItem("token");

  const handleFile = f => { setFile(f); setStatus(null); setError(""); setProgress(0); };
  const onDrop = e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); };

  const upload = async () => {
    if (!file) return;
    const blocked = [".zip",".rar",".7z",".tar",".gz",".exe",".bat",".sh",".msi"];
    const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (blocked.includes(ext)) { setStatus("error"); setError(`${ext} files are not allowed`); return; }

    setStatus("uploading"); setProgress(5);
    try {
      const { encrypted, key, iv } = await encryptFile(file);
      const exportedKey = await crypto.subtle.exportKey("raw", key);
      localStorage.setItem(file.name, JSON.stringify({ key: Array.from(new Uint8Array(exportedKey)), iv: Array.from(iv) }));
      setProgress(15);

      const chunkSize = 2 * 1024 * 1024;
      const fileId = `${Date.now()}`;
      const totalChunks = Math.ceil(encrypted.byteLength / chunkSize);

      for (let i = 0; i < encrypted.byteLength; i += chunkSize) {
        const idx = Math.floor(i / chunkSize);
        const fd = new FormData();
        fd.append("chunk", new Blob([encrypted.slice(i, i + chunkSize)]));
        fd.append("fileId", fileId); fd.append("chunkIndex", idx);
        fd.append("totalChunks", totalChunks); fd.append("fileName", file.name);
        await axios.post("/api/files/upload-chunk", fd, { headers: { Authorization: `Bearer ${token}` } });
        setProgress(15 + Math.round(((idx + 1) / totalChunks) * 75));
      }
      await axios.post("/api/files/finalize", { fileId, fileName: file.name, totalChunks }, { headers: { Authorization: `Bearer ${token}` } });
      setProgress(100); setStatus("success"); setFile(null); onUploaded?.();
    } catch (err) { setStatus("error"); setError(err.response?.data?.error || err.message || "Upload failed"); }
  };

  const fi = file ? getFileInfo(file.name) : null;

  return (
    <div>
      {/* Drop zone */}
      <div className={`upload-zone ${dragging ? "drag" : ""}`}
        onClick={() => inputRef.current.click()}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}>
        <input ref={inputRef} type="file" style={{ display: "none" }} onChange={e => handleFile(e.target.files[0])} />

        {file ? (
          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "20px 24px", width: "100%" }}>
            <div style={{ width: 48, height: 48, borderRadius: 12, background: fi.color + "15", border: `1px solid ${fi.color}25`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, flexShrink: 0 }}>
              {fi.icon}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: "var(--c-text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginBottom: 4 }}>{file.name}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span className={`tag ${fi.tag}`}>{file.name.split(".").pop()?.toUpperCase()}</span>
                <span style={{ fontSize: 12, color: "var(--c-text2)" }}>{fmtSize(file.size)}</span>
              </div>
            </div>
            <button onClick={e => { e.stopPropagation(); setFile(null); setStatus(null); }}
              className="btn btn-ghost btn-icon btn-sm">✕</button>
          </div>
        ) : (
          <div className="upload-zone-inner">
            <div className="upload-icon-wrap">☁️</div>
            <div className="upload-title">Drop file here or click to browse</div>
            <div className="upload-sub">Supports all file types up to 100MB</div>
            <div className="upload-badge">🔐 Encrypted before upload</div>
          </div>
        )}
      </div>

      {/* Progress */}
      {status === "uploading" && (
        <div style={{ marginTop: 12, background: "var(--c-surface)", border: "1px solid var(--c-border)", borderRadius: 10, padding: "14px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--c-text)" }}>Encrypting & uploading...</span>
            <span style={{ fontSize: 13, fontWeight: 700, color: "var(--c-accent)" }}>{progress}%</span>
          </div>
          <div className="progress">
            <div className="progress-bar" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {/* Upload button */}
      {file && status !== "uploading" && (
        <button className="btn btn-primary btn-lg btn-full" style={{ marginTop: 10 }} onClick={upload}>
          Upload File
        </button>
      )}

      {/* Alerts */}
      {status === "success" && (
        <div className="alert alert-ok pop-in" style={{ marginTop: 10 }}>
          <span>✅</span>
          <div>
            <div style={{ fontWeight: 600, marginBottom: 2 }}>Upload complete</div>
            <div style={{ fontSize: 12, opacity: 0.8 }}>File encrypted and stored securely.</div>
          </div>
        </div>
      )}
      {status === "error" && (
        <div className="alert alert-err" style={{ marginTop: 10 }}>
          <span>❌</span>
          <div>
            <div style={{ fontWeight: 600, marginBottom: 2 }}>Upload failed</div>
            <div style={{ fontSize: 12, opacity: 0.8 }}>{error}</div>
          </div>
        </div>
      )}
    </div>
  );
}

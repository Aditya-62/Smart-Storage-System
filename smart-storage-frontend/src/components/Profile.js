import React, { useState, useEffect, useRef } from "react";
import axios from "axios";

export default function Profile({ onUpdate }) {
  const [profile,    setProfile]    = useState(null);
  const [form,       setForm]       = useState({ name:"", phone:"", bio:"", location:"" });
  const [picFile,    setPicFile]    = useState(null);
  const [picPreview, setPicPreview] = useState(null);
  const [status,     setStatus]     = useState(null);
  const [error,      setError]      = useState("");
  const [loading,    setLoading]    = useState(true);
  const picRef = useRef();
  const token = localStorage.getItem("token");

  useEffect(() => {
    axios.get("/api/auth/profile", { headers: { Authorization: token } })
      .then(r => { setProfile(r.data); setForm({ name:r.data.name||"", phone:r.data.phone||"", bio:r.data.bio||"", location:r.data.location||"" }); })
      .catch(() => setError("Failed to load profile"))
      .finally(() => setLoading(false));
  }, [token]);

  const handlePic = e => {
    const f = e.target.files[0];
    if (!f) return;
    setPicFile(f); setPicPreview(URL.createObjectURL(f));
  };

  const handleSave = async () => {
    setStatus("saving"); setError("");
    try {
      const fd = new FormData();
      fd.append("name", form.name||" "); fd.append("phone", form.phone||" ");
      fd.append("bio", form.bio||" ");   fd.append("location", form.location||" ");
      if (picFile) fd.append("profilePic", picFile);
      await axios.put("/api/auth/profile", fd, { headers: { Authorization: token, "Content-Type": "multipart/form-data" } });
      const fresh = await axios.get("/api/auth/profile", { headers: { Authorization: token } });
      setProfile(fresh.data); onUpdate?.(fresh.data);
      setStatus("success"); setPicFile(null);
    } catch (err) { setError(err.response?.data?.error || "Update failed"); setStatus("error"); }
  };

  if (loading) return (
    <div style={{ display: "flex", justifyContent: "center", padding: 48 }}>
      <div className="loader"><span/><span/><span/></div>
    </div>
  );

  const displayPic = picPreview || profile?.profilePic;
  const initials   = profile?.name?.[0]?.toUpperCase() || profile?.email?.[0]?.toUpperCase() || "U";

  return (
    <div style={{ padding: "24px 22px" }}>
      {/* Avatar section */}
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 28, padding: "16px", background: "var(--c-elevated)", border: "1px solid var(--c-border)", borderRadius: 12 }}>
        <div style={{ position: "relative" }}>
          <div className="avatar" style={{ width: 56, height: 56 }}>
            {displayPic
              ? <img src={displayPic} alt="profile" />
              : <span style={{ fontSize: 22, fontWeight: 700, color: "#fff" }}>{initials}</span>}
          </div>
          <button onClick={() => picRef.current.click()}
            style={{ position: "absolute", bottom: -2, right: -2, width: 22, height: 22, borderRadius: "50%", background: "var(--c-accent)", border: "2px solid var(--c-surface)", cursor: "pointer", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
            ✏️
          </button>
          <input ref={picRef} type="file" accept="image/*" style={{ display:"none" }} onChange={handlePic} />
        </div>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: "var(--c-text)" }}>{profile?.name || "Your Name"}</div>
          <div style={{ fontSize: 12, color: "var(--c-text2)", marginTop: 2 }}>{profile?.email}</div>
          {profile?.createdAt && (
            <div style={{ fontSize: 11, color: "var(--c-text3)", marginTop: 4 }}>
              Joined {new Date(profile.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
            </div>
          )}
        </div>
      </div>

      {/* Form */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: "var(--c-text2)", display: "block", marginBottom: 6 }}>Full Name</label>
            <input className="input" placeholder="Your name" value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: "var(--c-text2)", display: "block", marginBottom: 6 }}>Phone</label>
            <input className="input" placeholder="10 digits" type="tel" inputMode="numeric" maxLength={10}
              value={form.phone} onChange={e => setForm(f => ({...f, phone: e.target.value.replace(/[^0-9]/g,"").slice(0,10)}))} />
          </div>
        </div>
        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: "var(--c-text2)", display: "block", marginBottom: 6 }}>Location</label>
          <input className="input" placeholder="City, Country" value={form.location} onChange={e => setForm(f => ({...f, location: e.target.value}))} />
        </div>
        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: "var(--c-text2)", display: "block", marginBottom: 6 }}>Bio</label>
          <textarea className="input" placeholder="Tell us about yourself..." value={form.bio}
            onChange={e => setForm(f => ({...f, bio: e.target.value}))} rows={3} style={{ resize: "vertical" }} />
        </div>

        {error  && <div className="alert alert-err"><span>⚠️</span><span>{error}</span></div>}
        {status === "success" && <div className="alert alert-ok pop-in"><span>✅</span><span>Profile updated successfully</span></div>}

        <button className="btn btn-primary btn-lg btn-full" onClick={handleSave} disabled={status === "saving"}>
          {status === "saving" ? <span className="loader"><span/><span/><span/></span> : "Save Changes"}
        </button>
      </div>
    </div>
  );
}

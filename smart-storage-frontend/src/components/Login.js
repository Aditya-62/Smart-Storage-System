import React, { useState, useEffect, useRef } from "react";
import axios from "axios";

export default function Login({ setToken }) {
  const [mode,      setMode]      = useState("login");
  const [step,      setStep]      = useState(1);
  const [email,     setEmail]     = useState("");
  const [password,  setPassword]  = useState("");
  const [otp,       setOtp]       = useState("");
  const [showPass,  setShowPass]  = useState(false);
  const [error,     setError]     = useState("");
  const [info,      setInfo]      = useState("");
  const [loading,   setLoading]   = useState(false);
  const [countdown, setCountdown] = useState(0);
  const timerRef = useRef(null);

  const startCountdown = () => {
    setCountdown(120);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCountdown(c => { if (c <= 1) { clearInterval(timerRef.current); return 0; } return c - 1; });
    }, 1000);
  };
  useEffect(() => () => clearInterval(timerRef.current), []);

  const reset = () => { setStep(1); setOtp(""); setError(""); setInfo(""); };

  const handleSubmit = async () => {
    if (!email || !password) return setError("Please fill in all fields");
    setError(""); setInfo(""); setLoading(true);
    try {
      await axios.post(mode === "signup" ? "/api/auth/signup-otp" : "/api/auth/login", { email, password });
      setInfo("Verification code sent to your email");
      setStep(2); startCountdown();
    } catch (err) { setError(err.response?.data?.error || "Something went wrong"); }
    setLoading(false);
  };

  const handleOTP = async () => {
    if (!otp) return setError("Please enter the code");
    setError(""); setLoading(true);
    try {
      if (mode === "signup") {
        await axios.post("/api/auth/signup", { email, password, otp });
        setInfo("Account created! You can now sign in.");
        setMode("login"); reset();
      } else {
        const res = await axios.post("/api/auth/verify-otp", { email, otp });
        localStorage.setItem("token", res.data.token);
        setToken(res.data.token);
      }
    } catch (err) { setError(err.response?.data?.error || "Invalid code"); }
    setLoading(false);
  };

  const mm = String(Math.floor(countdown / 60)).padStart(2, "0");
  const ss = String(countdown % 60).padStart(2, "0");

  // Handle Google OAuth token from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    const error = params.get("error");
    if (token) {
      localStorage.setItem("token", token);
      window.history.replaceState({}, "", "/");
      setToken(token);
    }
    if (error) setError("Google login failed. Please try again.");
  }, [setToken]);

  return (
    <div style={{ minHeight: "100vh", display: "flex", background: "var(--c-bg)" }}>

      {/* Left panel — branding */}
      <div className="hide-sm" style={{ width: "45%", background: "var(--c-surface)", borderRight: "1px solid var(--c-border)", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "48px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 9, background: "linear-gradient(135deg,#5b6af0,#818cf8)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17 }}>🗄️</div>
          <span style={{ fontSize: 15, fontWeight: 700, color: "var(--c-text)" }}>SmartStorage</span>
        </div>

        <div>
          <h1 style={{ fontSize: 36, fontWeight: 800, color: "var(--c-text)", lineHeight: 1.2, marginBottom: 16, letterSpacing: "-1px" }}>
            Your files,<br />
            <span style={{ color: "var(--c-accent)" }}>always secure.</span>
          </h1>
          <p style={{ fontSize: 15, color: "var(--c-text2)", lineHeight: 1.7, marginBottom: 32 }}>
            End-to-end encrypted cloud storage. Your files are encrypted on your device before upload — we never see your data.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              { icon: "🔐", title: "AES-256 Encryption", desc: "Military-grade encryption on every file" },
              { icon: "🔑", title: "Zero Knowledge", desc: "Only you can decrypt your files" },
              { icon: "⚡", title: "Fast & Reliable", desc: "Chunked uploads for large files" },
            ].map((f, i) => (
              <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                <div style={{ width: 36, height: 36, borderRadius: 9, background: "var(--c-elevated)", border: "1px solid var(--c-border2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17, flexShrink: 0 }}>{f.icon}</div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "var(--c-text)", marginBottom: 2 }}>{f.title}</div>
                  <div style={{ fontSize: 12, color: "var(--c-text2)" }}>{f.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p style={{ fontSize: 12, color: "var(--c-text3)" }}>© 2025 SmartStorage. All rights reserved.</p>
      </div>

      {/* Right panel — form */}
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 24px" }}>
        <div className="slide-up" style={{ width: "100%", maxWidth: 380 }}>

          {/* Mobile brand */}
          <div className="show-sm" style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 32, justifyContent: "center" }}>
            <div style={{ width: 30, height: 30, borderRadius: 8, background: "linear-gradient(135deg,#5b6af0,#818cf8)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>🗄️</div>
            <span style={{ fontSize: 16, fontWeight: 700, color: "var(--c-text)" }}>SmartStorage</span>
          </div>

          <h2 style={{ fontSize: 24, fontWeight: 800, color: "var(--c-text)", marginBottom: 6, letterSpacing: "-0.5px" }}>
            {step === 2 ? "Check your email" : mode === "login" ? "Welcome back" : "Create account"}
          </h2>
          <p style={{ fontSize: 14, color: "var(--c-text2)", marginBottom: 28 }}>
            {step === 2 ? `We sent a code to ${email}` : mode === "login" ? "Sign in to your account" : "Get started for free"}
          </p>

          {/* Mode toggle */}
          {step === 1 && (
            <div style={{ display: "flex", background: "var(--c-elevated)", borderRadius: 9, padding: 3, gap: 3, marginBottom: 24 }}>
              {[["login","Sign In"],["signup","Sign Up"]].map(([m, label]) => (
                <button key={m} onClick={() => { setMode(m); reset(); }}
                  style={{ flex: 1, padding: "8px", borderRadius: 7, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600, transition: "all 0.15s", fontFamily: "inherit",
                    ...(mode === m ? { background: "var(--c-surface)", color: "var(--c-text)", boxShadow: "0 1px 4px rgba(0,0,0,0.15)" } : { background: "transparent", color: "var(--c-text2)" }) }}>
                  {label}
                </button>
              ))}
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {step === 1 ? (
              <>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "var(--c-text2)", display: "block", marginBottom: 6 }}>Email</label>
                  <input className="input input-lg" type="email" placeholder="you@example.com"
                    value={email} onChange={e => setEmail(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "var(--c-text2)", display: "block", marginBottom: 6 }}>Password</label>
                  <div style={{ position: "relative" }}>
                    <input className="input input-lg" type={showPass ? "text" : "password"} placeholder="••••••••"
                      style={{ paddingRight: 44 }} value={password} onChange={e => setPassword(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && handleSubmit()} />
                    <button onClick={() => setShowPass(p => !p)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", fontSize: 15, color: "var(--c-text2)", padding: 4 }}>
                      {showPass ? "🙈" : "👁️"}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "var(--c-text2)", display: "block", marginBottom: 6 }}>Verification Code</label>
                  <input className="input input-otp" type="text" placeholder="——————" maxLength={6}
                    value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ""))}
                    onKeyDown={e => e.key === "Enter" && handleOTP()} autoFocus />
                </div>
                <div style={{ textAlign: "center" }}>
                  {countdown > 0 ? (
                    <span className={`tag ${countdown <= 30 ? "tag-red" : "tag-blue"}`}>
                      ⏱ Expires in {mm}:{ss}
                    </span>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
                      <span style={{ fontSize: 13, color: "var(--c-text2)" }}>Code expired</span>
                      <button className="btn btn-ghost btn-sm" onClick={() => { reset(); handleSubmit(); }}>Resend</button>
                    </div>
                  )}
                </div>
              </>
            )}

            {error && <div className="alert alert-err"><span>⚠️</span><span>{error}</span></div>}
            {info  && <div className="alert alert-ok"><span>✅</span><span>{info}</span></div>}

            <button className="btn btn-primary btn-lg btn-full" style={{ marginTop: 4 }}
              onClick={step === 1 ? handleSubmit : handleOTP} disabled={loading}>
              {loading ? <span className="loader"><span/><span/><span/></span>
                : step === 1 ? (mode === "login" ? "Sign In →" : "Continue →") : "Verify →"}
            </button>

            {step === 2 && (
              <button className="btn btn-ghost btn-full" onClick={reset}>← Back</button>
            )}

            {step === 1 && (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "4px 0" }}>
                  <div style={{ flex: 1, height: 1, background: "var(--c-border)" }} />
                  <span style={{ fontSize: 12, color: "var(--c-text3)", whiteSpace: "nowrap" }}>or continue with</span>
                  <div style={{ flex: 1, height: 1, background: "var(--c-border)" }} />
                </div>
                <a href="http://localhost:5000/api/auth/google" style={{ textDecoration: "none" }}>
                  <button className="btn btn-ghost btn-full" type="button" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, fontWeight: 600 }}>
                    <svg width="18" height="18" viewBox="0 0 48 48">
                      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                    </svg>
                    Continue with Google
                  </button>
                </a>
              </>
            )}
          </div>

          <p style={{ fontSize: 12, color: "var(--c-text3)", textAlign: "center", marginTop: 24 }}>
            🔐 Secured with AES-256 end-to-end encryption
          </p>
        </div>
      </div>
    </div>
  );
}

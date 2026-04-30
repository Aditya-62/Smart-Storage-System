import React, { useState, useRef, useEffect } from "react";
import axios from "axios";

export default function AiChat({ onClose }) {
  const [messages, setMessages] = useState([
    { role: "model", text: "Hi! I'm your AI assistant. Ask me anything about your files or storage." }
  ]);
  const [input,   setInput]   = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef();
  const token = localStorage.getItem("token");

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setMessages(p => [...p, { role: "user", text }]); setInput(""); setLoading(true);
    try {
      const res = await axios.post("/api/ai/ask", { message: text, history: messages.slice(1) }, { headers: { Authorization: token } });
      setMessages(p => [...p, { role: "model", text: res.data.reply }]);
    } catch (err) {
      setMessages(p => [...p, { role: "model", text: "Something went wrong. Please try again." }]);
    }
    setLoading(false);
  };

  return (
    <div className="pop-in" style={{ position: "fixed", bottom: 80, right: 24, width: 360, height: 500, display: "flex", flexDirection: "column", background: "var(--c-surface)", border: "1px solid var(--c-border2)", borderRadius: 16, boxShadow: "0 16px 48px rgba(0,0,0,0.4)", zIndex: 500, overflow: "hidden" }}>

      {/* Header */}
      <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--c-border)", display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--c-elevated)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 9, background: "linear-gradient(135deg,#5b6af0,#818cf8)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>✨</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--c-text)" }}>AI Assistant</div>
            <div style={{ fontSize: 11, color: "var(--c-text2)" }}>Powered by Gemini</div>
          </div>
        </div>
        <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>✕</button>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "14px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ display: "flex", gap: 8, justifyContent: m.role === "user" ? "flex-end" : "flex-start", alignItems: "flex-end" }}>
            {m.role === "model" && (
              <div style={{ width: 26, height: 26, borderRadius: "50%", background: "linear-gradient(135deg,#5b6af0,#818cf8)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, flexShrink: 0 }}>✨</div>
            )}
            <div style={{ maxWidth: "78%", padding: "9px 13px", borderRadius: m.role === "user" ? "14px 14px 3px 14px" : "14px 14px 14px 3px", fontSize: 13, lineHeight: 1.55,
              ...(m.role === "user"
                ? { background: "var(--c-accent)", color: "#fff" }
                : { background: "var(--c-elevated)", color: "var(--c-text)", border: "1px solid var(--c-border)" }) }}>
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
            <div style={{ width: 26, height: 26, borderRadius: "50%", background: "linear-gradient(135deg,#5b6af0,#818cf8)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12 }}>✨</div>
            <div style={{ padding: "10px 14px", borderRadius: "14px 14px 14px 3px", background: "var(--c-elevated)", border: "1px solid var(--c-border)" }}>
              <div className="loader"><span/><span/><span/></div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{ padding: "10px 12px", borderTop: "1px solid var(--c-border)", display: "flex", gap: 8 }}>
        <input style={{ flex: 1, padding: "9px 12px", borderRadius: 9, border: "1px solid var(--c-border2)", background: "var(--c-elevated)", color: "var(--c-text)", fontSize: 13, outline: "none", fontFamily: "inherit", transition: "border-color 0.15s" }}
          placeholder="Ask anything..."
          value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && send()}
          onFocus={e => e.target.style.borderColor = "var(--c-accent)"}
          onBlur={e => e.target.style.borderColor = "var(--c-border2)"} />
        <button className="btn btn-primary btn-icon" onClick={send} disabled={loading} style={{ fontSize: 15 }}>➤</button>
      </div>
    </div>
  );
}

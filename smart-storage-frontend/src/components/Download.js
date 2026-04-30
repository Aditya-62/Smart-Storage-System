import React, { useState } from "react";
import axios from "axios";

export default function Download({ file }) {
  const [loading, setLoading] = useState(false);

  const download = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const saved = JSON.parse(localStorage.getItem(file.fileName));
      const key = await crypto.subtle.importKey("raw", new Uint8Array(saved.key), { name: "AES-GCM" }, true, ["decrypt"]);
      const iv  = new Uint8Array(saved.iv);
      const res = await axios.get(`/api/files/download?key=${file.key}`, { responseType: "arraybuffer", headers: { Authorization: token } });
      const dec = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, res.data);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([dec]));
      a.download = file.fileName; a.click();
    } catch { alert("Download failed"); }
    setLoading(false);
  };

  return (
    <button className="btn btn-secondary btn-sm" onClick={download} disabled={loading}
      style={{ minWidth: 80 }}>
      {loading ? "..." : "↓ Download"}
    </button>
  );
}

"use client";
import { useEffect, useState } from "react";

// Reset links made from the Supabase dashboard carry their tokens after a "#". They are read here, in the browser, sent once to the
// server to start a short session, and removed from the address bar. Then the person chooses a new password.
export default function RecoveryHash() {
  const [msg, setMsg] = useState("Checking your link…");
  useEffect(() => {
    const p = new URLSearchParams(window.location.hash.slice(1));
    const access_token = p.get("access_token"), refresh_token = p.get("refresh_token");
    history.replaceState(null, "", window.location.pathname);
    if (p.get("type") !== "recovery" || !access_token || !refresh_token) { window.location.replace("/admin/login?e=link"); return; }
    fetch("/admin/auth/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ access_token, refresh_token }) })
      .then((r) => { if (r.ok) window.location.replace("/admin/reset"); else window.location.replace("/admin/login?e=link"); })
      .catch(() => setMsg("Something went wrong. Please request a new link."));
  }, []);
  return <div className="adm-login"><p className="adm-muted" style={{ textAlign: "center" }} role="status">{msg}</p></div>;
}

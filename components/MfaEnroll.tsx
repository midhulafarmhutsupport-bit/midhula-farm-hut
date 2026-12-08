"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";

export default function MfaEnroll() {
  const [qr, setQr] = useState(""), [secret, setSecret] = useState(""), [fid, setFid] = useState(""), [code, setCode] = useState(""), [msg, setMsg] = useState("");
  const sb = browserClient();
  async function start() {
    const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp" });
    if (error) return setMsg(error.message);
    setQr(data.totp.qr_code); setSecret(data.totp.secret); setFid(data.id);
  }
  async function verify() {
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: fid, code: code.replace(/\s/g, "") });
    if (error) return setMsg("That code is not right."); 
    window.location.href = "/admin";
  }
  return (
    <div className="adm-card">
      {!fid ? <button type="button" onClick={start}>Set up authenticator app</button> : (
        <>
          <p>Scan this with Google Authenticator, Microsoft Authenticator or Authy, then type the 6-digit code.</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="QR code" width={200} height={200} />
          <p>Cannot scan? Type this key: <code>{secret}</code></p>
          <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={8} aria-label="6-digit code" />{" "}
          <button type="button" onClick={verify}>Verify</button>
        </>
      )}
      {msg && <p className="adm-msg err" role="alert">{msg}</p>}
    </div>
  );
}

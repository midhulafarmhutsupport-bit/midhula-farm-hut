"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { reviewDeleteFast, reviewStatusFast } from "@/app/admin/actions";

/** One review in the admin list. Approve / Hide / Delete work instantly: the card reacts at once, the server saves in the background. */
export default function ReviewCard({ id, status, children }: { id: string; status: string; children: React.ReactNode }) {
  const [gone, setGone] = useState(false), [msg, setMsg] = useState(""), [pending, start] = useTransition(), router = useRouter();
  if (gone) return null;
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, doneMsg: string) => {
    if (pending) return;
    setGone(true);
    start(async () => {
      try { const r = await fn(); if (!r.ok) { setGone(false); setMsg(r.error ?? "Could not save"); return; } router.refresh(); }
      catch { setGone(false); setMsg("Could not save. Please reload and sign in again."); }
    });
    void doneMsg;
  };
  return (
    <div className="adm-card">
      {children}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        {status !== "approved" && <button type="button" onClick={() => run(() => reviewStatusFast(id, "approved"), "Approved")}>Approve and show</button>}
        {status !== "hidden" && <button type="button" className="sec" onClick={() => run(() => reviewStatusFast(id, "hidden"), "Hidden")}>Hide</button>}
        <button type="button" className="danger" onClick={() => { if (confirm("Delete this review for ever? Its photos and video are deleted too.")) run(() => reviewDeleteFast(id), "Deleted"); }}>Delete for ever</button>
        {msg && <small role="alert" style={{ color: "var(--err-tx)" }}>{msg}</small>}
      </div>
    </div>
  );
}

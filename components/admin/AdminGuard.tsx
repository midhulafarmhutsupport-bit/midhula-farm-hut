"use client";
import { useEffect, useState } from "react";

/** Stops accidental double submits and asks before anything destructive. Works for every admin form. */
export default function AdminGuard() {
  const [ask, setAsk] = useState<{ form: HTMLFormElement; by: HTMLElement | null; what: string } | null>(null);
  useEffect(() => {
    let bypass = false;
    const sub = (e: Event) => {
      const ev = e as SubmitEvent, form = ev.target as HTMLFormElement, by = (ev.submitter as HTMLElement | null) ?? null;
      if (!form.closest(".adm")) return;
      const label = (by?.textContent ?? "").trim(), data = by?.getAttribute("data-confirm");
      const risky = data || /^(delete|remove|unpublish|delete all|reset)\b/i.test(label) || by?.classList.contains("danger");
      if (risky && !bypass) { e.preventDefault(); e.stopImmediatePropagation(); setAsk({ form, by, what: data || label || "Continue" }); return; }
      bypass = false;
      setTimeout(() => {
        const btns = Array.from(form.querySelectorAll<HTMLButtonElement>("button[type=submit],button:not([type])"));
        btns.forEach((b) => { b.disabled = true; b.dataset.busy = "1"; });
        setTimeout(() => btns.forEach((b) => { if (b.dataset.busy) { b.disabled = false; delete b.dataset.busy; } }), 9000);
      }, 0);
    };
    document.addEventListener("submit", sub, true);
    (window as unknown as { __admBypass: () => void }).__admBypass = () => { bypass = true; };
    return () => document.removeEventListener("submit", sub, true);
  }, []);
  useEffect(() => { if (!ask) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") setAsk(null); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [ask]);
  if (!ask) return null;
  const go = () => { const a = ask; setAsk(null); (window as unknown as { __admBypass: () => void }).__admBypass(); a.form.requestSubmit(a.by as HTMLButtonElement | undefined); };
  return (
    <div className="adm-dlg-back" onClick={() => setAsk(null)}>
      <div className="adm-dlg" role="alertdialog" aria-modal="true" aria-labelledby="adm-dlg-h" onClick={(e) => e.stopPropagation()}>
        <h2 id="adm-dlg-h">Are you sure?</h2>
        <p>{ask.what}. This changes what visitors see{/^delete|remove/i.test(ask.what) ? " and cannot be undone" : ""}.</p>
        <div className="adm-dlg-act"><button type="button" className="sec" onClick={() => setAsk(null)} autoFocus>Cancel</button><button type="button" className="danger" onClick={go}>Yes, continue</button></div>
      </div>
    </div>
  );
}

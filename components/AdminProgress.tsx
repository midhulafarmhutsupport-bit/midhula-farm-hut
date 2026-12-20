"use client";
import { useEffect, useState } from "react";

/** Thin bar at the top while an admin form is being saved, so every tap feels answered at once. It stops when the new page arrives (the stamp changes). */
export default function AdminProgress({ stamp }: { stamp: number }) {
  const [busy, setBusy] = useState(false);
  useEffect(() => { setBusy(false); }, [stamp]);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const on = (e: Event) => { if ((e.target as HTMLElement)?.tagName === "FORM") { setBusy(true); clearTimeout(t); t = setTimeout(() => setBusy(false), 12000); } };
    document.addEventListener("submit", on, true);
    return () => { document.removeEventListener("submit", on, true); clearTimeout(t); };
  }, []);
  return busy ? <div className="adm-prog" role="progressbar" aria-label="Saving" /> : null;
}

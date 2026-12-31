"use client";
import { useEffect, useRef, useState } from "react";

/** Save button of one product card. It tells the owner when something was changed and not saved yet. */
export default function ProductSaveBar({ form }: { form: string }) {
  const ref = useRef<HTMLDivElement>(null), [dirty, setDirty] = useState(false);
  useEffect(() => {
    const card = ref.current?.closest<HTMLElement>(".pc"); if (!card) return;
    const on = (e: Event) => { const t = e.target as HTMLElement; if (t.closest("[data-nosave]")) return; if (t.getAttribute("form") === form || t.closest("form") === document.getElementById(form)) { setDirty(true); card.dataset.dirty = "1"; } };
    card.addEventListener("input", on); card.addEventListener("change", on);
    return () => { card.removeEventListener("input", on); card.removeEventListener("change", on); };
  }, [form]);
  return (
    <div ref={ref} className="pc-save">
      <span role="status" className={dirty ? "pc-dirty" : "adm-muted"}>{dirty ? "Not saved yet" : "No changes"}</span>
      <button type="submit" form={form} disabled={!dirty}>Save changes</button>
    </div>
  );
}

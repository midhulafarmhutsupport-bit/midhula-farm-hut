"use client";
import { useEffect, useState } from "react";

const boxes = () => Array.from(document.querySelectorAll<HTMLInputElement>('input[name="slug"][form="bulk"]'));

/** Tick products in the list, then delete, hide or show them all at once. "Select all" ticks every product the list is showing now. */
export default function BulkBar({ action, ret, total }: { action: (f: FormData) => void | Promise<void>; ret: string; total: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const upd = () => setN(boxes().filter((b) => b.checked).length);
    document.addEventListener("change", upd); return () => document.removeEventListener("change", upd);
  }, []);
  const all = (on: boolean) => { boxes().forEach((b) => { b.checked = on; }); setN(on ? boxes().length : 0); };
  return (
    <form id="bulk" action={action} className="adm-card bulk-bar" style={{ position: "sticky", top: 0, zIndex: 5, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", marginBottom: 10 }}>
      <input type="hidden" name="ret" value={ret} />
      <label className="inl"><input type="checkbox" checked={n > 0 && n === total} ref={(el) => { if (el) el.indeterminate = n > 0 && n < total; }} onChange={(e) => all(e.target.checked)} />Select all ({total})</label>
      <b>{n} selected</b>
      <button type="submit" name="op" value="show" disabled={!n}>Show on website</button>
      <button type="submit" name="op" value="hide" disabled={!n}>Hide from website</button>
      <button type="submit" name="op" value="delete" className="danger" disabled={!n}
        onClick={(e) => { if (!confirm(`Delete ${n} product${n === 1 ? "" : "s"}?\n\nThey disappear from the website and from this list. Products you added are erased for good. Built-in ones can be brought back from Deleted products at the bottom. To only hide a product for now, press Hide instead.`)) e.preventDefault(); }}>Delete selected</button>
    </form>
  );
}

"use client";
import { useMemo, useState, useTransition } from "react";
import { deleteOffers, reorderOffers, setOffersActive } from "@/app/admin/actions";
import { offerImageUrl, type OfferRow } from "@/lib/offerTypes";
import OfferForm from "./OfferForm";
import type { FishOpt } from "./FishPicker";

const today = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
type St = "LIVE" | "OFF" | "ENDED" | "SOON" | "DRAFT";
const stateOf = (o: OfferRow, d: string): St => (o.draft ? "DRAFT" : !o.active ? "OFF" : o.starts_on && o.starts_on > d ? "SOON" : o.ends_on && o.ends_on < d ? "ENDED" : "LIVE");

/** The offers list: tick several and delete / switch them in one tap. Changes show instantly; the server saves in the background. */
export default function OfferManager({ initial, fish }: { initial: OfferRow[]; fish: FishOpt[] }) {
  const [rows, setRows] = useState(initial), [sel, setSel] = useState<Set<string>>(new Set()), [filter, setFilter] = useState<"ALL" | St>("ALL");
  const [msg, setMsg] = useState(""), [, start] = useTransition();
  const d = today();
  const shown = useMemo(() => rows.filter((o) => filter === "ALL" || stateOf(o, d) === filter), [rows, filter, d]);
  const count = (s: St) => rows.filter((o) => stateOf(o, d) === s).length;
  const toggle = (id: string) => setSel((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allOn = shown.length > 0 && shown.every((o) => sel.has(o.id));

  function remove(ids: string[]) {
    if (!ids.length) return;
    if (!confirm(ids.length === 1 ? "Delete this offer for good?" : `Delete ${ids.length} offers for good?`)) return;
    const keep = rows, gone = new Set(ids);
    setRows(rows.filter((o) => !gone.has(o.id))); setSel(new Set()); setMsg(`${ids.length} deleted.`);
    start(async () => { try { const r = await deleteOffers(ids); if (!r.ok) { setRows(keep); setMsg(r.error ?? "Could not delete. Nothing changed."); } } catch { setRows(keep); setMsg("Could not delete. Please reload and sign in again."); } });
  }
  function turn(ids: string[], on: boolean) {
    if (!ids.length) return;
    const keep = rows, s = new Set(ids);
    setRows(rows.map((o) => (s.has(o.id) ? { ...o, active: on } : o))); setMsg(on ? "Switched ON." : "Switched OFF.");
    start(async () => { try { const r = await setOffersActive(ids, on); if (!r.ok) { setRows(keep); setMsg(r.error ?? "Could not save. Nothing changed."); } } catch { setRows(keep); setMsg("Could not save. Please reload and sign in again."); } });
  }
  function move(id: string, dir: -1 | 1) {
    const i = rows.findIndex((o) => o.id === id), j = i + dir;
    if (i < 0 || j < 0 || j >= rows.length) return;
    const keep = rows, next = [...rows], moved = { ...next[i], pinned: next[j].pinned };
    next[i] = next[j]; next[j] = moved;
    const out = next.map((o, k) => ({ ...o, sort_order: k }));
    setRows(out); setMsg("Order saved.");
    start(async () => { try { const r = await reorderOffers(out.map((o) => ({ id: o.id, pinned: !!o.pinned }))); if (!r.ok) { setRows(keep); setMsg(r.error ?? "Could not save the order."); } } catch { setRows(keep); setMsg("Could not save. Please reload and sign in again."); } });
  }
  const ids = [...sel];
  return (
    <div>
      <div className="adm-bar">
        <div className="adm-chips" role="tablist" aria-label="Filter offers">
          {([["ALL", `All ${rows.length}`], ["LIVE", `Live ${count("LIVE")}`], ["SOON", `Scheduled ${count("SOON")}`], ["DRAFT", `Draft ${count("DRAFT")}`], ["OFF", `Paused ${count("OFF")}`], ["ENDED", `Expired ${count("ENDED")}`]] as const).map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={filter === k} className={filter === k ? "" : "sec"} onClick={() => { setFilter(k as "ALL" | St); setSel(new Set()); }}>{l}</button>
          ))}
        </div>
        <label className="inl"><input type="checkbox" checked={allOn} onChange={() => setSel(allOn ? new Set() : new Set(shown.map((o) => o.id)))} /> Select all{filter === "ALL" ? "" : " shown"}</label>
        {ids.length > 0 && (
          <div className="adm-chips" role="group" aria-label="Actions for selected offers">
            <b>{ids.length} selected</b>
            <button type="button" className="sec" onClick={() => turn(ids, true)}>Turn ON</button>
            <button type="button" className="sec" onClick={() => turn(ids, false)}>Turn OFF</button>
            <button type="button" className="danger" onClick={() => remove(ids)}>Delete selected</button>
          </div>
        )}
        {ids.length === 0 && count("ENDED") > 0 && <button type="button" className="sec" onClick={() => remove(rows.filter((o) => stateOf(o, d) === "ENDED").map((o) => o.id))}>Delete all expired</button>}
      </div>
      <p className="adm-muted" role="status" style={{ minHeight: 20 }}>{msg}</p>
      {!shown.length && <p className="adm-muted">No offers here.</p>}
      {shown.map((o) => {
        const st = stateOf(o, d), img = offerImageUrl(o.image_path);
        return (
          <details key={o.id} className="adm-card adm-row">
            <summary>
              <input type="checkbox" checked={sel.has(o.id)} onClick={(e) => e.stopPropagation()} onChange={() => toggle(o.id)} aria-label={`Select ${o.title}`} />
              {img ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={img} alt="" width={44} height={44} style={{ objectFit: "cover", borderRadius: 8 }} /> : <span className="adm-ph" aria-hidden="true" />}
              {filter === "ALL" && <span className="adm-ord" onClick={(e) => e.stopPropagation()}>
                <b title="Place on the website (live offers only)">{st === "LIVE" ? "#" + (rows.filter((x) => stateOf(x, d) === "LIVE").indexOf(o) + 1) : "–"}</b>
                <button type="button" className="sec sm" disabled={rows.indexOf(o) === 0} onClick={(e) => { e.preventDefault(); move(o.id, -1); }} aria-label={`Move ${o.title} up`}>&uarr;</button>
                <button type="button" className="sec sm" disabled={rows.indexOf(o) === rows.length - 1} onClick={(e) => { e.preventDefault(); move(o.id, 1); }} aria-label={`Move ${o.title} down`}>&darr;</button>
              </span>}
              <b className="adm-t">{o.title}</b>
              <span className={"adm-pill" + (st === "LIVE" ? "" : " adm-off")}>{st === "SOON" ? "Scheduled · starts " + o.starts_on : st === "OFF" ? "Paused" : st === "ENDED" ? "Expired" : st === "DRAFT" ? "Draft" : "Live"}</span>
              {o.price_label && <small>{o.price_label}</small>}
              <span className="adm-sp" />
              <button type="button" className="sec sm" onClick={(e) => { e.preventDefault(); turn([o.id], !o.active); }}>{o.active ? "Pause" : "Resume"}</button>
              <button type="button" className="danger sm" onClick={(e) => { e.preventDefault(); remove([o.id]); }}>Delete</button>
            </summary>
            <div style={{ marginTop: 12 }}><OfferForm o={o} fish={fish} /></div>
          </details>
        );
      })}
    </div>
  );
}

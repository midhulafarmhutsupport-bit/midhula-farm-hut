"use client";
import { useState } from "react";
import { WaGlyph } from "./SocialIcon";
import { SOCIAL } from "@/lib/social";

/** Enquire on WhatsApp (a lead is recorded first, we cannot tell if the message is sent), copy the link, share on WhatsApp. */
export default function UpdateActions({ title, slug, whatsapp, product, label, kind, url, path = "updates", offerId = null, message }: { path?: "updates" | "offers"; offerId?: string | null; message?: string; title: string; slug: string; whatsapp: string; product: string | null; label: string; kind: "none" | "whatsapp" | "url"; url: string | null }) {
  const [copied, setCopied] = useState(false);
  const link = () => `${window.location.origin}/${path}/${slug}`;
  const track = () => { try { navigator.sendBeacon("/api/lead", new Blob([JSON.stringify({ slug: product, offer: offerId, source: offerId ? "offer" : "update", page: `/${path}/` + slug.slice(0, 40) })], { type: "application/json" })); } catch {} };
  const wa = `https://wa.me/${whatsapp}?text=${encodeURIComponent(message ?? `Hello Midhula Farm Hut, I saw your update "${title}". Please share the details and availability.`)}`;
  return (
    <div className="upd-actions">
      {kind === "whatsapp" && <a className="btn btn-wa" href={wa} target="_blank" rel="noreferrer" onClick={track}><WaGlyph size={16} />{label || "Ask on WhatsApp"}</a>}
      {kind === "url" && url && <a className="btn" href={url} target="_blank" rel="noreferrer noopener">{label || "Learn more"}</a>}
      <button type="button" className="btn sec" onClick={async () => { try { await navigator.clipboard.writeText(link()); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { window.prompt?.("Copy this link", link()); } }}>{copied ? "Link copied" : "Copy link"}</button>
      <a className="btn sec" target="_blank" rel="noreferrer" href="#" onClick={(e) => { e.currentTarget.href = `https://wa.me/?text=${encodeURIComponent(title + " " + link())}`; }}>Share on WhatsApp</a>
      <span className="upd-soc"><a href={SOCIAL.instagram} target="_blank" rel="noreferrer">Instagram</a> · <a href={SOCIAL.youtube} target="_blank" rel="noreferrer">YouTube</a></span>
    </div>
  );
}

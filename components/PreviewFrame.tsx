"use client";
import { useEffect, useState } from "react";
import SiteTheme from "./SiteTheme";
import Ticker from "./Ticker";
import HeroSlider from "./HeroSlider";
import Sections from "./Sections";
import type { Theme } from "@/lib/theme";
import type { Category, Product } from "@/lib/data";
import type { Offer } from "@/lib/offers";
import type { Section } from "@/lib/sections";
import type { Hero } from "@/lib/hero";
import type { TickerStyle } from "@/lib/tickerStyle";

export type Draft = { ticker: TickerStyle; hero: Hero; sections: Section[] };
/** The page inside the editor's middle panel. It runs in an iframe so phone and tablet widths behave like a real phone; the editor sends every change through postMessage. */
export default function PreviewFrame({ theme, announcement, products, categories, offers, first }: { theme: Theme; announcement: string; products: Product[]; categories: Category[]; offers: Offer[]; first: Draft }) {
  const [d, setD] = useState<Draft>(first), [sel, setSel] = useState("");
  useEffect(() => {
    const on = (e: MessageEvent) => { if (e.origin !== location.origin) return; if (e.data?.type === "draft") setD(e.data.draft); if (e.data?.type === "select") setSel(String(e.data.id)); };
    window.addEventListener("message", on); parent.postMessage({ type: "ready" }, location.origin);
    const click = (e: MouseEvent) => {
      const t = e.target as Element; const a = t.closest("a"); if (a) e.preventDefault();
      const id = t.closest("[data-sx]")?.getAttribute("data-sx") ?? (t.closest(".hs") ? "hero" : t.closest(".ticker") ? "ticker" : "");
      if (id) parent.postMessage({ type: "pick", id }, location.origin);
    };
    document.addEventListener("click", click, true);
    return () => { window.removeEventListener("message", on); document.removeEventListener("click", click, true); };
  }, []);
  useEffect(() => { document.querySelectorAll(".pv-sel").forEach((n) => n.classList.remove("pv-sel")); const el = sel === "hero" ? document.querySelector(".hs") : sel === "ticker" ? document.querySelector(".ticker") : document.querySelector(`[data-sx="${sel}"]`); el?.classList.add("pv-sel"); }, [sel, d]);
  const items = [...(announcement ? [{ text: announcement, href: "#" }] : []), ...d.ticker.msgs.map((m) => ({ text: m.text, href: m.href || "#" }))];
  return (
    <>
      <SiteTheme theme={theme} />
      <style>{`.pv-sel{outline:3px solid #22d3ee!important;outline-offset:-3px}.pv-more{padding:28px 16px;text-align:center;color:var(--muted);border-top:1px dashed var(--line)}`}</style>
      {d.ticker.onDesktop || d.ticker.onMobile ? <Ticker items={items.length ? items : [{ text: "Your announcement appears here", href: "#" }]} look={d.ticker} preview /> : null}
      <HeroSlider hero={d.hero} wa={() => "#"} onWa={() => {}} />
      <Sections sections={d.sections} wa={() => "#"} products={products} categories={categories} offers={offers} preview />
      <p className="pv-more">The rest of the website (aquarium, catalogue, reels, reviews…) continues here.</p>
    </>
  );
}

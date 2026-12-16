import type { Reel } from "@/lib/editorial";
export default function ReelGallery({ reels }: { reels: Reel[] }) {
 if (!reels.length) return null;
 return <section className="editorial wrap" aria-labelledby="reels-title">
  <div className="sec-head"><div><h2 id="reels-title">Latest from Instagram</h2><p>Watch our fish, farm updates and new arrivals.</p></div><a className="btn btn-ghost" href="https://www.instagram.com/midhula_farm_hut/" target="_blank" rel="noreferrer">Follow on Instagram ↗</a></div>
  <div className="reel-grid">{reels.map(r => {
   const code = r.reel_url.match(/instagram\.com\/(?:reel|p)\/([A-Za-z0-9_-]+)/i)?.[1];
   if (!code) return null;
   return <article className="reel-card" key={r.id}><iframe src={`https://www.instagram.com/reel/${code}/embed`} title={r.title} loading="lazy" allow="encrypted-media; picture-in-picture" /><div className="reel-caption"><b>{r.title}</b>{r.product_slug && <a className="btn btn-wa sm" href={`https://wa.me/918129120437?text=${encodeURIComponent("Hi Midhula Farm Hut, I saw your Instagram video and would like to order: "+r.product_slug)}`} target="_blank" rel="noreferrer">Enquire on WhatsApp</a>}<a href={r.reel_url} target="_blank" rel="noreferrer">Watch on Instagram ↗</a></div></article>;
  })}</div>
 </section>;
}

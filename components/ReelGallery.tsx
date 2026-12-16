import type { Reel } from "@/lib/editorial";
import type { Settings } from "@/lib/settings";
export default function ReelGallery({reels,settings}:{reels:Reel[];settings:Settings}){
 if(!reels.length)return null;
 const wa=(product:string)=>{const message=settings.message_template.replaceAll("{product}",product).replaceAll("{price}","");return `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(message)}`;};
 return <section className="editorial wrap" aria-labelledby="reels-title"><div className="sec-head"><div><h2 id="reels-title">Latest from Instagram</h2><p>Watch new arrivals, fish videos and farm updates.</p></div><a className="btn btn-ghost" href="https://www.instagram.com/midhula_farm_hut/" target="_blank" rel="noreferrer">Follow on Instagram ↗</a></div>
 <div className="reel-grid">{reels.map(r=>{const code=r.reel_url.match(/instagram\.com\/reel\/([A-Za-z0-9_-]+)/i)?.[1];if(!code)return null;return <article className="reel-card" key={r.id}><iframe src={`https://www.instagram.com/reel/${code}/embed`} title={r.caption||"Midhula Farm Hut Instagram Reel"} loading="lazy" allow="encrypted-media; picture-in-picture"/><div className="reel-caption"><b>{r.caption||"Midhula Farm Hut"}</b>{r.product_slug&&<a className="btn btn-wa sm" href={wa(r.product_slug)} target="_blank" rel="noreferrer">Order / Enquire</a>}<a href={r.reel_url} target="_blank" rel="noreferrer">Watch on Instagram ↗</a></div></article>})}</div></section>;
}

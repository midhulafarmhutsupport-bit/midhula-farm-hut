import { SocialTile, WaTile } from "./SocialIcon";
import { SOCIAL } from "@/lib/social";
import { SOCIAL_KEYS, SOCIAL_LABEL, type SocialCfg } from "@/lib/socialCfg";

type Link = { href: string; label: string };
/** Site footer. Social icons appear only for links that are filled in. */
export default function Footer({ logo, explore, policies, phoneTxt, waHref, onWa, social: soc }: { logo: string; explore: Link[]; policies: Link[]; phoneTxt: string; waHref: string; onWa: () => void; social: SocialCfg }) {
  const year = new Date().getFullYear(); // follows the calendar by itself: 2026, 2027, 2028 …
  const social = SOCIAL_KEYS.filter((k) => soc[k].url).map((k) => [k, SOCIAL_LABEL[k], soc[k].url] as const);
  return (
    <footer className="ft" id="contact">
      <div className="ft-glow" aria-hidden="true" />
      <div className="wrap ft-grid">
        <div className="ft-brand">
          <div className="ft-logo">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={logo} alt="" width={52} height={52} loading="lazy" /><span><b>Midhula Farm Hut</b><small>Nooluvally, Chembuchira post, Thrissur</small></span></div>
          <p>Healthy ornamental fish, aquatic plants and aquarium essentials, raised with care on our own farm in Kerala.</p>
          {(social.length > 0 || (soc.group.on && soc.group.url)) && <ul className="ft-social" aria-label="Follow us">{social.map(([k, label, href]) => <li key={k}><a href={href} target="_blank" rel="noreferrer" aria-label={label} title={label}><SocialTile name={k} size={42} /></a></li>)}{soc.group.on && soc.group.url && <li><a href={soc.group.url} target="_blank" rel="noreferrer" aria-label="WhatsApp group" title="Join our WhatsApp group"><WaTile size={42} /></a></li>}</ul>}
        </div>
        <nav className="ft-col" aria-label="Explore"><h4>Explore</h4><ul>{explore.map((l) => <li key={l.href}><a href={l.href}>{l.label}</a></li>)}</ul></nav>
        {policies.length > 0 && <nav className="ft-col" aria-label="Policies"><h4>Policies</h4><ul>{policies.map((l) => <li key={l.href}><a href={l.href}>{l.label}</a></li>)}</ul></nav>}
        <div className="ft-col"><h4>Contact</h4>
          <ul>
            <li><a href={waHref} target="_blank" rel="noreferrer" onClick={onWa}>WhatsApp {phoneTxt}</a></li>
            <li><a href="mailto:midhulafarmhut@gmail.com">midhulafarmhut@gmail.com</a></li>
            <li className="ft-addr">Nooluvally, Chembuchira post, Thrissur, Kerala</li>
            <li><a className="ft-map" href={SOCIAL.map} target="_blank" rel="noreferrer">View on Google Maps &rarr;</a></li>
            {soc.group.on && soc.group.url && <li><a className="ft-map" href={soc.group.url} target="_blank" rel="noreferrer">Join our WhatsApp group &rarr;</a></li>}
          </ul>
        </div>
      </div>
      <div className="wrap ft-bottom">
        <p>&copy; <span suppressHydrationWarning>{year}</span> Midhula Farm Hut. All rights reserved.</p>
        {soc.credit.on && soc.credit.name && <p className="ft-credit">{soc.credit.lead} {soc.credit.url ? <a href={soc.credit.url} target="_blank" rel="noreferrer">{soc.credit.name}</a> : <b>{soc.credit.name}</b>}</p>}
        <p className="ft-ai"><span aria-hidden="true">✦</span> All pictures on this website are AI-generated illustrations.</p>
      </div>
    </footer>
  );
}

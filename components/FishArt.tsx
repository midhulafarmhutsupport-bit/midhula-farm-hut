import { useId } from "react";
import type { Art } from "@/lib/data";

// Original illustrations drawn in SVG. Every fish faces right in a 240 x 120 box.
const shade = (hex: string, amt: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  return "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("");
};

const BODY = {
  guppy: "M62 60 C72 38 128 32 176 52 C202 61 202 65 176 72 C128 90 72 84 62 60Z",
  platy: "M64 60 C70 28 148 22 194 50 C214 60 214 62 194 70 C148 98 70 92 64 60Z",
  sword: "M60 60 C70 38 140 34 192 53 C208 59 208 62 192 68 C140 86 70 82 60 60Z",
  cichlid: "M56 60 C60 18 150 12 200 48 C220 59 220 63 200 74 C150 108 60 102 56 60Z",
  danio: "M52 60 C70 44 150 44 196 56 C208 60 208 62 196 66 C150 78 70 78 52 60Z",
  betta: "M70 60 C76 42 130 38 176 54 C196 60 196 62 176 68 C130 82 76 78 70 60Z",
  angel: "M96 60 C100 38 150 36 176 58 C186 63 176 70 160 76 C130 90 100 84 96 60Z",
};

const RAYS: Record<string, number[][]> = {
  guppy: [[8, 18], [2, 34], [0, 50], [0, 70], [2, 86], [8, 102]], platy: [[34, 38], [28, 50], [28, 70], [34, 82]],
  sword: [[30, 42], [28, 56], [30, 68], [10, 90]], cichlid: [[30, 44], [26, 60], [30, 76]], danio: [[18, 34], [16, 60], [18, 86]],
  betta: [[8, 12], [2, 34], [0, 60], [4, 88], [20, 106]], angel: [[78, 44], [78, 60], [78, 76]],
};
function Tail({ t, b, tone }: any) {
  const rays = RAYS[t] || [];
  const R = <g stroke={tone} strokeOpacity=".45" strokeWidth="1" fill="none">{rays.map((r, i) => <line key={i} x1={t === "angel" ? 100 : 66} y1="60" x2={r[0]} y2={r[1]} />)}</g>;
  if (t === "guppy") return <g><path d="M66 60 C22 6 0 24 6 60 C0 96 22 114 66 60Z" fill={b} fillOpacity=".9" stroke={tone} strokeWidth="1.5" />{R}</g>;
  if (t === "platy") return <g><path d="M68 60 L36 34 Q24 60 36 86Z" fill={b} fillOpacity=".9" stroke={tone} strokeWidth="1.5" />{R}</g>;
  if (t === "sword") return <g><path d="M64 60 L30 38 L30 70 L4 94 L36 80 L64 62Z" fill={b} fillOpacity=".9" stroke={tone} strokeWidth="1.5" />{R}</g>;
  if (t === "cichlid") return <g><path d="M58 60 C40 34 30 36 26 60 C30 84 40 86 58 60Z" fill={b} fillOpacity=".9" stroke={tone} strokeWidth="1.5" />{R}</g>;
  if (t === "danio") return <g><path d="M56 60 L16 28 Q28 60 16 92Z" fill={b} fillOpacity=".9" stroke={tone} strokeWidth="1.5" />{R}</g>;
  if (t === "betta") return <g><path d="M74 60 C40 8 6 4 4 40 C-2 70 10 112 40 108 C56 104 66 80 74 60Z" fill={b} stroke={tone} strokeWidth="1.5" opacity=".9" />{R}</g>;
  if (t === "angel") return <path d="M100 60 L76 40 L82 60 L76 80Z" fill={b} stroke={tone} strokeWidth="1.5" />;
  return null;
}

function Fins({ t, b, tone }: any) {
  const s = { fill: b, stroke: tone, strokeWidth: 1.5 };
  if (t === "guppy") return <path d="M104 40 C112 6 160 2 150 44Z" {...s} />;
  if (t === "platy") return <path d="M112 34 C122 12 150 12 156 32Z" {...s} />;
  if (t === "sword") return <path d="M112 42 C120 20 150 18 156 42Z" {...s} />;
  if (t === "cichlid") return <path d="M70 34 L82 12 L96 28 L110 8 L126 26 L142 8 L156 28 L176 24 L184 42Z" {...s} />;
  if (t === "danio") return <path d="M110 48 C118 34 140 34 144 48Z" {...s} />;
  if (t === "betta") return (<g><path d="M96 46 C100 6 160 4 176 48Z" {...s} /><path d="M92 74 C96 114 150 118 172 70Z" {...s} /></g>);
  if (t === "angel") return (<g><path d="M110 44 L132 -4 L160 46Z" {...s} /><path d="M110 76 L132 124 L160 74Z" {...s} /></g>);
  return null;
}

function Pattern({ p, a, b, c, id }: any) {
  const clip = `url(#clip-${id})`;
  if (p === "tux") return <g clipPath={clip}><rect x="40" y="0" width="76" height="120" fill={shade(a, -.18)} opacity=".95" /><rect x="116" y="0" width="120" height="120" fill={a} opacity="0" /></g>;
  if (p === "koi") return <g clipPath={clip}><ellipse cx="96" cy="50" rx="26" ry="16" fill={b} /><ellipse cx="150" cy="66" rx="22" ry="14" fill={c} opacity=".9" /><ellipse cx="124" cy="42" rx="12" ry="8" fill={b} /></g>;
  if (p === "speckle") return <g clipPath={clip} fill={c} opacity=".7">{Array.from({ length: 22 }).map((_, i) => <circle key={i} cx={70 + ((i * 37) % 120)} cy={44 + ((i * 53) % 34)} r={1.6 + (i % 3) * .6} />)}</g>;
  if (p === "stripes") return <g clipPath={clip} stroke={c} strokeWidth="5" opacity=".75">{[84, 102, 120, 138, 156, 174].map((x) => <line key={x} x1={x} y1="20" x2={x - 6} y2="104" />)}</g>;
  return null;
}

function Fish({ art, id }: { art: Art; id: string }) {
  const { t, a, b, c, p } = art;
  const tone = shade(b, -.22);
  const body = BODY[t];
  return (
    <g>
      <defs>
        <linearGradient id={`g-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={shade(a, .16)} /><stop offset=".55" stopColor={a} /><stop offset="1" stopColor={shade(a, -.2)} /></linearGradient>
        <clipPath id={`clip-${id}`}><path d={body} /></clipPath>
        <pattern id={`sc-${id}`} width="9" height="8" patternUnits="userSpaceOnUse"><path d="M0 8 Q4.5 0 9 8" fill="none" stroke="#000" strokeOpacity=".18" strokeWidth=".9" /></pattern>
        <linearGradient id={`bl-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".28" /><stop offset=".35" stopColor="#fff" stopOpacity="0" /><stop offset=".72" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".28" /></linearGradient>
      </defs>
      <Tail t={t} b={b} tone={tone} />
      <Fins t={t} b={b} tone={tone} />
      <path d={body} fill={`url(#g-${id})`} stroke={shade(a, -.3)} strokeWidth="1.5" />
      <Pattern p={p} a={a} b={b} c={c} id={id} />
      <path d={body} fill={`url(#sc-${id})`} />
      <path d={body} fill={`url(#bl-${id})`} />
      {t === "danio" && <g clipPath={`url(#clip-${id})`} stroke={shade(c, -.1)} strokeWidth="3.5" opacity=".8"><line x1="60" y1="54" x2="200" y2="56" /><line x1="60" y1="62" x2="200" y2="62" /></g>}
      <path d={body} fill="none" stroke="#fff" strokeOpacity=".18" strokeWidth="6" strokeDasharray="60 400" strokeLinecap="round" transform="translate(0,-5)" />
      <path d="M150 56 C158 50 170 52 176 58 C170 64 158 64 150 56Z" fill="#fff" opacity=".12" />
      <circle cx={t === "angel" ? 164 : t === "cichlid" ? 184 : 180} cy={t === "angel" ? 56 : 56} r="5.2" fill="#fff" />
      <circle cx={t === "angel" ? 165 : t === "cichlid" ? 185 : 181} cy="56" r="3" fill="#0b0b10" />
    </g>
  );
}

function Shrimp({ a, c }: any) {
  const dark = shade(a, -.2);
  return (
    <g>
      <path d="M200 40 Q232 20 238 6 M196 46 Q226 36 236 30" stroke={c} strokeWidth="2" fill="none" />
      <path d="M60 86 C40 60 70 30 120 34 C160 36 190 40 200 52 C204 60 196 68 186 66 C150 62 120 66 100 86Z" fill={a} />
      {[80, 104, 128, 152].map((x, i) => <path key={x} d={`M${x} ${i % 2 ? 40 : 38} Q${x + 8} 62 ${x - 2} 80`} stroke={c} strokeWidth="5" fill="none" opacity=".85" />)}
      <path d="M62 84 L24 70 L40 100 L66 96Z" fill={dark} />
      <circle cx="192" cy="50" r="4" fill="#111" />
      {[90, 110, 130, 150].map((x) => <line key={x} x1={x} y1="78" x2={x - 8} y2="100" stroke={dark} strokeWidth="3" />)}
    </g>
  );
}

function Cray({ a, c }: any) {
  const dark = shade(a, -.2);
  return (
    <g>
      <path d="M56 60 C40 54 24 62 14 78 C28 76 40 74 56 70Z" fill={dark} />
      <path d="M52 52 C80 38 140 38 170 54 C176 60 176 66 170 72 C140 86 80 86 52 72Z" fill={a} />
      {[84, 104, 124, 144].map((x) => <path key={x} d={`M${x} 42 Q${x + 5} 62 ${x} 82`} stroke={dark} strokeWidth="4" fill="none" />)}
      <path d="M170 50 C190 36 214 30 226 40 C218 50 206 52 196 58 C220 56 232 66 224 74 C208 74 188 64 172 62Z" fill={a} />
      <path d="M170 74 C190 88 214 92 226 84 C218 76 206 74 196 70 C220 70 232 62 224 54Z" fill={a} opacity=".95" />
      {[78, 100, 122, 144].map((x) => <line key={x} x1={x} y1="84" x2={x - 10} y2="104" stroke={dark} strokeWidth="3" />)}
      <path d="M172 52 Q214 24 238 14 M172 66 Q214 100 238 108" stroke={c} strokeWidth="2" fill="none" />
      <circle cx="168" cy="54" r="4" fill="#111" />
    </g>
  );
}

function Plant({ a, c, p }: any) {
  const leaf = (x: number, h: number, w: number, rot: number, k: number) => <path key={k} d={`M${x} 116 C${x - w} ${116 - h * .5} ${x - w / 2} ${116 - h} ${x} ${116 - h} C${x + w / 2} ${116 - h} ${x + w} ${116 - h * .5} ${x} 116Z`} fill={k % 2 ? a : shade(a, .1)} transform={`rotate(${rot} ${x} 116)`} />;
  if (p === "grass") return <g>{Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M${60 + i * 16} 116 C${50 + i * 16} 70 ${80 + i * 14} 40 ${70 + i * 18} 6`} stroke={i % 2 ? a : shade(a, .12)} strokeWidth="5" fill="none" strokeLinecap="round" />)}</g>;
  if (p === "moss") return <g>{Array.from({ length: 26 }).map((_, i) => <circle key={i} cx={70 + (i * 29) % 110} cy={70 + (i * 17) % 40} r={10 + (i % 4) * 3} fill={i % 2 ? a : shade(a, .1)} />)}</g>;
  if (p === "lily") return <g><ellipse cx="120" cy="82" rx="62" ry="22" fill={a} /><ellipse cx="94" cy="72" rx="34" ry="14" fill={shade(a, .12)} /><circle cx="150" cy="62" r="12" fill={c} /><circle cx="150" cy="62" r="5" fill="#fff" opacity=".6" /></g>;
  if (p === "fox") return <g>{Array.from({ length: 7 }).map((_, i) => <g key={i}><line x1={120} y1="116" x2={60 + i * 20} y2={14 + (i % 3) * 10} stroke={a} strokeWidth="3" />{Array.from({ length: 7 }).map((__, j) => <ellipse key={j} cx={120 + (60 + i * 20 - 120) * ((j + 1) / 8)} cy={116 - (102 - (i % 3) * 10) * ((j + 1) / 8)} rx="10" ry="3.5" fill={j % 2 ? c : a} opacity=".85" />)}</g>)}</g>;
  if (p === "sword") return <g>{[-34, -18, 0, 16, 32].map((r, i) => leaf(120, 104 - Math.abs(r) * .8, 18, r, i))}</g>;
  return <g>{[-40, -24, -8, 8, 24, 40].map((r, i) => leaf(120, 96 - Math.abs(r) * .6, 14, r, i))}</g>;
}

function Food({ a }: any) {
  return (
    <g>
      <rect x="82" y="22" width="76" height="86" rx="10" fill={a} />
      <rect x="88" y="10" width="64" height="16" rx="5" fill="#222" />
      <rect x="92" y="44" width="56" height="38" rx="6" fill="#fff" opacity=".92" />
      <circle cx="108" cy="60" r="7" fill={a} /><circle cx="124" cy="68" r="5" fill={shade(a, .2)} /><circle cx="134" cy="56" r="6" fill={shade(a, -.1)} />
      <path d="M96 94 Q120 100 144 94" stroke="#fff" strokeOpacity=".5" strokeWidth="3" fill="none" />
    </g>
  );
}

export default function FishArt({ art, className, style, width, height }: { art: Art; className?: string; style?: React.CSSProperties; width?: number; height?: number }) {
  const id = useId().replace(/:/g, "");
  const { t } = art;
  return (
    <svg viewBox="0 0 240 120" className={className} style={style} width={width} height={height} role="img" aria-hidden="true" overflow="visible">
      {t === "shrimp" ? <Shrimp {...art} /> : t === "cray" ? <Cray {...art} /> : t === "plant" ? <Plant {...art} /> : t === "food" ? <Food {...art} /> : <Fish art={art} id={id} />}
    </svg>
  );
}

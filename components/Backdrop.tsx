// A planted glass aquarium painted with SVG lighting filters: surface ripples, god rays, rising bubbles,
// broad-leaf plants, rock, driftwood and gravel. It is a separate SVG from the fish so it is painted once.
// If public/tank-bg.jpg exists (a real photo of an empty tank) it replaces the painted scene and keeps the
// light rays, bubbles and glass on top.
const W = 1200, H = 520, FLOOR = 428;
const r = (i: number, m = 1) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return (x - Math.floor(x)) * m; };

function Leaf({ x, y, len, w, rot, g, i, blur }: { x: number; y: number; len: number; w: number; rot: number; g: string; i: number; blur?: boolean }) {
  const d = `M0 0 C${-w} ${-len * .22} ${-w * .85} ${-len * .68} 0 ${-len} C${w * .85} ${-len * .68} ${w} ${-len * .22} 0 0Z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} filter={blur ? "url(#f-blur2)" : undefined}>
      <g className="sway" style={{ transformOrigin: "0px 0px", animationDelay: `${-r(i, 6)}s`, animationDuration: `${5 + r(i + 3, 4)}s` }}>
        <path d={d} fill={`url(#${g})`} />
        <path d={`M0 -4 C${w * .06} ${-len * .4} ${-w * .05} ${-len * .7} 0 ${-len * .94}`} stroke="#d5f5a8" strokeOpacity=".4" strokeWidth="1.6" fill="none" />
        <path d={d} fill="none" stroke="#0b2d12" strokeOpacity=".25" strokeWidth="1" />
      </g>
    </g>
  );
}
function Blades({ x, n, hue, spread, hmax }: { x: number; n: number; hue: number; spread: number; hmax: number }) {
  return (
    <g>
      {Array.from({ length: n }).map((_, i) => {
        const bx = x + (r(i + x) - .5) * spread, h = hmax * (.45 + r(i * 3 + x) * .55), lean = (r(i * 7 + x) - .5) * 90, w = 2.5 + r(i * 5) * 3;
        return (
          <path key={i} className="sway" style={{ animationDelay: `${-r(i + x, 6)}s`, animationDuration: `${5 + r(i * 2 + x, 4)}s`, transformOrigin: `${bx}px ${FLOOR + 14}px` }}
            d={`M${bx} ${FLOOR + 14} C${bx + lean * .3} ${FLOOR - h * .4} ${bx + lean} ${FLOOR - h * .75} ${bx + lean * 1.3} ${FLOOR - h}`}
            stroke={`hsl(${hue + r(i, 30)} ${50 + r(i * 2, 25)}% ${26 + r(i * 3, 24)}%)`} strokeWidth={w} strokeLinecap="round" fill="none" opacity=".95" />
        );
      })}
    </g>
  );
}
function Stem({ x, hue, h }: { x: number; hue: number; h: number }) {
  return (
    <g className="sway" style={{ transformOrigin: `${x}px ${FLOOR + 14}px`, animationDuration: "6.5s" }}>
      <path d={`M${x} ${FLOOR + 14} C${x - 10} ${FLOOR - h * .5} ${x + 14} ${FLOOR - h * .8} ${x + 4} ${FLOOR - h}`} stroke={`hsl(${hue} 40% 28%)`} strokeWidth="3" fill="none" />
      {Array.from({ length: 16 }).map((_, i) => {
        const t = (i + 1) / 17, px = x + Math.sin(t * 3) * 10 - 2 + t * 6, py = FLOOR - h * t;
        return <g key={i}><ellipse cx={px - 11} cy={py} rx="11" ry="3.6" transform={`rotate(-18 ${px - 11} ${py})`} fill={`hsl(${hue + r(i, 20)} 60% ${36 + r(i * 2, 14)}%)`} /><ellipse cx={px + 11} cy={py - 3} rx="11" ry="3.6" transform={`rotate(18 ${px + 11} ${py})`} fill={`hsl(${hue + r(i + 9, 20)} 60% ${32 + r(i * 3, 14)}%)`} /></g>;
      })}
    </g>
  );
}


// Crisp vector foreground (lush low plants + gravel) painted over the photo's lower middle, which had to be rebuilt.
function Carpet() {
  const X0 = 180, X1 = 1010, SPAN = X1 - X0, GY = 452;
  const gt = ["#f1e9d6", "#d9ccaa", "#b9a07a", "#8a7455", "#f7f2e6", "#5a4f40", "#cdb98f", "#e6dcc3"];
  const peb = Array.from({ length: 820 }).map((_, i) => {
    const y = GY + r(i + 77, 74), k = (y - GY) / 74;
    return { x: X0 + r(i + 3, SPAN), y, rx: 3.6 + k * 6.4 + r(i + 90, 3), t: Math.floor(r(i + 9, gt.length)) };
  }).sort((a, b) => a.y - b.y);
  const leaves = Array.from({ length: 210 }).map((_, i) => ({ x: X0 + 14 + r(i + 5, SPAN - 28), y: GY + 4 + r(i + 60, 12), len: 20 + r(i + 21, 38), w: 8 + r(i + 33, 8), rot: -75 + r(i + 8, 150), g: ["leaf-a", "leaf-b", "leaf-c"][i % 3] }))
    .sort((a, b) => b.len - a.len);
  return (
    <g mask="url(#m-carp)">
      <rect x={X0} y="360" width={SPAN} height="120" fill="url(#carp-base)" />
      {leaves.map((l, i) => <Leaf key={i} x={l.x} y={l.y} len={l.len} w={l.w} rot={l.rot} g={l.g} i={i + 100} />)}
      <rect x={X0} y={GY + 14} width={SPAN} height="80" fill="#a08c6c" />
      {peb.map((p, i) => <g key={i}><ellipse cx={p.x} cy={p.y + p.rx * .22} rx={p.rx} ry={p.rx * .6} fill="#000" opacity=".28" /><ellipse cx={p.x} cy={p.y} rx={p.rx} ry={p.rx * .62} fill={gt[p.t]} /><ellipse cx={p.x - p.rx * .28} cy={p.y - p.rx * .22} rx={p.rx * .4} ry={p.rx * .18} fill="#fff" opacity=".4" /></g>)}
    </g>
  );
}

export default function Backdrop({ bg, H: HH = 520 }: { bg?: string | null; H?: number }) {
  const H = HH, FLOOR = HH - 92;
  const tones = ["#8c8a80", "#c2b69a", "#6f7167", "#d8cdb4", "#4a4a45", "#9a7f5c", "#efe9d8"];
  const pebbles = Array.from({ length: 190 }).map((_, i) => {
    const y = FLOOR + 6 + r(i + 40, H - FLOOR - 4), k = (y - FLOOR) / (H - FLOOR);
    return { x: 6 + r(i + 1, 1190), y, rx: 3 + k * 9 + r(i + 80, 5), tone: Math.floor(r(i + 5, tones.length)) };
  }).sort((a, b) => a.y - b.y);
  const motes = Array.from({ length: 50 }).map((_, i) => ({ x: r(i + 200, W), y: 40 + r(i + 300, FLOOR - 40), s: .7 + r(i + 400, 1.6), d: 14 + r(i + 500, 16), dl: -r(i + 600, 20) }));
  const cols = [[196, 7], [232, 4], [1004, 7], [962, 4], [596, 3]];
  const bubbles = cols.flatMap(([cx, n], c) => Array.from({ length: n }).map((_, i) => ({ x: cx + (r(i + c * 9) - .5) * 26, y: FLOOR - 4 - r(i + c, 30), s: 2.2 + r(i + c * 4, 4.5), d: 5 + r(i + c * 7, 5), dl: -r(i * 3 + c, 9) })));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="tank-svg tank-back" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="bk-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3aa6b0" /><stop offset=".3" stopColor="#15707a" /><stop offset=".7" stopColor="#0a3a44" /><stop offset="1" stopColor="#031a20" /></linearGradient>
        <linearGradient id="bk-ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f0fffa" stopOpacity=".7" /><stop offset=".7" stopColor="#f0fffa" stopOpacity=".12" /><stop offset="1" stopColor="#f0fffa" stopOpacity="0" /></linearGradient>
        <linearGradient id="bk-sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c9b994" /><stop offset="1" stopColor="#6d6048" /></linearGradient>
        <linearGradient id="leaf-a" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#17531f" /><stop offset=".6" stopColor="#3f9a2c" /><stop offset="1" stopColor="#9be05a" /></linearGradient>
        <linearGradient id="leaf-b" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#1d5a23" /><stop offset=".6" stopColor="#5aa832" /><stop offset="1" stopColor="#c5ec6b" /></linearGradient>
        <linearGradient id="leaf-c" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#0f4a2c" /><stop offset=".7" stopColor="#2f8a4a" /><stop offset="1" stopColor="#7fd08a" /></linearGradient>
        <radialGradient id="bk-vig" cx=".5" cy=".45" r=".78"><stop offset=".6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".55" /></radialGradient>
        <radialGradient id="bk-pool" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff6c8" stopOpacity=".5" /><stop offset="1" stopColor="#fff6c8" stopOpacity="0" /></radialGradient>
        <radialGradient id="bk-bloom" cx=".5" cy="0" r=".6"><stop offset="0" stopColor="#e9fffb" stopOpacity=".55" /><stop offset="1" stopColor="#e9fffb" stopOpacity="0" /></radialGradient>
        <filter id="f-rock" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.018 0.028" numOctaves="5" seed="4" result="n" /><feDiffuseLighting in="n" lightingColor="#b7c4bb" surfaceScale="5" result="l"><feDistantLight azimuth="230" elevation="52" /></feDiffuseLighting><feComposite in="l" in2="SourceGraphic" operator="in" result="c" /><feBlend in="c" in2="SourceGraphic" mode="multiply" /></filter>
        <filter id="f-wood" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.16" numOctaves="4" seed="9" result="n" /><feDiffuseLighting in="n" lightingColor="#d9b98f" surfaceScale="3.5" result="l"><feDistantLight azimuth="235" elevation="50" /></feDiffuseLighting><feComposite in="l" in2="SourceGraphic" operator="in" result="c" /><feBlend in="c" in2="SourceGraphic" mode="multiply" /></filter>
        <filter id="f-sand" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="2" result="n" /><feDiffuseLighting in="n" lightingColor="#fff4d8" surfaceScale="1.8" result="l"><feDistantLight azimuth="225" elevation="60" /></feDiffuseLighting><feComposite in="l" in2="SourceGraphic" operator="in" result="c" /><feBlend in="c" in2="SourceGraphic" mode="multiply" /></filter>
        <filter id="f-caustic" x="0" y="0" width="100%" height="100%"><feTurbulence type="turbulence" baseFrequency="0.012 0.03" numOctaves="3" seed="7" /><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0.9  9 0 0 0 -4.2" /><feGaussianBlur stdDeviation="1.2" /></filter>
        <filter id="f-blur6"><feGaussianBlur stdDeviation="7" /></filter>
        <filter id="f-blur2"><feGaussianBlur stdDeviation="2.4" /></filter>
        <filter id="f-blur4"><feGaussianBlur stdDeviation="4.5" /></filter>
        <clipPath id="c-floor"><rect x="0" y={FLOOR + 6} width={W} height={H - FLOOR - 6} /></clipPath>
        <linearGradient id="carp-base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#16452a" stopOpacity="0" /><stop offset=".35" stopColor="#1b5a30" stopOpacity=".7" /><stop offset=".8" stopColor="#12381f" stopOpacity=".9" /></linearGradient>
        <linearGradient id="g-h" gradientUnits="userSpaceOnUse" x1="180" y1="0" x2="1010" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".07" stopColor="#fff" stopOpacity="1" /><stop offset=".93" stopColor="#fff" stopOpacity="1" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <mask id="m-carp" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}><rect x="180" y="330" width="830" height="200" fill="url(#g-h)" /></mask>
        <clipPath id="c-glass"><rect x="0" y="0" width={W} height={H} rx="22" /></clipPath>
      </defs>

      <g clipPath="url(#c-glass)">
        <rect width={W} height={H} fill="url(#bk-water)" />
        {bg ? (
          <image href={bg} width={W} height={H} preserveAspectRatio="xMidYMid slice" style={{ filter: "contrast(1.03) saturate(1.05)" }} />
        ) : (
          <>
            {/* distant haze, far plants and rock wall (soft, for depth) */}
            <g opacity=".5" filter="url(#f-blur4)"><path d={`M0 ${FLOOR} L0 210 C70 190 140 230 210 250 C280 270 330 300 380 ${FLOOR}Z`} fill="#27403f" filter="url(#f-rock)" /><path d={`M${W} ${FLOOR} L${W} 190 C1130 200 1070 240 1010 270 C960 300 930 340 900 ${FLOOR}Z`} fill="#27403f" filter="url(#f-rock)" /></g>
            <g opacity=".5">{[[300, 0, 150, 18, -14], [350, 0, 190, 22, 6], [880, 0, 160, 20, 12], [930, 0, 200, 22, -8], [640, 0, 110, 16, 4], [700, 0, 130, 16, -10]].map(([x, , len, w, rot], i) => <Leaf key={i} x={x} y={FLOOR + 8} len={len} w={w} rot={rot} g="leaf-c" i={i + 40} blur />)}</g>
          </>
        )}
        {/* surface band and bloom */}
        {!bg && <rect width={W} height="200" fill="url(#bk-bloom)" />}
        {/* light rays */}
        <g filter="url(#f-blur6)">
          {[130, 330, 540, 760, 970].map((x, i) => <polygon key={x} className="ray" style={{ animationDelay: `${-i * 1.6}s` }} points={`${x},0 ${x + 80},0 ${x + 210 - i * 30},${FLOOR} ${x - 90 + i * 10},${FLOOR}`} fill="url(#bk-ray)" opacity={bg ? .2 : .55} />)}
        </g>
        {!bg && (
          <>
            {/* foreground rock formations */}
            <path d={`M0 ${FLOOR + 20} L0 150 C40 120 90 140 130 190 C170 240 190 250 240 290 C290 330 330 360 360 ${FLOOR + 20}Z`} fill="#3d4a45" filter="url(#f-rock)" />
            <path d={`M${W} ${FLOOR + 20} L${W} 130 C1150 120 1100 160 1070 210 C1040 260 1000 290 960 330 C930 360 910 400 900 ${FLOOR + 20}Z`} fill="#3a4742" filter="url(#f-rock)" />
            <path d={`M610 ${FLOOR + 14} C610 372 650 352 700 358 C740 362 770 392 780 ${FLOOR + 14}Z`} fill="#4a554e" filter="url(#f-rock)" />
            <path d={`M300 ${FLOOR + 14} C305 392 330 380 360 384 C392 390 404 410 408 ${FLOOR + 14}Z`} fill="#505a52" filter="url(#f-rock)" />
            <g filter="url(#f-blur2)" opacity=".85">
              {[[80, 168, 40], [150, 220, 34], [226, 280, 30], [1120, 150, 36], [1060, 222, 32], [990, 300, 28], [650, 362, 22], [330, 388, 16]].map(([x, y, s], i) => <ellipse key={i} cx={x} cy={y} rx={s} ry={s * .45} fill={`hsl(${100 + i * 6} 45% ${26 + (i % 3) * 5}%)`} />)}
            </g>
            {/* driftwood */}
            <path d={`M-10 120 C80 110 150 150 230 150 C330 150 420 108 520 120 C590 128 640 150 660 190 C640 168 590 152 520 146 C430 138 340 182 230 182 C150 182 60 150 -10 150Z`} fill="#5a3f2a" filter="url(#f-wood)" />
            <path d={`M${W + 10} 90 C1110 96 1050 130 990 150 C930 172 900 200 880 236 C910 214 950 190 1000 176 C1060 160 1130 132 ${W + 10} 128Z`} fill="#4f3624" filter="url(#f-wood)" />
            <path d={`M240 ${FLOOR + 10} C262 380 300 330 372 300 C420 282 470 270 520 276 C470 288 430 304 392 326 C344 354 316 392 306 ${FLOOR + 10}Z`} fill="#58402c" filter="url(#f-wood)" />
            {/* gravel */}
            <g clipPath="url(#c-floor)">
              <rect x="0" y={FLOOR - 6} width={W} height={H - FLOOR + 6} fill="url(#bk-sand)" filter="url(#f-sand)" />
              <rect x="0" y={FLOOR - 6} width={W} height={H - FLOOR + 6} filter="url(#f-caustic)" opacity=".3" style={{ mixBlendMode: "screen" }} />
              <ellipse cx="560" cy={FLOOR + 38} rx="360" ry="38" fill="url(#bk-pool)" />
              {pebbles.map((p, i) => <g key={i}><ellipse cx={p.x} cy={p.y + p.rx * .25} rx={p.rx} ry={p.rx * .6} fill="#000" opacity=".28" /><ellipse cx={p.x} cy={p.y} rx={p.rx} ry={p.rx * .62} fill={tones[p.tone]} /><ellipse cx={p.x - p.rx * .28} cy={p.y - p.rx * .22} rx={p.rx * .42} ry={p.rx * .2} fill="#fff" opacity=".35" /></g>)}
            </g>
            {/* broad-leaf plants (amazon sword style) */}
            {[[100, 0], [140, 1], [170, 2], [75, 3]].map(([x], i) => <Leaf key={"l" + i} x={x} y={FLOOR + 16} len={170 + r(i + 11, 90)} w={22 + r(i + 5, 12)} rot={-34 + i * 18 + r(i, 12)} g={i % 2 ? "leaf-b" : "leaf-a"} i={i} />)}
            {[[1060, 0], [1100, 1], [1130, 2], [1030, 3]].map(([x], i) => <Leaf key={"r" + i} x={x} y={FLOOR + 16} len={160 + r(i + 21, 100)} w={22 + r(i + 7, 12)} rot={-30 + i * 17 + r(i + 4, 12)} g={i % 2 ? "leaf-a" : "leaf-b"} i={i + 10} />)}
            {[[520, 0], [548, 1], [576, 2]].map(([x], i) => <Leaf key={"m" + i} x={x} y={FLOOR + 12} len={70 + r(i + 31, 40)} w={13} rot={-24 + i * 24} g="leaf-b" i={i + 20} />)}
            <Blades x={60} n={20} hue={95} spread={120} hmax={210} /><Blades x={1140} n={20} hue={110} spread={120} hmax={200} />
            <Stem x={430} hue={98} h={190} /><Stem x={470} hue={112} h={150} /><Stem x={760} hue={90} h={170} /><Stem x={806} hue={104} h={130} />
            <Blades x={660} n={12} hue={120} spread={70} hmax={110} />
          </>
        )}
        {false && bg && <Carpet />}
        {/* rising bubbles */}
        {bubbles.map((b, i) => (
          <g key={i} className="bub" style={{ animationDuration: `${b.d}s`, animationDelay: `${b.dl}s` }}>
            <circle cx={b.x} cy={b.y} r={b.s} fill="#dffcff" fillOpacity=".1" stroke="#eafffd" strokeOpacity=".75" strokeWidth="1" />
            <circle cx={b.x - b.s * .3} cy={b.y - b.s * .35} r={b.s * .3} fill="#fff" fillOpacity=".85" />
          </g>
        ))}
        {/* suspended particles */}
        {motes.map((m, i) => <circle key={i} className="mote" cx={m.x} cy={m.y} r={m.s} fill="#e6fff5" style={{ animationDuration: `${m.d}s`, animationDelay: `${m.dl}s` }} />)}
        {!bg && <rect width={W} height={H} fill="url(#bk-vig)" />}
        {/* water surface seen from below: bright wavy band with ripples */}
        <g className="surf" opacity={bg ? 0 : 1}>
          <path d={`M-40 0 H${W + 40} V30 C1130 40 1070 24 1000 34 S860 28 790 36 S650 26 580 35 S440 28 370 36 S230 27 160 35 S40 29 -40 33Z`} fill="#bff3ec" opacity=".28" />
          <path d={`M-40 33 C40 29 100 35 160 35 S300 27 370 36 S510 28 580 35 S720 26 790 36 S930 28 1000 34 S1130 40 ${W + 40} 30`} stroke="#f4fffd" strokeOpacity=".75" strokeWidth="2" fill="none" />
          <path d={`M-40 42 C60 38 130 46 200 42 S340 36 420 44 S560 38 640 45 S780 38 860 44 S1000 38 ${W + 40} 44`} stroke="#d6fbf5" strokeOpacity=".28" strokeWidth="1.4" fill="none" />
        </g>
        {!bg && <rect x="0" y="0" width={W} height="40" fill="#d8fff4" opacity=".1" />}
      </g>
    </svg>
  );
}

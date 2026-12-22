import type { LiveStyle } from "@/lib/liveStyle";
/** Small status dot + text. Pulse and glow are gentle and switch off for people who prefer reduced motion. */
export default function LiveBadge({ look, className = "" }: { look: LiveStyle; className?: string }) {
  if (!look.on) return null;
  return <span className={`live-badge anim-${look.anim} ${className}`} style={{ "--live": look.color } as React.CSSProperties}><i aria-hidden="true" />{look.text}</span>;
}

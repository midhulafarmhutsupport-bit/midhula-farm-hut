// Text with [label](link) links. Only links on this site (/…) or https:// are made clickable; nothing is ever treated as HTML.
export default function Inline({ text }: { text: string }) {
  const parts: (string | JSX.Element)[] = []; const re = /\[([^\]]{1,80})\]\(((?:\/|https:\/\/)[^\s)]{1,200})\)/g; let i = 0, m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > i) parts.push(text.slice(i, m.index));
    const ext = m[2].startsWith("https://"); parts.push(<a key={m.index} href={m[2]} {...(ext ? { target: "_blank", rel: "noreferrer noopener" } : {})}>{m[1]}</a>);
    i = m.index + m[0].length;
  }
  if (i < text.length) parts.push(text.slice(i));
  return <>{parts}</>;
}

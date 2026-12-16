// Shows page text safely: "## " headings, "- " lists and paragraphs. Nothing in the text is ever treated as HTML.
export default function RichText({ text }: { text: string }) {
  const blocks = text.replace(/\r/g, "").split(/\n{2,}/);
  return (
    <>
      {blocks.map((b, i) => {
        const lines = b.split("\n").filter((l) => l.trim());
        if (!lines.length) return null;
        const out: JSX.Element[] = [];
        let list: string[] = [], para: string[] = [];
        const flush = (k: string) => {
          if (list.length) { out.push(<ul key={k + "u"}>{list.map((l, j) => <li key={j}>{l}</li>)}</ul>); list = []; }
          if (para.length) { out.push(<p key={k + "p"}>{para.map((l, j) => <span key={j}>{j ? <br /> : null}{l}</span>)}</p>); para = []; }
        };
        lines.forEach((l, j) => {
          if (l.startsWith("## ")) { flush(i + "-" + j); out.push(<h2 key={i + "-" + j}>{l.slice(3)}</h2>); }
          else if (l.startsWith("- ")) { if (para.length) flush(i + "-" + j); list.push(l.slice(2)); }
          else { if (list.length) flush(i + "-" + j); para.push(l); }
        });
        flush(i + "-end");
        return <div key={i}>{out}</div>;
      })}
    </>
  );
}

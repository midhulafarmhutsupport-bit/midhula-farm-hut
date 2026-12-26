"use client";
import { useRef, useState } from "react";
import ProductSuggest, { type Suggest } from "./ProductSuggest";

/** The Products page search: type, see pictures, pick one, and the list narrows to it. */
export default function ProductSearchBox({ items, initial }: { items: Suggest[]; initial: string }) {
  const [v, setV] = useState(initial), form = useRef<HTMLSpanElement>(null);
  const go = (q: string) => { setV(q); setTimeout(() => form.current?.closest("form")?.requestSubmit(), 0); };
  return (
    <span ref={form} style={{ flex: "1 1 220px", minWidth: 220 }}>
      <ProductSuggest items={items} value={v} onChange={setV} onPick={(s) => go(s.name)} placeholder="Search" ariaLabel="Search products" name="q" />
    </span>
  );
}

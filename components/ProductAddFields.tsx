"use client";
import { useState } from "react";
import { kindOf } from "@/lib/kind";

/** Type picker for a new product. The fields shown depend on the type: food gets brand and pack size, accessories get specifications. */
export default function ProductAddFields({ cats }: { cats: { key: string; label: string }[] }) {
  const [cat, setCat] = useState(cats[0]?.key ?? "");
  const k = kindOf(cat);
  return (
    <>
      <label>Type</label>
      <select name="cat" required value={cat} onChange={(e) => setCat(e.target.value)}>{cats.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select>
      <p className="adm-muted" style={{ margin: "4px 0 0" }}>{k === "fish" ? "Fish get the See it swim aquarium." : k === "plant" ? "Plants get a View Plant photo preview and never enter the aquarium." : "This type gets a View Product preview and never enters the aquarium."}</p>
      {k === "fish" && <label className="inl"><input type="checkbox" name="new_arrival" /> Show in New Arrivals on the home page</label>}
      {k === "food" && <><label>Brand (optional)</label><input name="brand" maxLength={60} /><label>Pack size (optional, e.g. 100 g)</label><input name="pack_size" maxLength={40} /></>}
      {k === "gear" && <><label>Specifications (optional, one per line)</label><textarea name="specs" maxLength={800} placeholder={"Size: 6 inch\nMaterial: nylon mesh"} /></>}
    </>
  );
}

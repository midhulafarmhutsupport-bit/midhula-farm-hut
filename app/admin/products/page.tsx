import SizeField from "@/components/SizeField";
import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { imageUrl } from "@/lib/supabase/env";
import AdminShell from "@/components/AdminShell";
import PhotoUploader from "@/components/PhotoUploader";
import { offerImageUrl } from "@/lib/offerTypes";
import CutoutMaker from "@/components/CutoutMaker";
import ProductAddFields from "@/components/ProductAddFields";
import { kindOf } from "@/lib/kind";
import { PRODUCTS, slugify } from "@/lib/data";
import { loadGalleryAll, loadPhotos } from "@/lib/photos";
import { allCategories } from "@/lib/admin/categories";
import { cleanHidden } from "@/lib/content";
import ProductSearchBox from "@/components/ProductSearchBox";
import BulkBar from "@/components/BulkBar";
import ProductSaveBar from "@/components/ProductSaveBar";
import MixPicker from "@/components/MixPicker";
import { productHealth } from "@/lib/admin/health";
import { cleanCollections } from "@/lib/homeCollections";
import { toggleBuiltinPhoto, addCategory, addProduct, deleteCategory, bulkProducts, deleteProductPhoto, renameCategory, saveProduct } from "../actions";

type Row = { seo_title?: string | null; seo_description?: string | null; deleted?: boolean; arrival_at?: string | null; mix_slugs?: string[] | null; cutout_path?: string | null; slug: string; is_custom: boolean; name: string | null; cat: string | null; price: number | null; offer_price: number | null; show_price: boolean | null; pricing_mode?: string | null; variants?: { name: string; price?: number | null; avail?: string }[] | null; stock: number | null; availability: string; published: boolean; description?: string | null; brand?: string | null; pack_size?: string | null; card_only?: boolean | null; specs?: string | null; image_path: string | null };
const rupee = (n: number) => "₹" + Number(n).toLocaleString("en-IN");

export default async function Products(props: { searchParams: Promise<{ need?: string; q?: string; cat?: string; ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const sb = userClient();
  const [{ data }, { data: ph }, CATEGORIES, { data: hm }] = await Promise.all([sb.from("products").select("*"), sb.from("product_photos").select("id,slug,path").order("sort_order").order("created_at"), allCategories(), sb.from("settings").select("hidden_media,home_collections").eq("id", 1).maybeSingle()]);
  const favSet = new Set(cleanCollections((hm as { home_collections?: unknown } | null)?.home_collections).favs.slugs);
  const hidden = cleanHidden(hm?.hidden_media);
  const rows = new Map((data as Row[] | null ?? []).map((r) => [r.slug, r]));
  const up = new Map<string, { id: string; url: string }[]>();
  for (const r of (ph ?? []) as { id: string; slug: string; path: string }[]) { const u = imageUrl(r.path); if (u) up.set(r.slug, [...(up.get(r.slug) ?? []), { id: r.id, url: u }]); }
  const cutouts = loadPhotos(), gal = loadGalleryAll();
  const bi = (slug: string, src: string) => (
    <form action={toggleBuiltinPhoto}><input type="hidden" name="slug" value={slug} /><input type="hidden" name="src" value={src} /><input type="hidden" name="ret" value={ret} />
      <button className="danger sm" type="submit" aria-label="Delete this photo">Delete</button></form>
  );
  const q = (searchParams.q ?? "").toLowerCase().slice(0, 60), cat = searchParams.cat ?? "";
  const catLabel = new Map(CATEGORIES.map((c) => [c.key, c.label]));
  const suggest = [
    ...PRODUCTS.map((p) => { const slug = slugify(p.name), r = rows.get(slug); return { slug, name: r?.name?.trim() || p.name, label: catLabel.get(r?.cat ?? p.cat) ?? "", img: offerImageUrl(r?.cutout_path) ?? up.get(slug)?.[0]?.url ?? cutouts[slug]?.src ?? p.img }; }),
    ...[...rows.values()].filter((r) => r.is_custom).map((r) => ({ slug: r.slug, name: r.name ?? r.slug, label: catLabel.get(r.cat ?? "") ?? "", img: offerImageUrl(r.cutout_path) ?? up.get(r.slug)?.[0]?.url })),
  ];
  const hl = productHealth([...rows.values()], new Set(up.keys()));
  const need = ["cutout", "photo", "hidden"].includes(searchParams.need ?? "") ? (searchParams.need as "cutout" | "photo" | "hidden") : "";
  const needSet = need ? new Set(hl[need]) : null;
  const list = [
    ...PRODUCTS.map((p) => ({ slug: slugify(p.name), name: rows.get(slugify(p.name))?.name?.trim() || p.name, cat: p.cat, base: p.price, mix: p.mix, custom: false, built: [...new Set([...(p.imgs ?? []), ...(p.img ? [p.img] : [])])] })),
    ...[...rows.values()].filter((r) => r.is_custom).map((r) => ({ slug: r.slug, name: r.name ?? r.slug, cat: r.cat ?? "", base: undefined as number | undefined, mix: undefined as string[] | undefined, custom: true, built: [] as string[] })),
  ].filter((p) => !rows.get(p.slug)?.deleted && (!needSet || needSet.has(p.slug)) && (!cat || p.cat === cat) && (!q || p.name.toLowerCase().includes(q)));
  const fishOpts = [
    ...PRODUCTS.filter((p) => kindOf(p.cat) === "fish" && !p.mix && !rows.get(slugify(p.name))?.deleted).map((p) => ({ slug: slugify(p.name), name: rows.get(slugify(p.name))?.name?.trim() || p.name })),
    ...[...rows.values()].filter((r) => r.is_custom && !r.deleted && !r.mix_slugs?.length && r.name && kindOf(r.cat ?? "") === "fish").map((r) => ({ slug: r.slug, name: r.name! })),
  ].sort((a, b) => a.name.localeCompare(b.name));
  const gone = PRODUCTS.map((p) => ({ slug: slugify(p.name), name: rows.get(slugify(p.name))?.name?.trim() || p.name })).filter((p) => rows.get(p.slug)?.deleted);
  const ret = new URLSearchParams({ ...(searchParams.q ? { q: searchParams.q } : {}), ...(cat ? { cat } : {}) }).toString();

  // What the public website will show for this product, so a price typed here can be checked at a glance.
  const onSite = (r: Row | undefined, base?: number) => {
    if (r && !r.published) return <span className="adm-pill adm-off">Hidden</span>;
    if (r?.show_price === false) return <span className="adm-muted">Price hidden (ask on WhatsApp)</span>;
    if ((r?.pricing_mode ?? "ask") === "ask") return <span className="adm-muted">Ask price on WhatsApp</span>;
    if (r?.pricing_mode === "variants") return <span><b>{(r.variants ?? []).length} options</b><br /><small className="adm-muted">{(r.variants ?? []).map((v) => v.name + " " + (v.price ? rupee(v.price) : "ask")).join(" · ")}</small></span>;
    const price = r?.price != null ? Number(r.price) : base;
    const offer = r?.offer_price != null ? Number(r.offer_price) : undefined;
    if (!price) return <span className="adm-muted">Ask price on WhatsApp</span>;
    return offer && offer < price ? <b>{rupee(offer)} <s className="adm-muted">{rupee(price)}</s></b> : <b>{rupee(price)}</b>;
  };

  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Products</h1>
      <form className="adm-filters" method="get">
        <ProductSearchBox initial={searchParams.q ?? ""} items={suggest} />
        <select name="cat" defaultValue={cat}><option value="">All types</option>{CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select>
        <button className="sec" type="submit">Filter</button>
        <a className="btn sec" href="/admin/export/products">Export CSV</a>
      </form>
      <nav className="adm-chips" aria-label="Show products that need work">
        {([["", "All", 0], ["cutout", "No swimming picture", hl.cutout.length], ["photo", "No photo", hl.photo.length], ["hidden", "Hidden", hl.hidden.length]] as const).map(([k, l, n]) => (
          <a key={k} href={k ? `/admin/products?need=${k}` : "/admin/products"} aria-current={need === k ? "true" : undefined} className={need === k ? "on" : ""}>{l}{k ? <b>{n}</b> : null}</a>
        ))}
      </nav>
      <details className="adm-card">
        <summary><b>Product types</b> <span className="adm-muted">add your own, e.g. Bettas, Arowana</span></summary>
        <form action={addCategory} className="adm-row">
          <input name="label" placeholder="New type name" maxLength={40} required />
          <input name="blurb" placeholder="Short line (optional)" maxLength={80} />
          <button type="submit">Add type</button>
        </form>
        {CATEGORIES.filter((c) => c.custom).map((c) => (
          <div key={c.key} className="adm-row" style={{ marginTop: 10 }}>
            <form action={renameCategory} className="adm-row" style={{ flex: 1 }}>
              <input type="hidden" name="key" value={c.key} />
              <input name="label" defaultValue={c.label} maxLength={40} required aria-label="Type name" />
              <input name="blurb" defaultValue={c.blurb} maxLength={80} aria-label="Short line" />
              <button className="sec" type="submit">Save</button>
            </form>
            <form action={deleteCategory}><input type="hidden" name="key" value={c.key} /><button className="danger" type="submit" title="Owner only. The type must have no products.">Delete</button></form>
          </div>
        ))}
        <p className="adm-muted" style={{ marginTop: 10 }}>A type appears on the website once it has at least one product. Deleting a type is for the owner only.</p>
      </details>
      <details className="adm-card">
        <summary><b>+ Add a new product</b></summary>
        <form action={addProduct}>
          <label>Name</label><input name="name" required maxLength={80} />
          <ProductAddFields cats={CATEGORIES.map((c) => ({ key: c.key, label: c.label }))} />
          <label>Price (₹), leave empty to Ask price on WhatsApp</label><input className="num" name="price" inputMode="decimal" />
          <label>Stock (number)</label><input className="num" name="stock" inputMode="numeric" />
          <label>Description (optional)</label><textarea name="description" maxLength={1000} />
          <label className="inl"><input type="checkbox" name="card_only" /> Show as a product card only (do not open the aquarium; for mixed packs and combos)</label>
          <p className="adm-muted">After adding, open it in the list below and use Photos &amp; cut-out.</p>
          <p><button type="submit">Add product</button></p>
        </form>
      </details>
      <p className="adm-muted">{list.length} products. &ldquo;On website&rdquo; shows what visitors see right now. Pricing decides what visitors see: Ask price (no number), Fixed price (uses Price/Offer) or Options (Male/Female/Pair with their own prices). Untick Visible to hide a product. To delete products, tick them and use the bar at the top of the list.</p>
      <div className="pc-list">
        <BulkBar action={bulkProducts} ret={ret} total={list.length} />
        {list.map((p) => {
          const r = rows.get(p.slug); const fid = "f-" + p.slug;
          const mine = up.get(p.slug) ?? [], hid = hidden[p.slug] ?? [], cut = cutouts[p.slug] && !hid.includes(cutouts[p.slug].src) ? cutouts[p.slug] : undefined, g = (gal[p.slug] ?? []).filter((x) => !hid.includes(x));
          const built = mine.length ? [] : p.built.filter((x) => !hid.includes(x));
          const total = mine.length + g.length + (cut ? 1 : 0) + built.length;
          const mixSl = r?.mix_slugs?.length ? r.mix_slugs : p.mix?.map(slugify);
          const mixN = mixSl?.length ?? 0;
          const cutUrl = offerImageUrl(r?.cutout_path) ?? cut?.src, thumb = cutUrl ?? mine[0]?.url ?? g[0] ?? built[0] ?? (mixSl ? cutouts[mixSl[0]]?.src : undefined);
          const fish = kindOf(r?.cat ?? p.cat) === "fish";
          return (
            <article className="pc" key={p.slug}>
              <header className="pc-h">
                <label className="bulk-pick" data-nosave><input type="checkbox" form="bulk" name="slug" value={p.slug} aria-label={`Select ${p.name}`} /></label>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <span className="pc-thumb">{thumb ? <img src={thumb} alt="" loading="lazy" /> : <i>no photo</i>}</span>
                <div className="pc-name">
                  <input form={fid} className="pn-edit" name="name" defaultValue={p.name} maxLength={80} required aria-label={`Name of ${p.name} on the website`} title="Click to rename" />
                  <small>{CATEGORIES.find((c) => c.key === (r?.cat ?? p.cat))?.label}{p.custom && " · added by you"} · {mixN && !total ? ` · shows the pictures of its ${mixN} fish automatically` : <>{total} photo{total === 1 ? "" : "s"}{fish && !cutUrl ? " · no swimming picture" : ""}</>}</small>
                </div>
                <div className="pc-site"><small>On website</small>{onSite(r, p.base)}</div>
              </header>
              <div className="pc-grid">
                <div className="pc-f"><span>Pricing</span><select form={fid} name="pricing_mode" defaultValue={r?.pricing_mode ?? "ask"} aria-label={`${p.name} pricing mode`}><option value="ask">Ask price</option><option value="fixed">Fixed price</option><option value="variants">Options</option></select></div>
                <div className="pc-f"><span>Price ₹</span><input form={fid} className="num" name="price" inputMode="decimal" defaultValue={r?.price ?? ""} placeholder={p.base ? String(p.base) : "ask"} aria-label={`${p.name} price`} /></div>
                <div className="pc-f"><span>Offer ₹</span><input form={fid} className="num" name="offer_price" inputMode="decimal" defaultValue={r?.offer_price ?? ""} aria-label={`${p.name} offer price`} />
                    {r?.price && r?.offer_price && r.offer_price < r.price ? (r.pricing_mode === "fixed" ? <small className="adm-pill ok" style={{ display: "block", marginTop: 4 }}>{Math.round((1 - r.offer_price / r.price) * 100)}% OFF on the website</small> : <small className="adm-muted" style={{ display: "block", marginTop: 4 }}>Set Pricing to &ldquo;Fixed price&rdquo; to show this</small>) : null}</div>
                <div className="pc-f"><span>Stock</span><input form={fid} className="num" name="stock" inputMode="numeric" defaultValue={r?.stock ?? ""} aria-label={`${p.name} stock`} /></div>
                <div className="pc-f"><span>Status</span><select form={fid} name="availability" defaultValue={r?.availability ?? "in_stock"} aria-label={`${p.name} availability`}>
                      <option value="in_stock">In stock</option><option value="few_left">Few left</option><option value="out_of_stock">Sold out</option><option value="coming_soon">Coming soon</option>
                    </select></div>
                <div className="pc-f pc-tg"><span>Show</span><label className="inl"><input form={fid} type="checkbox" name="published" defaultChecked={r?.published ?? true} />Visible</label>
                    <label className="inl"><input form={fid} type="checkbox" name="show_price" defaultChecked={r?.show_price !== false} />Price</label></div>
              </div>
              <details className="pc-more" data-nosave-toggle>
                <summary>Photos, cut-out and details</summary>
                <div className="pc-tabs">
                  <input type="radio" name={"tab-" + p.slug} id={"t1-" + p.slug} defaultChecked data-nosave /><input type="radio" name={"tab-" + p.slug} id={"t2-" + p.slug} data-nosave /><input type="radio" name={"tab-" + p.slug} id={"t3-" + p.slug} data-nosave />
                  <nav><label htmlFor={"t1-" + p.slug}>Photos &amp; cut-out</label><label htmlFor={"t2-" + p.slug}>Details</label><label htmlFor={"t3-" + p.slug}>Google</label></nav>
                  <section data-nosave>
                    {kindOf(r?.cat ?? p.cat) === "fish" && <CutoutMaker slug={p.slug} current={offerImageUrl(r?.cutout_path)} bg="/tanks/farm-green.jpg" photo={mine[0]?.url ?? null} />}
                                          <div className="adm-pgrid">
                        {cut && <figure><img src={cut.src} alt="" loading="lazy" /><figcaption>swimming picture</figcaption>{bi(p.slug, cut.src)}</figure>}
                        {built.map((s, i) => <figure key={s}><img src={s} alt="" loading="lazy" /><figcaption>on the website {i + 1}</figcaption>{bi(p.slug, s)}</figure>)}
                        {g.map((s, i) => <figure key={s}><img src={s} alt="" loading="lazy" /><figcaption>gallery {i + 1}</figcaption>{bi(p.slug, s)}</figure>)}
                        {mine.map((m) => (
                          <figure key={m.id}><img src={m.url} alt="" loading="lazy" />
                            <form action={deleteProductPhoto}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="ret" value={ret} /><button className="danger sm" type="submit" aria-label="Delete this photo">Delete</button></form>
                          </figure>
                        ))}
                      </div>
                    <PhotoUploader slug={p.slug} room={6 - mine.length} />
                  </section>
                  <section>
                      <label>Type</label><select form={fid} name="cat" defaultValue={r?.cat ?? p.cat}>{CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select>
                      <label>Quantity choice on the website</label>
                      <select form={fid} name="sold_as" defaultValue={(r as { sold_as?: string } | undefined)?.sold_as ?? ""} aria-label={`${p.name} sold as`}><option value="">No quantity choice</option><option value="piece">Sold by pieces</option><option value="pair">Sold as pairs</option><option value="pack">Sold as packs</option></select>
                      <input form={fid} name="qty_text" maxLength={60} placeholder="Quick choices, e.g. 1, 2, 5, 10" defaultValue={((r as { qty_options?: number[] } | undefined)?.qty_options ?? []).join(", ")} aria-label={`${p.name} quantity choices`} />
                      <label className="inl"><input form={fid} type="checkbox" name="qty_custom" defaultChecked={(r as { qty_custom?: boolean | null } | undefined)?.qty_custom !== false} /> Customer can type their own number</label>
                      <small className="adm-muted">The customer picks how many on the product card. The number goes in the WhatsApp message.</small>
                      <label>Options (Male, Female, Pair...)</label>
                      <textarea form={fid} name="variants_text" rows={4} maxLength={800} placeholder={"Male | 150\nFemale | 120\nPair\nSingle | 90 | out"} defaultValue={(r?.variants ?? []).map((v) => [v.name, v.price ?? "", v.avail === "out_of_stock" ? "out" : ""].filter((x, i) => x !== "" || i === 0).join(" | ")).join("\n")} />
                      <small className="adm-muted">One per line: name | price | out. Leave the price empty to ask on WhatsApp. Used when Pricing is &ldquo;Options&rdquo;.</small>
                      <label>Description</label><textarea form={fid} name="description" defaultValue={r?.description ?? ""} maxLength={1000} rows={3} />
                      {kindOf(r?.cat ?? p.cat) === "food" && <><label>Brand</label><input form={fid} name="brand" defaultValue={r?.brand ?? ""} maxLength={60} /><label>Pack size</label><input form={fid} name="pack_size" defaultValue={r?.pack_size ?? ""} maxLength={40} /></>}
                      {kindOf(r?.cat ?? p.cat) === "fish" && <label className="inl"><input type="hidden" form={fid} name="arrival_f" value="1" /><input type="checkbox" form={fid} name="new_arrival" defaultChecked={!!r?.arrival_at} /> Show in New Arrivals on the home page</label>}
                      {fish && <MixPicker form={fid} options={fishOpts.filter((o) => o.slug !== p.slug)} selected={mixSl ?? []} />}
                      {kindOf(r?.cat ?? p.cat) === "fish" && <label className="inl"><input type="hidden" form={fid} name="fav_f" value="1" /><input type="checkbox" form={fid} name="fav" defaultChecked={favSet.has(p.slug)} /> Show in Customer Favourites on the home page</label>}
                      {kindOf(r?.cat ?? p.cat) === "fish" && <label className="inl"><input type="hidden" form={fid} name="card_only_f" value="1" /><input type="checkbox" form={fid} name="card_only" defaultChecked={!!r?.card_only} /> Show as a product card only (not in the aquarium)</label>}
                      {kindOf(r?.cat ?? p.cat) !== "food" && <><label>Size (shown on the card)</label><SizeField form={fid} initial={r?.pack_size ?? ""} label={`${p.name} size`} /><small className="adm-muted">Type any number, for example 2.5 inch. Leave the number empty to show no size.</small></>}
                      {kindOf(r?.cat ?? p.cat) === "gear" && <><label>Specifications (one per line)</label><textarea form={fid} name="specs" defaultValue={r?.specs ?? ""} maxLength={800} rows={3} /></>}
                  </section>
                  <section>
                      <label>Google title (optional)</label><input form={fid} name="seo_title" defaultValue={r?.seo_title ?? ""} maxLength={70} placeholder="Left empty, it is made from the name" />
                      <label>Google description (optional)</label><textarea form={fid} name="seo_description" defaultValue={r?.seo_description ?? ""} maxLength={170} rows={2} placeholder="Left empty, it is made from the name, type and price" />
                      <small className="adm-muted">What people see in Google results for this product. Write only true things.</small>
                  </section>
                </div>
              </details>
              <form id={fid} action={saveProduct}><input type="hidden" name="slug" value={p.slug} /><input type="hidden" name="ret" value={ret} /></form>
              <ProductSaveBar form={fid} />
            </article>
          );
        })}
      </div>
      {gone.length > 0 && (
        <details className="adm-card" style={{ marginTop: 16 }}>
          <summary><b>Deleted products ({gone.length})</b> <span className="adm-muted">tick and bring them back</span></summary>
          <form action={bulkProducts}>
            <input type="hidden" name="ret" value={ret} />
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 18px", margin: "10px 0" }}>{gone.map((p) => <label className="inl" key={p.slug}><input type="checkbox" name="slug" value={p.slug} />{p.name}</label>)}</div>
            <button type="submit" name="op" value="restore">Bring back selected</button>
          </form>
        </details>
      )}
    </AdminShell>
  );
}

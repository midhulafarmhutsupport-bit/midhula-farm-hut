import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import { CATEGORIES, PRODUCTS, slugify } from "@/lib/data";
import { addProduct, deleteCustomProduct, saveProduct, setProductPhoto } from "../actions";

type Row = { slug: string; is_custom: boolean; name: string | null; cat: string | null; price: number | null; offer_price: number | null; show_price: boolean | null; stock: number | null; availability: string; published: boolean; image_path: string | null };

export default async function Products({ searchParams }: { searchParams: { q?: string; cat?: string; ok?: string; err?: string } }) {
  const me = await requireAdmin();
  const { data } = await userClient().from("products").select("*");
  const rows = new Map((data as Row[] | null ?? []).map((r) => [r.slug, r]));
  const q = (searchParams.q ?? "").toLowerCase().slice(0, 60), cat = searchParams.cat ?? "";
  const list = [
    ...PRODUCTS.map((p) => ({ slug: slugify(p.name), name: p.name, cat: p.cat, base: p.price, custom: false })),
    ...[...rows.values()].filter((r) => r.is_custom).map((r) => ({ slug: r.slug, name: r.name ?? r.slug, cat: r.cat ?? "", base: undefined as number | undefined, custom: true })),
  ].filter((p) => (!cat || p.cat === cat) && (!q || p.name.toLowerCase().includes(q)));
  const ret = new URLSearchParams({ ...(searchParams.q ? { q: searchParams.q } : {}), ...(cat ? { cat } : {}) }).toString();
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Products</h1>
      <form className="adm-filters" method="get">
        <input name="q" placeholder="Search" defaultValue={searchParams.q ?? ""} />
        <select name="cat" defaultValue={cat}><option value="">All types</option>{CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select>
        <button className="sec" type="submit">Filter</button>
        <a className="btn sec" href="/admin/export/products">Export CSV</a>
      </form>
      <details className="adm-card">
        <summary><b>+ Add a new product</b></summary>
        <form action={addProduct} encType="multipart/form-data">
          <label>Name</label><input name="name" required maxLength={80} />
          <label>Type</label><select name="cat" required>{CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select>
          <label>Price (₹)</label><input className="num" name="price" inputMode="decimal" />
          <label>Stock (number)</label><input className="num" name="stock" inputMode="numeric" />
          <label>Description (optional)</label><textarea name="description" maxLength={1000} />
          <label>Photo (JPG, PNG or WebP, up to 4 MB)</label><input type="file" name="photo" accept="image/jpeg,image/png,image/webp" />
          <p><button type="submit">Add product</button></p>
        </form>
      </details>
      <p style={{ color: "#5b6b7f" }}>{list.length} products. Leave price empty to keep the catalogue price. Untick Visible to hide a product from the website.</p>
      <div className="adm-scroll">
        <table className="adm-tbl">
          <thead><tr><th>Product</th><th>Price ₹</th><th>Offer ₹</th><th>Stock</th><th>Status</th><th>Show</th><th></th></tr></thead>
          <tbody>
            {list.map((p) => {
              const r = rows.get(p.slug); const fid = "f-" + p.slug;
              return (
                <tr key={p.slug}>
                  <td><b>{p.name}</b><br /><small>{CATEGORIES.find((c) => c.key === p.cat)?.label}{p.custom && " · added by you"}</small></td>
                  <td><input form={fid} className="num" name="price" inputMode="decimal" defaultValue={r?.price ?? ""} placeholder={p.base ? String(p.base) : "ask"} aria-label={`${p.name} price`} /></td>
                  <td><input form={fid} className="num" name="offer_price" inputMode="decimal" defaultValue={r?.offer_price ?? ""} aria-label={`${p.name} offer price`} /></td>
                  <td><input form={fid} className="num" name="stock" inputMode="numeric" defaultValue={r?.stock ?? ""} aria-label={`${p.name} stock`} /></td>
                  <td>
                    <select form={fid} name="availability" defaultValue={r?.availability ?? "in_stock"} aria-label={`${p.name} availability`}>
                      <option value="in_stock">In stock</option><option value="few_left">Few left</option><option value="out_of_stock">Sold out</option><option value="coming_soon">Coming soon</option>
                    </select>
                  </td>
                  <td>
                    <label className="inl"><input form={fid} type="checkbox" name="published" defaultChecked={r?.published ?? true} />Visible</label>
                    <label className="inl"><input form={fid} type="checkbox" name="show_price" defaultChecked={r?.show_price !== false} />Price</label>
                  </td>
                  <td>
                    <form id={fid} action={saveProduct}><input type="hidden" name="slug" value={p.slug} /><input type="hidden" name="ret" value={ret} /><button type="submit">Save</button></form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <h2>Change a product photo</h2>
      <form action={setProductPhoto} encType="multipart/form-data" className="adm-card">
        <label>Product</label>
        <select name="slug">{list.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select>
        <label>New photo (JPG, PNG or WebP, up to 4 MB)</label><input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required />
        <p style={{ color: "#5b6b7f", fontSize: 13 }}>The photo shows on the product card and the order message. The swimming animation uses a separate transparent cut-out, so it keeps its current picture.</p>
        <p><button type="submit">Upload</button></p>
      </form>
      {list.some((p) => p.custom) && (
        <form action={deleteCustomProduct} className="adm-card">
          <b>Delete a product you added</b><br />
          <select name="slug">{list.filter((p) => p.custom).map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select>{" "}
          <button className="danger" type="submit">Delete</button>
        </form>
      )}
    </AdminShell>
  );
}

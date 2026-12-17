import "server-only";
import { serviceClient } from "./supabase/service";

/** How popular each product is (last 30 days): orders count most, then likes, then views and time spent.
 *  Used only to decide which fish the "Whole Aquarium" shows first. Returns {} if the database cannot be reached. */
export async function popularity(): Promise<Record<string, number>> {
  try {
    const db = serviceClient();
    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    const [ev, leads] = await Promise.all([
      db.from("product_events").select("kind,product_slug,seconds").gte("created_at", since).not("product_slug", "is", null).limit(20000),
      db.from("leads").select("product_slug").gte("created_at", since).not("product_slug", "is", null).limit(5000),
    ]);
    const s: Record<string, number> = {};
    const add = (k: string | null, n: number) => { if (k) s[k] = (s[k] ?? 0) + n; };
    for (const r of ev.data ?? []) {
      if (r.kind === "view") add(r.product_slug, 1);
      else if (r.kind === "like") add(r.product_slug, 3);
      else if (r.kind === "unlike") add(r.product_slug, -3);
      else if (r.kind === "dwell") add(r.product_slug, Math.min(Number(r.seconds) || 0, 120) / 20);
    }
    for (const r of leads.data ?? []) add(r.product_slug, 6);
    return s;
  } catch { return {}; }
}

import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// Spreadsheet programs run cells that start with = + - @ as formulas. Prefix them so exported text can never execute.
const cell = (v: unknown) => {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
};
const csv = (cols: string[], rows: Record<string, unknown>[]) => "﻿" + [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n");

export async function GET(_: Request, ctx: { params: Promise<{ kind: string }> }) {
  const params = await ctx.params;
  await requireAdmin();
  const sb = userClient();
  let body = "", name = "";
  if (params.kind === "leads") {
    const { data } = await sb.from("leads").select("*").order("created_at", { ascending: false }).limit(10000);
    body = csv(["created_at", "last_enquiry_at", "product_name", "variant", "category", "enquiries", "page", "source", "device", "status", "contact_name", "contact_phone", "follow_up", "note"], data ?? []); name = "leads";
  } else if (params.kind === "products") {
    const { data } = await sb.from("products").select("*").order("slug");
    body = csv(["slug", "name", "cat", "price", "offer_price", "stock", "availability", "published", "show_price", "is_custom", "updated_at"], data ?? []); name = "products";
  } else return new NextResponse("Not found", { status: 404 });
  return new NextResponse(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="midhula-${name}-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" } });
}

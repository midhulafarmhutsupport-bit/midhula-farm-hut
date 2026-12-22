import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import UpdateForm from "@/components/UpdateForm";
import { getContent } from "@/lib/content";
import { slugify } from "@/lib/data";
import type { UpdateRow } from "@/lib/updateTypes";

export const dynamic = "force-dynamic";
export default async function EditUpdate(props: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; err?: string }> }) {
  const [{ id }, sp] = await Promise.all([props.params, props.searchParams]);
  const me = await requireAdmin();
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data } = await userClient().from("updates").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const { products } = await getContent();
  return (
    <AdminShell me={me} msg={{ ok: sp.ok, err: sp.err }}>
      <p><a href="/admin/updates">&larr; All updates</a></p>
      <h1>Edit post</h1>
      <UpdateForm u={data as UpdateRow} products={products.map((p) => ({ slug: p.slug ?? slugify(p.name), name: p.name }))} />
    </AdminShell>
  );
}

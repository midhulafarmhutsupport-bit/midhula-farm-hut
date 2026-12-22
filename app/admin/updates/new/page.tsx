import { requireAdmin } from "@/lib/admin/auth";
import AdminShell from "@/components/AdminShell";
import UpdateForm from "@/components/UpdateForm";
import { getContent } from "@/lib/content";
import { slugify } from "@/lib/data";

export const dynamic = "force-dynamic";
export default async function NewUpdate(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await props.searchParams;
  const me = await requireAdmin();
  const { products } = await getContent();
  return (
    <AdminShell me={me} msg={{ ok: sp.ok, err: sp.err }}>
      <p><a href="/admin/updates">&larr; All updates</a></p>
      <h1>New post</h1>
      <UpdateForm products={products.map((p) => ({ slug: p.slug ?? slugify(p.name), name: p.name }))} />
    </AdminShell>
  );
}

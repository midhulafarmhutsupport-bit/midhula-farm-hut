import { requireAdmin } from "@/lib/admin/auth";
import AdminShell from "@/components/AdminShell";
import PostForm from "@/components/PostForm";

export const dynamic = "force-dynamic";
export default async function NewPost(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await props.searchParams;
  const me = await requireAdmin();
  return (
    <AdminShell me={me} msg={{ ok: sp.ok, err: sp.err }}>
      <p><a href="/admin/blog">&larr; All posts</a></p>
      <h1>New post</h1>
      <PostForm />
    </AdminShell>
  );
}

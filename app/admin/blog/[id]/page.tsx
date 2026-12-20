import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import PostForm from "@/components/PostForm";
import type { Post } from "@/lib/blog";

export const dynamic = "force-dynamic";
export default async function EditPost(props: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; err?: string }> }) {
  const [{ id }, sp] = await Promise.all([props.params, props.searchParams]);
  const me = await requireAdmin();
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data } = await userClient().from("posts").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  return (
    <AdminShell me={me} msg={{ ok: sp.ok, err: sp.err }}>
      <p><a href="/admin/blog">&larr; All posts</a></p>
      <h1>Edit post</h1>
      <PostForm post={data as Post} />
    </AdminShell>
  );
}

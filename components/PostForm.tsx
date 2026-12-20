import BlogCover from "./BlogCover";
import { savePost } from "@/app/admin/actions";
import type { Post } from "@/lib/blog";

const day = (d: string | null) => (d ? new Date(new Date(d).getTime() + 5.5 * 3600e3).toISOString().slice(0, 10) : "");
/** One form for a new or existing blog post. "Save draft" hides it from visitors; "Publish" shows it on the website. */
export default function PostForm({ post }: { post?: Post }) {
  return (
    <form action={savePost} className="adm-card" style={{ display: "grid", gap: 10 }}>
      {post && <input type="hidden" name="id" value={post.id} />}
      <label>Title<input name="title" defaultValue={post?.title} required minLength={3} maxLength={140} /></label>
      <label>Short description (shown on the blog card)<textarea name="excerpt" defaultValue={post?.excerpt} rows={2} maxLength={300} /></label>
      <div><b>Cover picture</b><BlogCover initial={post?.cover_path} /></div>
      <label>Full post<textarea name="body" defaultValue={post?.body} rows={18} maxLength={60000} style={{ fontFamily: "inherit" }} /></label>
      <small style={{ color: "var(--muted)" }}>Writing tips: a line starting with <b>## </b> is a heading, lines starting with <b>- </b> make a list, a blank line starts a new paragraph.</small>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <label style={{ flex: "1 1 200px" }}>Category<input name="category" defaultValue={post?.category} maxLength={40} placeholder="Guppy care, Aquarium setup, Farm updates…" list="blog-cats" /></label>
        <datalist id="blog-cats">{["Guppy care", "Beginner fish", "Aquarium setup", "Feeding tips", "Plant care", "Fish compatibility", "New arrivals", "Farm updates"].map((c) => <option key={c} value={c} />)}</datalist>
        <label style={{ flex: "1 1 200px" }}>Tags (separate with commas)<input name="tags" defaultValue={post?.tags.join(", ")} maxLength={200} /></label>
        <label style={{ flex: "0 1 170px" }}>Publication date<input type="date" name="published_at" defaultValue={day(post?.published_at ?? null)} /></label>
      </div>
      <details><summary><b>Search engine (SEO)</b></summary>
        <div style={{ display: "grid", gap: 10, marginTop: 8 }}>
          <label>SEO title (about 60 characters; empty uses the post title)<input name="seo_title" defaultValue={post?.seo_title} maxLength={70} /></label>
          <label>Meta description (about 155 characters; empty uses the short description)<textarea name="seo_description" defaultValue={post?.seo_description} rows={2} maxLength={170} /></label>
        </div>
      </details>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <button type="submit" name="intent" value="draft" className="sec">Save draft</button>
        <button type="submit" name="intent" value="publish">{post?.status === "published" ? "Save and keep published" : "Publish"}</button>
        {post?.status === "published" && <a className="btn sec" href={`/blog/${post.slug}`} target="_blank" rel="noreferrer">View on website</a>}
        {post && <small style={{ color: "var(--muted)" }}>Address: /blog/{post.slug}</small>}
      </div>
    </form>
  );
}

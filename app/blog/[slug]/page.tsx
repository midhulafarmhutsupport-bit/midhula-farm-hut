import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBlog } from "@/lib/blog";
import RichText from "@/components/RichText";
type Props = { params: { slug: string } };
export const revalidate = 60;
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const p=await getBlog(params.slug); return p ? {title:p.seo_title || p.title+" | Midhula Farm Hut",description:p.seo_description || p.excerpt} : {};
}
export default async function BlogArticle({params}:Props){
 const p=await getBlog(params.slug); if(!p) notFound();
 return <main className="wrap blog-article"><Link href="/blog" className="pd-back">← All articles</Link>
 <header><span className="blog-category">{p.category}</span><h1>{p.title}</h1><p className="blog-date">{new Date(p.created_at).toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"})}</p></header>
 {p.cover_image && <img className="blog-cover" src={p.cover_image} alt={p.title}/>}
 <article className="pd-body blog-content"><RichText text={p.body}/></article>
 <aside className="blog-cta"><h2>Looking for ornamental fish?</h2><p>Explore the Midhula Farm Hut catalogue and ask about current availability.</p><Link className="btn btn-main" href="/#shop">Explore catalogue</Link></aside>
 </main>;
}

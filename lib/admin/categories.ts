import "server-only";
import { CATEGORIES, type Category } from "@/lib/data";
import { userClient } from "@/lib/supabase/server";

export type AdminCategory = Category & { custom: boolean };

// Built-in types plus the ones added in the admin panel.
export async function allCategories(): Promise<AdminCategory[]> {
  const { data } = await userClient().from("categories").select("key,label,blurb").order("sort_order").order("created_at");
  return [
    ...CATEGORIES.map((c) => ({ ...c, custom: false })),
    ...((data ?? []) as { key: string; label: string; blurb: string | null }[]).map((c) => ({ key: c.key, label: c.label, blurb: c.blurb ?? "", custom: true })),
  ];
}

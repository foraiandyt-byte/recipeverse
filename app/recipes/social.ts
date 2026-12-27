"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/supabase";

async function session() {
  const supabase = await db();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

export async function toggleStar(recipe_id: string) {
  const { supabase, user } = await session();
  const match = { user_id: user.id, recipe_id };
  const { data } = await supabase.from("recipe_stars").select("recipe_id").match(match).maybeSingle();
  if (data) await supabase.from("recipe_stars").delete().match(match);
  else await supabase.from("recipe_stars").insert(match);
  revalidatePath("/", "layout");
}

export async function forkRecipe(parentId: string) {
  const { supabase, user } = await session();
  const { data: r } = await supabase.from("recipes")
    .select("*, ingredients(name,position), cooking_steps(body,position), profiles!recipes_owner_id_fkey(username)")
    .eq("id", parentId).eq("visibility", "public").single();
  if (!r || r.owner_id === user.id) redirect("/");
  const { title, description, cover_url, cook_minutes, servings, cuisine, difficulty } = r;
  const fields = { title, description, cover_url, cook_minutes, servings, cuisine, difficulty };
  const slug = `${r.slug.slice(0, 70)}-${crypto.randomUUID().slice(0, 4)}`;
  const { data: f } = await supabase.from("recipes").insert({ ...fields, slug, owner_id: user.id }).select("id").single();
  if (!f) redirect("/?error=fork");
  const author = r.profiles?.username ?? "private cook";
  const copy = (list: any[]) => list.map((x) => ({ ...x, recipe_id: f.id }));
  const results = [
    await supabase.from("ingredients").insert(copy(r.ingredients)),
    await supabase.from("cooking_steps").insert(copy(r.cooking_steps)),
    await supabase.from("recipe_forks").insert({ fork_id: f.id, parent_id: parentId, original_author: author }),
    await supabase.from("recipe_versions").insert({ recipe_id: f.id, author_id: user.id, version: "1.0", message: `Forked from @${author}`, snapshot: { ...fields, ingredients: r.ingredients, steps: r.cooking_steps } }),
  ];
  // Publish only a complete copy.
  if (!results.some((x) => x.error)) await supabase.from("recipes").update({ visibility: "public" }).eq("id", f.id);
  const { data: me } = await supabase.from("profiles").select("username").eq("id", user.id).single();
  redirect(`/@${me!.username}/${slug}`);
}

export async function addComment(recipe_id: string, form: FormData) {
  const { supabase, user } = await session();
  const body = String(form.get("body") ?? "").trim().slice(0, 2000);
  if (body) await supabase.from("comments").insert({ recipe_id, user_id: user.id, body });
  revalidatePath("/", "layout");
}

export async function toggleFollow(followed_id: string) {
  const { supabase, user } = await session();
  const match = { follower_id: user.id, followed_id };
  const { data } = await supabase.from("follows").select("followed_id").match(match).maybeSingle();
  if (data) await supabase.from("follows").delete().match(match);
  else await supabase.from("follows").insert(match);
  revalidatePath("/", "layout");
}

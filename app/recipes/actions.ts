"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/supabase";

const lines = z.string().max(5000).transform((s) => s.split("\n").map((l) => l.trim()).filter(Boolean)).pipe(z.array(z.string()).min(1).max(100));
const Recipe = z.object({
  title: z.string().trim().min(3).max(100), description: z.string().max(500),
  cook_minutes: z.coerce.number().int().min(1).max(10000), servings: z.coerce.number().int().min(1).max(100),
  cuisine: z.string().max(40), difficulty: z.enum(["Easy", "Medium", "Hard"]),
  visibility: z.enum(["draft", "public"]), ingredients: lines, steps: lines,
});
const fail = (m: string): never => redirect(`/recipes/new?msg=${encodeURIComponent(m)}`);

export async function createRecipe(form: FormData) {
  const supabase = await db();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const parsed = Recipe.safeParse(Object.fromEntries(form as any));
  if (!parsed.success) fail(`Please check: ${parsed.error!.issues[0].path[0]}`);
  const { ingredients, steps, visibility, ...fields } = parsed.data!;

  let cover_url: string | null = null;
  const file = form.get("cover");
  if (file instanceof File && file.size > 0) {
    if (file.size > 2_000_000 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) fail("Use a JPG, PNG or WebP under 2 MB.");
    const path = `${user.id}/${crypto.randomUUID()}`;
    const bucket = supabase.storage.from("recipes");
    const { error } = await bucket.upload(path, file as File, { contentType: (file as File).type });
    if (error) fail("The photo did not upload.");
    cover_url = bucket.getPublicUrl(path).data.publicUrl;
  }

  const base = fields.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "recipe";
  const slug = `${base}-${crypto.randomUUID().slice(0, 4)}`;
  // Saved as a draft first, so a half-saved recipe is never public.
  const { data: r, error } = await supabase.from("recipes").insert({ ...fields, slug, cover_url, owner_id: user.id }).select("id").single();
  if (error || !r) fail("The recipe was not saved.");
  const recipe_id = r!.id;
  const results = [
    await supabase.from("ingredients").insert(ingredients.map((name, position) => ({ recipe_id, name, position }))),
    await supabase.from("cooking_steps").insert(steps.map((body, position) => ({ recipe_id, body, position }))),
    await supabase.from("recipe_versions").insert({ recipe_id, author_id: user.id, version: "1.0", message: "Original recipe", snapshot: { ...fields, cover_url, ingredients, steps } }),
  ];
  if (results.some((x) => x.error)) fail("Only part of the recipe saved. It is kept as a draft.");
  if (visibility === "public" && (await supabase.from("recipes").update({ visibility }).eq("id", recipe_id)).error)
    fail("Saved as a draft, but publishing failed.");
  const { data: p } = await supabase.from("profiles").select("username").eq("id", user.id).single();
  redirect(`/@${p!.username}/${slug}`);
}

export async function updateRecipe(id: string, form: FormData) {
  const supabase = await db();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const back = (m: string): never => redirect(`/recipes/edit/${id}?msg=${encodeURIComponent(m)}`);
  const parsed = Recipe.safeParse(Object.fromEntries(form as any));
  const message = String(form.get("message") ?? "").trim().slice(0, 120);
  if (!parsed.success || !message) back("Please check your fields.");
  const { data: old } = await supabase.from("recipes").select("slug,cover_url,ingredients(id),cooking_steps(id)").eq("id", id).eq("owner_id", user.id).single();
  if (!old) redirect("/");
  const { ingredients, steps, ...fields } = parsed.data!;
  let cover_url: string | null = old.cover_url;
  const file = form.get("cover") as File | null;
  if (file && file.size > 0) {
    if (file.size > 2_000_000 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) back("Use a JPG, PNG or WebP under 2 MB.");
    const path = `${user.id}/${crypto.randomUUID()}`;
    const bucket = supabase.storage.from("recipes");
    if ((await bucket.upload(path, file!, { contentType: file!.type })).error) back("The photo did not upload.");
    cover_url = bucket.getPublicUrl(path).data.publicUrl;
  }
  // Add the new rows before removing the old ones, so a failure loses nothing.
  const a = await supabase.from("ingredients").insert(ingredients.map((name, position) => ({ recipe_id: id, name, position })));
  const b = await supabase.from("cooking_steps").insert(steps.map((body, position) => ({ recipe_id: id, body, position })));
  if (a.error || b.error) back("Saving failed. Check the recipe for repeated lines.");
  await supabase.from("ingredients").delete().in("id", old.ingredients.map((x: any) => x.id));
  await supabase.from("cooking_steps").delete().in("id", old.cooking_steps.map((x: any) => x.id));
  const { error } = await supabase.from("recipes").update({ ...fields, cover_url, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) back("Saving failed.");
  const { count } = await supabase.from("recipe_versions").select("*", { count: "exact", head: true }).eq("recipe_id", id);
  const v = await supabase.from("recipe_versions").insert({ recipe_id: id, author_id: user.id, version: `1.${count ?? 0}`, message, snapshot: { ...fields, cover_url, ingredients, steps } });
  if (v.error) back("Recipe saved, but its history entry failed.");
  const { data: p } = await supabase.from("profiles").select("username").eq("id", user.id).single();
  redirect(`/@${p!.username}/${old.slug}`);
}

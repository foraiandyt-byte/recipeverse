import Link from "next/link";
import { db } from "@/lib/supabase";

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string; difficulty?: string; sort?: string }> }) {
  const { q = "", difficulty = "", sort = "new" } = await searchParams;
  const term = q.replace(/[^\p{L}\p{M}\p{N}_ -]/gu, "").trim().slice(0, 50);
  const supabase = await db();
  let cooks: any[] = [];
  let query = supabase.from("recipes").select("id,slug,title,description,profiles!recipes_owner_id_fkey(username),recipe_stars(count)").eq("visibility", "public");
  if (term) {
    const like = `%${term}%`;
    const [i, s, u] = await Promise.all([
      supabase.from("ingredients").select("recipe_id").ilike("name", like).limit(100),
      supabase.from("cooking_steps").select("recipe_id").ilike("body", like).limit(100),
      supabase.from("profiles").select("id,username").ilike("username", like).limit(20),
    ]);
    cooks = u.data ?? [];
    const any = [`title.ilike.${like}`, `description.ilike.${like}`, `cuisine.ilike.${like}`];
    const ids = [...new Set([...(i.data ?? []), ...(s.data ?? [])].map((x) => x.recipe_id))];
    if (ids.length) any.push(`id.in.(${ids.join(",")})`);
    if (u.data?.length) any.push(`owner_id.in.(${u.data.map((x) => x.id).join(",")})`);
    query = query.or(any.join(","));
  }
  if (difficulty) query = query.eq("difficulty", difficulty);
  const { data, error } = await query.order(sort === "updated" ? "updated_at" : "created_at", { ascending: false }).limit(60);
  // "Most starred" ranks within these results.
  if (sort === "stars") data?.sort((a: any, b: any) => (b.recipe_stars[0]?.count ?? 0) - (a.recipe_stars[0]?.count ?? 0));
  const sel = "bg-(--bg) border p-2 mr-2";
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-4xl">Search recipes</h1>
      <form className="space-y-2">
        <input name="q" defaultValue={q} placeholder="Name, ingredient, method, cuisine or username" aria-label="Search" />
        <select name="difficulty" defaultValue={difficulty} aria-label="Difficulty" className={sel}><option value="">Any difficulty</option><option>Easy</option><option>Medium</option><option>Hard</option></select>
        <select name="sort" defaultValue={sort} aria-label="Sort" className={sel}><option value="new">Newest</option><option value="updated">Recently updated</option><option value="stars">Most starred</option></select>
        <button>Search</button>
      </form>
      {cooks.length > 0 && <p>Cooks: {cooks.map((c) => <Link key={c.id} className="underline mr-3" href={`/@${c.username}`}>@{c.username}</Link>)}</p>}
      {error ? <p role="alert">Search failed. Try again.</p> : !data?.length && <p>No recipes found. Try another word.</p>}
      <ul className="space-y-3">{data?.map((r: any) => r.profiles && <li key={r.id}><Link className="underline" href={`/@${r.profiles.username}/${r.slug}`}>{r.title}</Link> by <Link className="underline" href={`/@${r.profiles.username}`}>@{r.profiles.username}</Link> · ★ {r.recipe_stars[0]?.count ?? 0}<p>{r.description}</p></li>)}</ul>
    </div>
  );
}

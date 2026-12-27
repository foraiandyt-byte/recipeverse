import { notFound } from "next/navigation";
import { db } from "@/lib/supabase";
import { toggleStar, forkRecipe, addComment } from "@/app/recipes/social";

export default async function Recipe({ params }: { params: Promise<{ username: string; slug: string }> }) {
  const { username, slug } = await params;
  const supabase = await db();
  const { data: p } = await supabase.from("profiles").select("id").eq("username", username).maybeSingle();
  if (!p) notFound();
  const { data: r } = await supabase.from("recipes").select("*, ingredients(*), cooking_steps(*)").eq("owner_id", p.id).eq("slug", slug).maybeSingle();
  if (!r) notFound();
  const { data: { user } } = await supabase.auth.getUser();
  const { count: stars } = await supabase.from("recipe_stars").select("*", { count: "exact", head: true }).eq("recipe_id", r.id);
  const { count: forks } = await supabase.from("recipe_forks").select("*", { count: "exact", head: true }).eq("parent_id", r.id);
  const { data: mine } = user ? await supabase.from("recipe_stars").select("recipe_id").match({ recipe_id: r.id, user_id: user.id }).maybeSingle() : { data: null };
  const { data: origin } = await supabase.from("recipe_forks").select("original_author").eq("fork_id", r.id).maybeSingle();
  const { data: versions } = await supabase.from("recipe_versions").select("*").eq("recipe_id", r.id).order("created_at", { ascending: false });
  const { data: comments } = await supabase.from("comments").select("id,body,profiles!comments_user_id_fkey(username)").eq("recipe_id", r.id).order("created_at");
  const sorted = (a: any[]) => a.sort((x, y) => x.position - y.position);
  return (
    <article className="max-w-2xl space-y-4">
      <p><a className="underline" href={`/@${username}`}>@{username}</a>{r.visibility !== "public" && " · Draft"}</p>
      <h1 className="text-4xl">{r.title}</h1>
      {origin && <p>Forked from <a className="underline" href={`/@${origin.original_author}`}>@{origin.original_author}</a></p>}
      <div className="flex gap-3">
        <form action={toggleStar.bind(null, r.id)}><button>{mine ? "★ Starred" : "☆ Star"} {stars ?? 0}</button></form>
        {r.visibility === "public" && user?.id !== p.id ? <form action={forkRecipe.bind(null, r.id)}><button>⑂ Fork {forks ?? 0}</button></form> : <span className="self-center">⑂ {forks ?? 0} forks</span>}
      </div>
      <p>{r.description}</p>
      {r.cover_url && <img src={r.cover_url} alt={r.title} className="w-full rounded-lg" />}
      <p>{r.cook_minutes} min · serves {r.servings} · {r.difficulty} {r.cuisine && `· ${r.cuisine}`}</p>
      <h2 className="text-2xl">Ingredients</h2>
      <ul className="list-disc pl-5">{sorted(r.ingredients).map((i) => <li key={i.id}>{i.name}</li>)}</ul>
      <h2 className="text-2xl">Method</h2>
      <ol className="list-decimal pl-5 space-y-2">{sorted(r.cooking_steps).map((s) => <li key={s.id}>{s.body}</li>)}</ol>
      {user?.id === p.id && <a className="underline" href={`/recipes/edit/${r.id}`}>Edit recipe</a>}
      <h2 className="text-2xl">Version history</h2>
      {versions?.map((v) => (
        <details key={v.id}><summary>v{v.version} · {v.message} · {new Date(v.created_at).toLocaleDateString("en-IN")}</summary>
          <p>Ingredients: {(v.snapshot.ingredients ?? []).map((i: any) => i.name ?? i).join(", ")}</p>
          <ol className="list-decimal pl-5">{(v.snapshot.steps ?? []).map((s: any, n: number) => <li key={n}>{s.body ?? s}</li>)}</ol>
        </details>
      ))}
      <h2 className="text-2xl">Comments</h2>
      {comments?.map((c: any) => <p key={c.id}>{c.profiles ? <a className="font-bold underline" href={`/@${c.profiles.username}`}>@{c.profiles.username}</a> : <b>private cook</b>} {c.body}</p>)}
      <form action={addComment.bind(null, r.id)} className="space-y-2"><textarea name="body" aria-label="Comment" required maxLength={2000} /><button>Comment</button></form>
    </article>
  );
}

import { notFound } from "next/navigation";
import { db } from "@/lib/supabase";

export default async function Recipe({ params }: { params: Promise<{ username: string; slug: string }> }) {
  const { username, slug } = await params;
  const supabase = await db();
  const { data: p } = await supabase.from("profiles").select("id").eq("username", username).maybeSingle();
  if (!p) notFound();
  const { data: r } = await supabase.from("recipes").select("*, ingredients(*), cooking_steps(*)").eq("owner_id", p.id).eq("slug", slug).maybeSingle();
  if (!r) notFound();
  const sorted = (a: any[]) => a.sort((x, y) => x.position - y.position);
  return (
    <article className="max-w-2xl space-y-4">
      <p>@{username}{r.visibility !== "public" && " · Draft"}</p>
      <h1 className="text-4xl">{r.title}</h1>
      <p>{r.description}</p>
      {r.cover_url && <img src={r.cover_url} alt={r.title} className="w-full rounded-lg" />}
      <p>{r.cook_minutes} min · serves {r.servings} · {r.difficulty} {r.cuisine && `· ${r.cuisine}`}</p>
      <h2 className="text-2xl">Ingredients</h2>
      <ul className="list-disc pl-5">{sorted(r.ingredients).map((i) => <li key={i.id}>{i.name}</li>)}</ul>
      <h2 className="text-2xl">Method</h2>
      <ol className="list-decimal pl-5 space-y-2">{sorted(r.cooking_steps).map((s) => <li key={s.id}>{s.body}</li>)}</ol>
    </article>
  );
}

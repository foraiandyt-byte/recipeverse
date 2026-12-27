import Link from "next/link";
import { db } from "@/lib/supabase";

export default async function Home() {
  const { data } = await (await db()).from("recipes")
    .select("id,slug,title,cover_url,cook_minutes,difficulty,profiles!recipes_owner_id_fkey(username),recipe_stars(count),recipe_forks!recipe_forks_parent_id_fkey(count)")
    .eq("visibility", "public").order("created_at", { ascending: false }).limit(24);
  return (
    <>
      <h1 className="text-5xl">Stack your flavours.</h1>
      <p className="my-6"><Link href="/recipes/new" className="underline">Create a recipe</Link></p>
      {!data?.length && <p>No recipes published yet. Be the first.</p>}
      <ul className="grid gap-6 sm:grid-cols-3">
        {data?.map((r: any) => r.profiles && (
          <li key={r.id}><Link href={`/@${r.profiles.username}/${r.slug}`}>
            {r.cover_url && <img src={r.cover_url} alt="" className="aspect-square w-full rounded-lg object-cover" />}
            <h2 className="text-xl">{r.title}</h2>
          </Link>
            <p><Link className="underline" href={`/@${r.profiles.username}`}>@{r.profiles.username}</Link> · {r.cook_minutes} min · {r.difficulty} · ★ {r.recipe_stars[0]?.count ?? 0} · ⑂ {r.recipe_forks[0]?.count ?? 0}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/supabase";
import { toggleFollow } from "@/app/recipes/social";

export default async function Profile({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const supabase = await db();
  const { data: p } = await supabase.from("profiles").select().eq("username", username).maybeSingle();
  if (!p) notFound();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: recipes } = await supabase.from("recipes").select("id,slug,title").eq("owner_id", p.id).order("created_at", { ascending: false }).limit(50);
  const { data: followers } = await supabase.from("follows").select("follower_id").eq("followed_id", p.id);
  const following = followers?.some((f) => f.follower_id === user?.id);
  return (
    <article className="max-w-xl space-y-3">
      {p.avatar_url && <img src={p.avatar_url} alt="" className="size-28 rounded-full object-cover" />}
      <h1 className="text-4xl">@{p.username}</h1>
      <p>{p.bio}</p>
      <p>{followers?.length ?? 0} followers · Joined {new Date(p.created_at).toLocaleDateString("en", { month: "long", year: "numeric" })}</p>
      {user?.id !== p.id && <form action={toggleFollow.bind(null, p.id)}><button>{following ? "Unfollow" : "Follow"}</button></form>}
      <h2 className="text-2xl">Recipes</h2>
      {!recipes?.length && <p>No recipes yet.</p>}
      <ul>{recipes?.map((r) => <li key={r.id}><Link className="underline" href={`/@${p.username}/${r.slug}`}>{r.title}</Link></li>)}</ul>
    </article>
  );
}

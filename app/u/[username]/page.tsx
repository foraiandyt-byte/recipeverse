import { notFound } from "next/navigation";
import { db } from "@/lib/supabase";

export default async function Profile({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const { data: p } = await (await db()).from("profiles").select().eq("username", username).maybeSingle();
  if (!p) notFound();
  return (
    <article className="max-w-xl space-y-3">
      {p.avatar_url && <img src={p.avatar_url} alt="" className="size-28 rounded-full object-cover" />}
      <h1 className="text-4xl">@{p.username}</h1>
      <p>{p.bio}</p>
      <p>Joined {new Date(p.created_at).toLocaleDateString("en", { month: "long", year: "numeric" })}</p>
    </article>
  );
}

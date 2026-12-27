import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { updateRecipe } from "../../actions";
import { RecipeForm } from "../../form";

export default async function Edit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string }> }) {
  const { id } = await params;
  const supabase = await db();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: r } = await supabase.from("recipes").select("*, ingredients(*), cooking_steps(*)").eq("id", id).eq("owner_id", user.id).maybeSingle();
  if (!r) notFound();
  const { msg } = await searchParams;
  return <div className="max-w-xl space-y-4"><h1 className="text-4xl">Edit recipe</h1>{msg && <p role="alert">{msg}</p>}<RecipeForm action={updateRecipe.bind(null, r.id)} r={r} /></div>;
}

import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { createRecipe } from "../actions";
import { RecipeForm } from "../form";

export default async function New({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  if (!(await (await db()).auth.getUser()).data.user) redirect("/login");
  const { msg } = await searchParams;
  return <div className="max-w-xl space-y-4"><h1 className="text-4xl">Create a recipe</h1>{msg && <p role="alert">{msg}</p>}<RecipeForm action={createRecipe} /></div>;
}

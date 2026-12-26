import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { createRecipe } from "../actions";

export default async function NewRecipe({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { data: { user } } = await (await db()).auth.getUser();
  if (!user) redirect("/login");
  const { msg } = await searchParams;
  return (
    <form action={createRecipe} className="max-w-xl space-y-4">
      <h1 className="text-4xl">Create a recipe</h1>
      {msg && <p role="alert">{msg}</p>}
      <label className="block">Title<input name="title" required minLength={3} maxLength={100} /></label>
      <label className="block">Description<textarea name="description" maxLength={500} /></label>
      <label className="block">Cover photo (up to 2 MB)<input type="file" name="cover" accept="image/jpeg,image/png,image/webp" /></label>
      <label className="block">Ingredients, one per line<textarea name="ingredients" rows={6} required /></label>
      <label className="block">Steps, one per line<textarea name="steps" rows={6} required /></label>
      <label className="block">Cooking time (minutes)<input type="number" name="cook_minutes" min={1} required /></label>
      <label className="block">Servings<input type="number" name="servings" min={1} max={100} required /></label>
      <label className="block">Cuisine<input name="cuisine" maxLength={40} /></label>
      <label className="block">Difficulty <select name="difficulty" className="bg-(--bg) border p-2"><option>Easy</option><option>Medium</option><option>Hard</option></select></label>
      <label className="block">Visibility <select name="visibility" className="bg-(--bg) border p-2"><option value="public">Public</option><option value="draft">Draft (only me)</option></select></label>
      <button>Save recipe</button>
    </form>
  );
}

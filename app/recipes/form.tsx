export function RecipeForm({ action, r }: { action: (f: FormData) => Promise<void>; r?: any }) {
  const text = (list?: any[], key = "name") => list?.sort((a, b) => a.position - b.position).map((x) => x[key]).join("\n");
  const sel = "bg-(--bg) border p-2";
  return (
    <form action={action} className="space-y-4">
      <label className="block">Title<input name="title" required minLength={3} maxLength={100} defaultValue={r?.title} /></label>
      <label className="block">Description<textarea name="description" maxLength={500} defaultValue={r?.description} /></label>
      <label className="block">Cover photo (up to 2 MB)<input type="file" name="cover" accept="image/jpeg,image/png,image/webp" /></label>
      <label className="block">Ingredients, one per line<textarea name="ingredients" rows={6} required defaultValue={text(r?.ingredients)} /></label>
      <label className="block">Steps, one per line<textarea name="steps" rows={6} required defaultValue={text(r?.cooking_steps, "body")} /></label>
      <label className="block">Cooking time (minutes)<input type="number" name="cook_minutes" min={1} required defaultValue={r?.cook_minutes} /></label>
      <label className="block">Servings<input type="number" name="servings" min={1} max={100} required defaultValue={r?.servings} /></label>
      <label className="block">Cuisine<input name="cuisine" maxLength={40} defaultValue={r?.cuisine} /></label>
      <label className="block">Difficulty <select name="difficulty" className={sel} defaultValue={r?.difficulty}><option>Easy</option><option>Medium</option><option>Hard</option></select></label>
      <label className="block">Visibility <select name="visibility" className={sel} defaultValue={r?.visibility === "public" || !r ? "public" : "draft"}><option value="public">Public</option><option value="draft">Draft (only me)</option></select></label>
      {r && <label className="block">What did you change?<input name="message" required maxLength={120} /></label>}
      <button>{r ? "Save new version" : "Save recipe"}</button>
    </form>
  );
}

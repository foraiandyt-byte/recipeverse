import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { saveProfile } from "../actions";

export default async function Settings({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const supabase = await db();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: p } = await supabase.from("profiles").select().eq("id", user.id).single();
  if (!p) return <p>Your profile is missing. Run the database migration, then sign up again.</p>;
  const { msg } = await searchParams;
  return (
    <form action={saveProfile} className="max-w-md space-y-4">
      <h1 className="text-4xl">Your profile</h1>
      {msg && <p role="status">{msg}</p>}
      <label className="block">Username (a–z, 0–9, _)<input name="username" defaultValue={p.username} pattern="[a-z0-9_]{3,24}" required /></label>
      <label className="block">Bio<textarea name="bio" maxLength={300} defaultValue={p.bio} /></label>
      <label className="block">Photo (up to 2 MB)<input type="file" name="avatar" accept="image/jpeg,image/png,image/webp" /></label>
      <label className="flex gap-2"><input type="checkbox" name="is_private" defaultChecked={p.is_private} />Hide my profile page</label>
      <button>Save profile</button> <Link href={`/@${p.username}`} className="ml-3 underline">View profile</Link>
    </form>
  );
}

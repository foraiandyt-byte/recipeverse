"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/supabase";

export async function signIn() {
  const origin = (await headers()).get("origin");
  const { data, error } = await (await db()).auth.signInWithOAuth({
    provider: "google", options: { redirectTo: `${origin}/auth/callback` },
  });
  if (error || !data.url) redirect("/login?error=1");
  redirect(data.url);
}

export async function signOut() {
  await (await db()).auth.signOut();
  redirect("/");
}

const Profile = z.object({
  username: z.string().regex(/^[a-z0-9_]{3,24}$/),
  bio: z.string().max(300),
  is_private: z.boolean(),
});

export async function saveProfile(form: FormData) {
  const supabase = await db();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const parsed = Profile.safeParse({
    username: form.get("username"), bio: form.get("bio"), is_private: form.has("is_private"),
  });
  if (!parsed.success) redirect("/settings?msg=Check your username and bio.");
  const update: Record<string, unknown> = { ...parsed.data };

  const file = form.get("avatar");
  if (file instanceof File && file.size > 0) {
    if (file.size > 2_000_000 || !["image/jpeg", "image/png", "image/webp"].includes(file.type))
      redirect("/settings?msg=Use a JPG, PNG or WebP under 2 MB.");
    const path = `${user.id}/avatar`;
    const bucket = supabase.storage.from("avatars");
    const { error } = await bucket.upload(path, file, { upsert: true, contentType: file.type });
    if (error) redirect("/settings?msg=The photo did not upload. Try again.");
    update.avatar_url = `${bucket.getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
  }
  const { error } = await supabase.from("profiles").update(update).eq("id", user.id);
  if (error) redirect(`/settings?msg=${error.code === "23505" ? "That username is taken." : "Profile not saved. Try again."}`);
  redirect("/settings?msg=Profile saved.");
}

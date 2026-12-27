import Link from "next/link";
import { db } from "@/lib/supabase";
import { signOut } from "./actions";
import "./globals.css";

export const metadata = { title: "Sapore Stack", description: "Stack your flavours." };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { data: { user } } = await (await db()).auth.getUser();
  return (
    <html lang="en"><body>
      <nav className="mx-auto flex max-w-5xl items-center justify-between border-b border-(--line) p-4">
        <Link href="/search">Search</Link>
        <Link href="/" className="font-serif text-2xl">sapore<span className="text-(--olive)">/</span>stack</Link>
        {user ? (
          <div className="flex items-center gap-4"><Link href="/recipes/new">Create</Link><Link href="/settings">Settings</Link><form action={signOut}><button>Sign out</button></form></div>
        ) : <Link href="/login">Sign in</Link>}
      </nav>
      <main className="mx-auto max-w-5xl p-4 py-12">{children}</main>
    </body></html>
  );
}

import { signIn } from "../actions";
export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <form action={signIn} className="max-w-sm space-y-4">
      <h1 className="text-4xl">Come into the kitchen</h1>
      {error && <p role="alert">Sign-in failed. Please try again.</p>}
      <button>Continue with Google</button>
    </form>
  );
}

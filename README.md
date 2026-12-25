# RecipeVerse (Phase 1)
1. Create a Supabase project. Run `supabase/migrations/001_init.sql` in the SQL editor.
2. Google Cloud: create an OAuth web client. Redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.
3. Supabase > Authentication: enable Google with that client ID and secret. Under URL Configuration set the Site URL and allow
   `http://localhost:3000/auth/callback`, your production `/auth/callback`, and your Netlify preview pattern
   (`https://**--<site>.netlify.app/auth/callback`).
4. Copy `.env.example` to `.env.local`, fill it in, then `npm install && npm run dev`.
5. Netlify: import the GitHub repo and add the same two variables. Pushes deploy automatically.

Check before moving on: sign in, change username, upload a photo, open /@username, sign out.

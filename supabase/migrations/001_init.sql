create table profiles(id uuid primary key references auth.users on delete cascade,
 username text not null unique check(username ~ '^[a-z0-9_]{3,24}$'), bio text not null default '' check(length(bio)<=300),
 avatar_url text, is_private boolean not null default false, role text not null default 'user' check(role in('user','admin')),
 suspended boolean not null default false, created_at timestamptz not null default now());
create table recipes(id uuid primary key default gen_random_uuid(), owner_id uuid not null references profiles on delete cascade,
 slug text not null check(slug ~ '^[a-z0-9-]{1,80}$'), title text not null, description text not null default '', cover_url text,
 prep_minutes int check(prep_minutes>=0), cook_minutes int check(cook_minutes>=0), servings int check(servings>0),
 cuisine text, difficulty text check(difficulty in('Easy','Medium','Hard')),
 visibility text not null default 'draft' check(visibility in('draft','private','public')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(owner_id,slug));
create table recipe_versions(id uuid primary key default gen_random_uuid(), recipe_id uuid not null references recipes on delete cascade,
 author_id uuid references profiles on delete set null, version text not null, message text not null, snapshot jsonb not null,
 created_at timestamptz not null default now(), unique(recipe_id,version));
create table ingredients(id uuid primary key default gen_random_uuid(), recipe_id uuid not null references recipes on delete cascade,
 position int not null, name text not null, quantity numeric, unit text, is_estimate boolean not null default false);
create table cooking_steps(id uuid primary key default gen_random_uuid(), recipe_id uuid not null references recipes on delete cascade,
 position int not null, body text not null, image_url text);
create table recipe_images(id uuid primary key default gen_random_uuid(), recipe_id uuid not null references recipes on delete cascade, url text not null, position int not null default 0);
create table recipe_playlists(id uuid primary key default gen_random_uuid(), recipe_id uuid not null references recipes on delete cascade, spotify_id text not null, unique(recipe_id,spotify_id));
create table tags(id serial primary key, name text not null unique);
create table recipe_tags(recipe_id uuid references recipes on delete cascade, tag_id int references tags on delete cascade, primary key(recipe_id,tag_id));
create table recipe_stars(user_id uuid references profiles on delete cascade, recipe_id uuid references recipes on delete cascade, created_at timestamptz default now(), primary key(user_id,recipe_id));
create table bookmarks(like recipe_stars including all, foreign key(user_id) references profiles on delete cascade, foreign key(recipe_id) references recipes on delete cascade);
create table recipe_forks(fork_id uuid primary key references recipes on delete cascade, parent_id uuid references recipes on delete set null, original_author text not null, created_at timestamptz default now());
create table comments(id uuid primary key default gen_random_uuid(), recipe_id uuid not null references recipes on delete cascade, user_id uuid not null references profiles on delete cascade, body text not null check(length(body) between 1 and 2000), created_at timestamptz default now());
create table comment_replies(id uuid primary key default gen_random_uuid(), comment_id uuid not null references comments on delete cascade, user_id uuid not null references profiles on delete cascade, body text not null check(length(body) between 1 and 2000), created_at timestamptz default now());
create table follows(follower_id uuid references profiles on delete cascade, followed_id uuid references profiles on delete cascade, primary key(follower_id,followed_id), check(follower_id<>followed_id));
create table collections(id uuid primary key default gen_random_uuid(), owner_id uuid not null references profiles on delete cascade, title text not null, description text default '', cover_url text, is_public boolean not null default false);
create table collection_recipes(collection_id uuid references collections on delete cascade, recipe_id uuid references recipes on delete cascade, position int not null default 0, primary key(collection_id,recipe_id));
create table notifications(id bigserial primary key, user_id uuid not null references profiles on delete cascade, actor_id uuid references profiles on delete cascade, kind text not null, recipe_id uuid references recipes on delete cascade, read boolean not null default false, created_at timestamptz default now());
create table activity_logs(id bigserial primary key, user_id uuid references profiles on delete cascade, action text not null, target_id uuid, created_at timestamptz default now());
create index on recipes(visibility,created_at desc);
create index on ingredients(recipe_id,position);
create index on cooking_steps(recipe_id,position);
create index on comments(recipe_id,created_at);
create index on notifications(user_id,created_at desc);

create function can_read(r uuid) returns boolean language sql stable security definer set search_path=public as
$$select exists(select 1 from recipes where id=r and (visibility='public' or owner_id=auth.uid()))$$;
create function owns(r uuid) returns boolean language sql stable security definer set search_path=public as
$$select exists(select 1 from recipes where id=r and owner_id=auth.uid())$$;

do $$ declare t text; begin
 foreach t in array array['profiles','recipes','recipe_versions','ingredients','cooking_steps','recipe_images','recipe_playlists','tags','recipe_tags','recipe_stars','bookmarks','recipe_forks','comments','comment_replies','follows','collections','collection_recipes','notifications','activity_logs']
 loop execute format('alter table %I enable row level security',t); end loop;
 foreach t in array array['ingredients','cooking_steps','recipe_images','recipe_playlists','recipe_tags']
 loop
  execute format('create policy r on %I for select using(can_read(recipe_id))',t);
  execute format('create policy w on %I for all using(owns(recipe_id)) with check(owns(recipe_id))',t);
 end loop;
end $$;

create policy r on profiles for select using(not is_private or id=auth.uid());
create policy u on profiles for update using(id=auth.uid()) with check(id=auth.uid());
revoke insert,update,delete on profiles from anon,authenticated;
grant update(username,bio,avatar_url,is_private) on profiles to authenticated;
create policy r on recipes for select using(visibility='public' or owner_id=auth.uid());
create policy w on recipes for all using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create policy r on recipe_versions for select using(can_read(recipe_id));
create policy i on recipe_versions for insert with check(owns(recipe_id) and author_id=auth.uid());
create policy r on tags for select using(true);
create policy r on recipe_stars for select using(can_read(recipe_id));
create policy i on recipe_stars for insert with check(user_id=auth.uid() and can_read(recipe_id));
create policy d on recipe_stars for delete using(user_id=auth.uid());
create policy w on bookmarks for all using(user_id=auth.uid()) with check(user_id=auth.uid() and can_read(recipe_id));
create policy r on recipe_forks for select using(can_read(fork_id));
create policy i on recipe_forks for insert with check(owns(fork_id) and can_read(parent_id));
create policy r on comments for select using(can_read(recipe_id));
create policy i on comments for insert with check(user_id=auth.uid() and can_read(recipe_id));
create policy d on comments for delete using(user_id=auth.uid());
create policy r on comment_replies for select using(exists(select 1 from comments c where c.id=comment_id));
create policy i on comment_replies for insert with check(user_id=auth.uid() and exists(select 1 from comments c where c.id=comment_id));
create policy d on comment_replies for delete using(user_id=auth.uid());
create policy r on follows for select using(true);
create policy w on follows for all using(follower_id=auth.uid()) with check(follower_id=auth.uid());
create policy r on collections for select using(is_public or owner_id=auth.uid());
create policy w on collections for all using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create policy r on collection_recipes for select using(can_read(recipe_id) and exists(select 1 from collections c where c.id=collection_id));
create policy w on collection_recipes for all using(exists(select 1 from collections c where c.id=collection_id and c.owner_id=auth.uid()))
 with check(can_read(recipe_id) and exists(select 1 from collections c where c.id=collection_id and c.owner_id=auth.uid()));
create policy r on notifications for select using(user_id=auth.uid());
create policy u on notifications for update using(user_id=auth.uid());
revoke update on notifications from anon,authenticated;
grant update(read) on notifications to authenticated;
create policy r on activity_logs for select using(user_id=auth.uid());

create function new_user() returns trigger language plpgsql security definer set search_path=public as
$$begin insert into profiles(id,username) values(new.id,'cook_'||substr(replace(new.id::text,'-',''),1,12)); return new; end$$;
create trigger on_signup after insert on auth.users for each row execute function new_user();

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('avatars','avatars',true,2000000,array['image/jpeg','image/png','image/webp']);
create policy avatar_own on storage.objects for all to authenticated
using(bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text)
with check(bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);

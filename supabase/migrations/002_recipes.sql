grant execute on function can_read(uuid), owns(uuid) to anon, authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('recipes','recipes',true,2000000,array['image/jpeg','image/png','image/webp']);
create policy recipe_photo_own on storage.objects for all to authenticated
using(bucket_id='recipes' and (storage.foldername(name))[1]=auth.uid()::text)
with check(bucket_id='recipes' and (storage.foldername(name))[1]=auth.uid()::text);

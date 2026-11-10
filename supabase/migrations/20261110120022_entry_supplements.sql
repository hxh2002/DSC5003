begin;

-- Set this to the project's exact public covers URL before accepting photo supplements.
-- Example: insert into private.supplement_storage_config values
-- (true,'https://<project-ref>.supabase.co/storage/v1/object/public/covers/');
-- Local development uses http://127.0.0.1:54321/storage/v1/object/public/covers/.
-- No client-controlled request headers or arbitrary *.supabase.co hosts are trusted.
create table private.supplement_storage_config (
 singleton boolean primary key default true check(singleton),
 covers_url text not null check(covers_url ~ '^https?://[^/?#]+/storage/v1/object/public/covers/$')
);
revoke all on private.supplement_storage_config from public,anon,authenticated;

create function private.valid_supplement_photos(photos text[],uid uuid) returns boolean
language plpgsql stable security definer set search_path='' as $$
declare base text; photo text; path text;
begin
 if photos is null or cardinality(photos)>9 then return false; end if;
 if cardinality(photos)=0 then return true; end if;
 if array_ndims(photos)<>1 or array_lower(photos,1)<>1 then return false; end if;
 select covers_url into base from private.supplement_storage_config where singleton;
 if base is null then return false; end if;
 foreach photo in array photos loop
  if photo is null or left(photo,length(base))<>base then return false; end if;
  path:=substr(photo,length(base)+1);
  if path !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp|gif)$' then return false; end if;
  -- NULL authors only arise from ON DELETE SET NULL; the photo path is retained.
  if uid is not null and split_part(path,'/',1)<>uid::text then return false; end if;
 end loop;
 return true;
end;
$$;

create table public.entry_supplements (
 id bigint generated always as identity primary key,
 entry_id bigint not null references public.entries(id) on delete cascade,
 user_id uuid references public.profiles(id) on delete set null,
 body text not null default '' check(length(body)<=3000),
 photos text[] not null default '{}',
 address text check(length(address)<=300),
 price numeric check(price>=0 and price<'Infinity'::numeric),
 hours text check(length(hours)<=200),
 tips text check(length(tips)<=1000),
 created_at timestamptz not null default now(),
 constraint entry_supplements_photos_valid check(private.valid_supplement_photos(photos,user_id)),
 constraint entry_supplements_not_empty check(
  body ~ '[^[:space:]]' or cardinality(photos)>0 or coalesce(address ~ '[^[:space:]]',false)
  or price is not null or coalesce(hours ~ '[^[:space:]]',false) or coalesce(tips ~ '[^[:space:]]',false)
 )
);

create function private.guard_supplement_update() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 -- The sole update allowed is the FK's author anonymization after profile deletion.
 if pg_trigger_depth()>1 and old.user_id is not null and new.user_id is null
  and (to_jsonb(new)-'user_id')=(to_jsonb(old)-'user_id')
  and not exists(select 1 from public.profiles where id=old.user_id) then return new; end if;
 raise exception 'published supplements are immutable' using errcode='42501';
end;
$$;
create trigger guard_supplement_update before update on public.entry_supplements
 for each row execute function private.guard_supplement_update();

alter table public.entry_supplements enable row level security;
create policy supplements_read on public.entry_supplements for select to anon,authenticated
 using(exists(select 1 from public.entries e where e.id=entry_id and e.status='published'));
create policy supplements_insert on public.entry_supplements for insert to authenticated
 with check(private.is_active() and user_id=auth.uid()
  and exists(select 1 from public.entries e where e.id=entry_id and e.status='published'));

create view public.supplement_feed with(security_invoker=true) as
 select s.*,p.display_name author_name,p.avatar_url author_avatar
 from public.entry_supplements s left join public.profiles p on p.id=s.user_id;
revoke all on public.entry_supplements,public.supplement_feed from public,anon,authenticated;
grant select on public.entry_supplements,public.supplement_feed to anon,authenticated;
grant insert(entry_id,user_id,body,photos,address,price,hours,tips) on public.entry_supplements to authenticated;
revoke all on sequence public.entry_supplements_id_seq from public,anon,authenticated;
grant usage on sequence public.entry_supplements_id_seq to authenticated;
revoke all on function private.valid_supplement_photos(text[],uuid),private.guard_supplement_update() from public,anon,authenticated;
grant execute on function private.valid_supplement_photos(text[],uuid) to authenticated;

create index supplements_entry_created on public.entry_supplements(entry_id,created_at desc,id desc);
create index supplements_user on public.entry_supplements(user_id);

-- Existing owner storage policies must not allow published photos to be overwritten/deleted.
create function private.is_supplement_photo(object_name text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.entry_supplements s,private.supplement_storage_config c
  where c.singleton and s.photos @> array[c.covers_url||object_name]);
$$;
revoke all on function private.is_supplement_photo(text) from public,anon,authenticated;
grant execute on function private.is_supplement_photo(text) to authenticated;
create policy supplement_photos_no_update on storage.objects as restrictive for update to authenticated
 using(bucket_id<>'covers' or not private.is_supplement_photo(name))
 with check(bucket_id<>'covers' or not private.is_supplement_photo(name));
create policy supplement_photos_no_delete on storage.objects as restrictive for delete to authenticated
 using(bucket_id<>'covers' or not private.is_supplement_photo(name));

commit;

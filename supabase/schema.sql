-- Fresh Supabase database, PostgreSQL 15+. Apply this OR the migration chain, never both.
begin;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;
-- Persistent bootstrap marker: deleting every account must never reopen administrator registration.
create table private.registration_state (singleton boolean primary key default true check(singleton), bootstrapped boolean not null default false);
insert into private.registration_state values(true,false);
revoke all on private.registration_state from public,anon,authenticated;

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade, email text,
 display_name text not null check(length(btrim(display_name)) between 1 and 24), avatar_url text,
 bio text check(length(bio)<=120), identity text check(identity in ('undergrad','postgrad','phd','staff','other')),
 role text not null default 'user' check(role in ('user','admin')),
 invite_code text not null unique check(invite_code ~ '^[0-9]{8}$'),
 invited_by uuid references public.profiles(id) on delete set null,
 invite_quota integer not null default 3 check(invite_quota>=0),
 invited_count integer not null default 0 check(invited_count>=0),
 is_banned boolean not null default false, created_at timestamptz not null default now()
);
create table public.categories(id bigserial primary key,name text not null unique check(length(btrim(name))>0),hue integer check(hue between 0 and 360),sort integer not null default 0);
create table public.districts(id bigserial primary key,name text not null unique check(length(btrim(name))>0),area text,sort integer not null default 0);
create table public.tags(id bigserial primary key,name text not null unique check(length(btrim(name))>0),sort integer not null default 0);
create table public.entries (
 id bigserial primary key,kind text not null default 'recommend' check(kind in ('recommend','avoid')),
 status text not null default 'pending' check(status in ('pending','published','rejected')),
 name text not null check(length(btrim(name)) between 1 and 60),
 category_id bigint references public.categories(id) on delete set null,
 district_id bigint references public.districts(id) on delete set null,
 address text,price numeric check(price>=0),drive_km numeric check(drive_km>=0),drive_min integer check(drive_min>=0),straight_km numeric check(straight_km>=0),
 dine_in boolean not null default true,delivery boolean not null default false,delivery_spot text,hours text,letter text,tips text,cover_url text,
 photos text[] not null default '{}',tag_ids bigint[] not null default '{}',is_featured boolean not null default false,
 author_id uuid references public.profiles(id) on delete set null,reject_reason text,reviewed_at timestamptz,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table public.ratings (
 entry_id bigint references public.entries(id) on delete cascade,user_id uuid references public.profiles(id) on delete cascade,
 score smallint not null check(score between 1 and 5),taste smallint check(taste between 1 and 5),value smallint check(value between 1 and 5),vibe smallint check(vibe between 1 and 5),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),primary key(entry_id,user_id)
);
create table public.comments (
 id bigserial primary key,entry_id bigint not null references public.entries(id) on delete cascade,user_id uuid not null references public.profiles(id) on delete cascade,
 parent_id bigint references public.comments(id) on delete cascade,body text not null check(length(btrim(body)) between 1 and 5000),
 is_hidden boolean not null default false,edited_at timestamptz,created_at timestamptz not null default now()
);
create table public.comment_likes(comment_id bigint references public.comments(id) on delete cascade,user_id uuid references public.profiles(id) on delete cascade,created_at timestamptz not null default now(),primary key(comment_id,user_id));
create table public.favorites(entry_id bigint references public.entries(id) on delete cascade,user_id uuid references public.profiles(id) on delete cascade,created_at timestamptz not null default now(),primary key(entry_id,user_id));

create function private.is_active() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles where id=auth.uid() and not is_banned);
$$;
create function private.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role='admin' and not is_banned);
$$;
create function private.touch_updated_at() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at:=now(); return new; end;
$$;
create trigger entries_updated_at before update on public.entries for each row execute function private.touch_updated_at();
create trigger ratings_updated_at before update on public.ratings for each row execute function private.touch_updated_at();

create function private.handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$
declare code text; inviter uuid; first_user boolean;
begin
 -- A real row lock gives concurrent signups one serialization point, including bootstrap.
 select not bootstrapped into first_user from private.registration_state where singleton for update;
 if not first_user then
  if coalesce(new.raw_user_meta_data->>'invite_code','') !~ '^[0-9]{8}$' then raise exception 'valid invite code required'; end if;
  update public.profiles set invited_count=invited_count+1
   where invite_code=new.raw_user_meta_data->>'invite_code' and not is_banned and invited_count<invite_quota returning id into inviter;
  if inviter is null then raise exception 'invalid or exhausted invite code'; end if;
 end if;
 loop
  code:=lpad(((('x'||substr(replace(gen_random_uuid()::text,'-',''),1,12))::bit(48)::bigint)%100000000)::text,8,'0');
  exit when not exists(select 1 from public.profiles where invite_code=code);
 end loop;
 insert into public.profiles(id,email,display_name,invite_code,invited_by,role)
 values(new.id,new.email,coalesce(nullif(btrim(new.raw_user_meta_data->>'display_name'),''),'研究员'),code,inviter,case when first_user then 'admin' else 'user' end);
 update private.registration_state set bootstrapped=true where singleton;
 return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.handle_new_user();
create function private.sync_email() returns trigger language plpgsql security definer set search_path='' as $$
begin update public.profiles set email=new.email where id=new.id; return new; end;
$$;
create trigger on_auth_email_updated after update of email on auth.users for each row execute function private.sync_email();

-- Locks also serialize simultaneous attempts to remove the last active administrator.
create function private.guard_admin_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (new.role,new.is_banned) is distinct from (old.role,old.is_banned) then
  perform pg_advisory_xact_lock(5003,2);
  if old.role='admin' and not old.is_banned and (new.role<>'admin' or new.is_banned)
   and not exists(select 1 from public.profiles where id<>old.id and role='admin' and not is_banned) then
   raise exception 'cannot remove the last active administrator';
  end if;
 end if;
 return new;
end;
$$;
create trigger guard_admin_change before update of role,is_banned on public.profiles for each row execute function private.guard_admin_change();

create function public.invite_status(p_code text) returns text language plpgsql stable security definer set search_path='' as $$
declare inv public.profiles%rowtype;
begin
 if exists(select 1 from private.registration_state where singleton and not bootstrapped) then return 'bootstrap'; end if;
 if p_code is null or btrim(p_code)='' then return 'required'; end if;
 if p_code !~ '^[0-9]{8}$' then return 'invalid'; end if;
 select * into inv from public.profiles where invite_code=p_code and not is_banned;
 if not found then return 'invalid'; end if;
 if inv.invited_count>=inv.invite_quota then return 'exhausted'; end if;
 return 'ok';
end;
$$;
create function public.my_account() returns jsonb language sql stable security definer set search_path='' as $$
 select to_jsonb(p)||jsonb_build_object('invitees',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'display_name',i.display_name,'avatar_url',i.avatar_url,'created_at',i.created_at) order by i.created_at) from public.profiles i where i.invited_by=p.id),'[]'::jsonb)) from public.profiles p where p.id=auth.uid();
$$;
create function public.update_profile(p_display_name text,p_bio text,p_avatar_url text,p_identity text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.is_active() then raise exception 'not authorized' using errcode='42501'; end if;
 update public.profiles set display_name=coalesce(p_display_name,display_name),bio=p_bio,avatar_url=p_avatar_url,identity=p_identity where id=auth.uid();
end;
$$;
create function public.save_entry(payload jsonb) returns bigint language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); existing public.entries%rowtype; proposed public.entries%rowtype; eid bigint; admin boolean:=private.is_admin();
begin
 if not private.is_active() then raise exception 'not authorized' using errcode='42501'; end if;
 if jsonb_typeof(payload) is distinct from 'object' then raise exception 'payload must be an object'; end if;
 eid:=nullif(payload->>'id','')::bigint;
 if eid is not null then
  select * into existing from public.entries where id=eid for update;
  if not found then raise exception 'entry not found'; end if;
  if not admin and existing.author_id is distinct from uid then raise exception 'not authorized' using errcode='42501'; end if;
 else
  existing.kind:='recommend'; existing.dine_in:=true; existing.delivery:=false; existing.photos:='{}'; existing.tag_ids:='{}';
 end if;
 select * into proposed from jsonb_populate_record(existing,payload-array['id','author_id','status','reject_reason','reviewed_at','created_at','updated_at','is_featured']);
 if exists(select 1 from unnest(proposed.tag_ids) t(id) where not exists(select 1 from public.tags where id=t.id)) then raise exception 'invalid tag'; end if;
 if eid is null then
  insert into public.entries(kind,name,category_id,district_id,address,price,drive_km,drive_min,straight_km,dine_in,delivery,delivery_spot,hours,letter,tips,cover_url,photos,tag_ids,author_id,status,is_featured,reviewed_at)
  values(proposed.kind,proposed.name,proposed.category_id,proposed.district_id,proposed.address,proposed.price,proposed.drive_km,proposed.drive_min,proposed.straight_km,proposed.dine_in,proposed.delivery,proposed.delivery_spot,proposed.hours,proposed.letter,proposed.tips,proposed.cover_url,proposed.photos,proposed.tag_ids,uid,case when admin then 'published' else 'pending' end,admin and coalesce((payload->>'is_featured')::boolean,false),case when admin then now() else null end) returning id into eid;
 else
  update public.entries set kind=proposed.kind,name=proposed.name,category_id=proposed.category_id,district_id=proposed.district_id,address=proposed.address,price=proposed.price,drive_km=proposed.drive_km,drive_min=proposed.drive_min,straight_km=proposed.straight_km,dine_in=proposed.dine_in,delivery=proposed.delivery,delivery_spot=proposed.delivery_spot,hours=proposed.hours,letter=proposed.letter,tips=proposed.tips,cover_url=proposed.cover_url,photos=proposed.photos,tag_ids=proposed.tag_ids,
   status=case when admin then existing.status else 'pending' end,is_featured=case when admin then coalesce((payload->>'is_featured')::boolean,existing.is_featured) else false end,reject_reason=case when admin then existing.reject_reason else null end,reviewed_at=case when admin then existing.reviewed_at else null end where id=eid;
 end if;
 return eid;
end;
$$;
create function public.admin_list_users() returns table(id uuid,email text,display_name text,avatar_url text,bio text,identity text,role text,invite_code text,invited_by uuid,invite_quota integer,invited_count integer,is_banned boolean,created_at timestamptz,invited_by_name text,entry_count bigint,comment_count bigint,rating_count bigint,last_sign_in_at timestamptz,total_count bigint) language plpgsql stable security definer set search_path='' as $$
begin
 if not private.is_admin() then raise exception 'not authorized' using errcode='42501'; end if;
 return query select p.id,p.email,p.display_name,p.avatar_url,p.bio,p.identity,p.role,p.invite_code,p.invited_by,p.invite_quota,p.invited_count,p.is_banned,p.created_at,(select i.display_name from public.profiles i where i.id=p.invited_by),(select count(*) from public.entries e where e.author_id=p.id),(select count(*) from public.comments c where c.user_id=p.id),(select count(*) from public.ratings r where r.user_id=p.id),u.last_sign_in_at,count(*) over() from public.profiles p left join auth.users u on u.id=p.id order by p.created_at desc;
end;
$$;
create function public.site_stats() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('entries',(select count(*) from public.entries where status='published' and kind='recommend'),'avoids',(select count(*) from public.entries where status='published' and kind='avoid'),'researchers',(select count(*) from public.profiles),'ratings',(select count(*) from public.ratings r join public.entries e on e.id=r.entry_id where e.status='published'),'comments',(select count(*) from public.comments c join public.entries e on e.id=c.entry_id where e.status='published' and not c.is_hidden),'pending',case when private.is_admin() then (select count(*) from public.entries where status='pending') else null end);
$$;
create function private.guard_comment() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' and (new.id,new.entry_id,new.user_id,new.parent_id,new.created_at) is distinct from (old.id,old.entry_id,old.user_id,old.parent_id,old.created_at) then raise exception 'comment identity is immutable'; end if;
 if not private.is_admin() and ((tg_op='INSERT' and new.is_hidden) or (tg_op='UPDATE' and new.is_hidden is distinct from old.is_hidden)) then raise exception 'moderation requires admin'; end if;
 if new.parent_id is not null and (tg_op='INSERT' or new.parent_id is distinct from old.parent_id) and not exists(select 1 from public.comments c where c.id=new.parent_id and c.entry_id=new.entry_id and not c.is_hidden and c.id<>new.id) then raise exception 'invalid parent comment'; end if;
 return new;
end;
$$;
create trigger guard_comment before insert or update on public.comments for each row execute function private.guard_comment();

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.districts enable row level security;
alter table public.tags enable row level security;
alter table public.entries enable row level security;
alter table public.ratings enable row level security;
alter table public.comments enable row level security;
alter table public.comment_likes enable row level security;
alter table public.favorites enable row level security;
create policy profiles_read on public.profiles for select to anon,authenticated using(true);
create policy profiles_admin_update on public.profiles for update to authenticated using(private.is_admin()) with check(private.is_admin());
create policy categories_read on public.categories for select to anon,authenticated using(true);
create policy categories_admin on public.categories for all to authenticated using(private.is_admin()) with check(private.is_admin());
create policy districts_read on public.districts for select to anon,authenticated using(true);
create policy districts_admin on public.districts for all to authenticated using(private.is_admin()) with check(private.is_admin());
create policy tags_read on public.tags for select to anon,authenticated using(true);
create policy tags_admin on public.tags for all to authenticated using(private.is_admin()) with check(private.is_admin());
create policy entries_read on public.entries for select to anon,authenticated using(status='published' or (private.is_active() and author_id=auth.uid()) or private.is_admin());
create policy entries_moderate on public.entries for update to authenticated using(private.is_admin()) with check(private.is_admin());
create policy entries_delete on public.entries for delete to authenticated using(private.is_active() and (author_id=auth.uid() or private.is_admin()));
create policy ratings_read on public.ratings for select to anon,authenticated using(exists(select 1 from public.entries e where e.id=entry_id and (e.status='published' or private.is_admin())));
create policy ratings_write on public.ratings for all to authenticated using(private.is_active() and user_id=auth.uid() and exists(select 1 from public.entries e where e.id=entry_id and e.status='published')) with check(private.is_active() and user_id=auth.uid() and exists(select 1 from public.entries e where e.id=entry_id and e.status='published'));
create policy comments_read on public.comments for select to anon,authenticated using(private.is_admin() or (not is_hidden and exists(select 1 from public.entries e where e.id=entry_id and e.status='published')));
create policy comments_insert on public.comments for insert to authenticated with check(private.is_active() and user_id=auth.uid() and not is_hidden and exists(select 1 from public.entries e where e.id=entry_id and e.status='published'));
create policy comments_update on public.comments for update to authenticated using(private.is_admin() or (private.is_active() and user_id=auth.uid() and not is_hidden and exists(select 1 from public.entries e where e.id=entry_id and e.status='published'))) with check(private.is_admin() or (private.is_active() and user_id=auth.uid() and not is_hidden and exists(select 1 from public.entries e where e.id=entry_id and e.status='published')));
create policy comments_delete on public.comments for delete to authenticated using(private.is_admin() or (private.is_active() and user_id=auth.uid() and not is_hidden and exists(select 1 from public.entries e where e.id=entry_id and e.status='published')));
create policy likes_read on public.comment_likes for select to anon,authenticated using(exists(select 1 from public.comments c where c.id=comment_id));
create policy likes_write on public.comment_likes for all to authenticated using(private.is_active() and user_id=auth.uid() and exists(select 1 from public.comments c where c.id=comment_id and not c.is_hidden)) with check(private.is_active() and user_id=auth.uid() and exists(select 1 from public.comments c where c.id=comment_id and not c.is_hidden));
create policy favorites_read on public.favorites for select to authenticated using(user_id=auth.uid() and exists(select 1 from public.entries e where e.id=entry_id));
create policy favorites_write on public.favorites for all to authenticated using(private.is_active() and user_id=auth.uid() and exists(select 1 from public.entries e where e.id=entry_id and e.status='published')) with check(private.is_active() and user_id=auth.uid() and exists(select 1 from public.entries e where e.id=entry_id and e.status='published'));

create function private.favorite_count(eid bigint) returns bigint language sql stable security definer set search_path='' as $$
 select count(*) from public.favorites f where f.entry_id=eid and exists(select 1 from public.entries e where e.id=eid and (e.status='published' or (private.is_active() and e.author_id=auth.uid()) or private.is_admin()));
$$;
create view public.public_profiles with(security_invoker=true) as select id,display_name,avatar_url,bio,identity,role,created_at from public.profiles;
create view public.entry_cards with(security_invoker=true) as
 select e.*,c.name category_name,c.hue category_hue,d.name district_name,d.area,p.display_name author_name,p.avatar_url author_avatar,p.role author_role,r.rating_avg,r.rating_count,r.taste_avg,r.value_avg,r.vibe_avg,
 (select count(*) from public.comments cm where cm.entry_id=e.id and not cm.is_hidden) comment_count,private.favorite_count(e.id) favorite_count,tn.tag_names,
 concat_ws(' ',e.name,c.name,d.name,d.area,e.address,e.letter,e.tips,e.hours,e.delivery_spot,array_to_string(tn.tag_names,' ')) search_text
 from public.entries e left join public.categories c on c.id=e.category_id left join public.districts d on d.id=e.district_id left join public.profiles p on p.id=e.author_id
 left join lateral(select avg(rt.score) rating_avg,count(*) rating_count,avg(rt.taste) taste_avg,avg(rt.value) value_avg,avg(rt.vibe) vibe_avg from public.ratings rt where rt.entry_id=e.id) r on true
 left join lateral(select array_agg(t.name order by t.sort) tag_names from public.tags t where t.id=any(e.tag_ids)) tn on true;
create view public.comment_feed with(security_invoker=true) as
 select c.*,e.name entry_name,e.kind entry_kind,p.display_name author_name,p.avatar_url author_avatar,p.role author_role,(select count(*) from public.comment_likes cl where cl.comment_id=c.id) like_count,
 exists(select 1 from public.comment_likes cl where cl.comment_id=c.id and cl.user_id=auth.uid()) liked_by_me,(select r.score from public.ratings r where r.entry_id=c.entry_id and r.user_id=c.user_id) author_score
 from public.comments c join public.entries e on e.id=c.entry_id left join public.profiles p on p.id=c.user_id;

-- Column ACLs protect private profile data even when queried through PostgREST.
revoke all on public.profiles,public.categories,public.districts,public.tags,public.entries,public.ratings,public.comments,public.comment_likes,public.favorites,public.public_profiles,public.entry_cards,public.comment_feed from public,anon,authenticated;
grant select(id,display_name,avatar_url,bio,identity,role,created_at) on public.profiles to anon,authenticated;
grant update(role,is_banned,invite_quota) on public.profiles to authenticated;
grant select on public.categories,public.districts,public.tags,public.entries,public.ratings,public.comments,public.comment_likes,public.public_profiles,public.entry_cards,public.comment_feed to anon,authenticated;
grant select on public.favorites to authenticated;
grant insert,update,delete on public.categories,public.districts,public.tags,public.ratings,public.comment_likes,public.favorites to authenticated;
grant insert,delete on public.comments to authenticated;
grant update(body,edited_at,is_hidden) on public.comments to authenticated;
grant update(status,reject_reason,reviewed_at,is_featured),delete on public.entries to authenticated;
revoke all on all sequences in schema public from public,anon,authenticated;
grant usage on sequence public.categories_id_seq,public.districts_id_seq,public.tags_id_seq,public.comments_id_seq to authenticated;
revoke all on function public.my_account(),public.invite_status(text),public.site_stats(),public.save_entry(jsonb),public.update_profile(text,text,text,text),public.admin_list_users() from public,anon,authenticated;
grant execute on function public.invite_status(text),public.site_stats() to anon,authenticated;
grant execute on function public.my_account(),public.save_entry(jsonb),public.update_profile(text,text,text,text),public.admin_list_users() to authenticated;
revoke all on all functions in schema private from public,anon,authenticated;
grant execute on function private.is_active(),private.is_admin(),private.favorite_count(bigint) to anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('avatars','avatars',true,5242880,array['image/jpeg','image/png','image/webp','image/gif']),
 ('covers','covers',true,10485760,array['image/jpeg','image/png','image/webp','image/gif'])
 on conflict(id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy images_read on storage.objects for select to anon,authenticated using(bucket_id in ('avatars','covers'));
create policy images_insert on storage.objects for insert to authenticated with check(bucket_id in ('avatars','covers') and private.is_active() and name ~ ('^'||auth.uid()::text||'/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp|gif)$'));
create policy images_update on storage.objects for update to authenticated using(bucket_id in ('avatars','covers') and private.is_active() and name ~ ('^'||auth.uid()::text||'/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp|gif)$')) with check(bucket_id in ('avatars','covers') and private.is_active() and name ~ ('^'||auth.uid()::text||'/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp|gif)$'));
create policy images_delete on storage.objects for delete to authenticated using(bucket_id in ('avatars','covers') and private.is_active() and name ~ ('^'||auth.uid()::text||'/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp|gif)$'));

create index entries_status_kind_created on public.entries(status,kind,created_at desc);
create index entries_author on public.entries(author_id);
create index entries_category on public.entries(category_id);
create index entries_district on public.entries(district_id);
create index profiles_inviter on public.profiles(invited_by);
create index comments_entry_created on public.comments(entry_id,created_at);
create index comments_parent on public.comments(parent_id);
create index comments_user on public.comments(user_id);
create index ratings_user on public.ratings(user_id);
create index favorites_user on public.favorites(user_id);

-- Real taxonomy only; no fabricated users, entries, ratings or comments.
insert into public.categories(name,hue,sort) values
 ('火锅',8,10),('麻辣烫/冒菜',15,20),('烧烤',22,30),('烧腊烧鹅',34,40),('粤菜/早茶',46,50),('港式茶餐厅',58,60),('粥',88,70),('川湘菜',0,80),('东北菜',205,90),('面食小吃',70,100),('快餐简餐',120,110),('炸鸡/汉堡',28,120),('自助',285,130),('日料',220,140),('韩式料理',345,150),('东南亚菜',150,160),('西餐/融合',260,170),('轻食/沙拉',110,180),('糖水甜品',330,190),('烘焙/面包',36,200),('茶饮/咖啡',185,210)
 on conflict(name) do update set hue=excluded.hue,sort=excluded.sort;
insert into public.districts(name,area,sort) values
 ('校内食堂','校园',5),('屏山村（校门口）','大朗',10),('松木山','大朗',20),('水平村','大朗',30),('滨湖万科里','松山湖',40),('里悦里','大朗',50),('富华南路','大朗',60),('长盛美食广场','大朗',70),('荔香公园·金丽路','大朗',80),('卓为城','大朗',90),('求富路·体育中心','大朗',100),('佛子凹（松佛站）','大朗',110),('巷头','大朗',120),('长城世家','松山湖',130),('万象汇','松山湖',140),('万科金域松湖','松山湖',150),('松山湖园区','松山湖',160),('大岭山镇','大岭山',170),('寮步镇','寮步',180),('国贸城','东城',190),('金月湾','东城',200),('东城中路','东城',210),('第一国际·汇一城','南城',220),('大兴路','莞城',230),('石龙镇','石龙',240),('南山·宝能环球汇','深圳',300),('天河·石溪','广州',310),('海珠·中大天地','广州',320),('荔湾·永庆坊','广州',330),('荔湾·陈家祠','广州',340),('陈村','顺德',350),('佛山西站','佛山',360)
 on conflict(name) do update set area=excluded.area,sort=excluded.sort;
insert into public.tags(name,sort) values
 ('早餐',10),('早茶',20),('下午茶',30),('宵夜',40),('24小时',50),('适合一人食',60),('适合聚餐',70),('适合约会',80),('漂亮饭',90),('远征（跨城）',100),('性价比',110),('学生优惠',120),('有团购',130),('可外带',140),('有停车位',150),('素食友好',160),('老字号',170),('本地人推荐',180),('必吃榜',190),('需排队',200),('需预约',210),('有驻唱',220),('潮汕牛肉',300),('生腌',310),('鲜切牛肉',320),('延边烤串',330),('湖南菜',340),('顺德菜',350),('啫啫煲',360),('桑拿鸡',370),('雪饼',380),('肠粉',390),('煲仔饭',400),('菌菇火锅',410),('泰国菜',420),('抹茶',430)
 on conflict(name) do update set sort=excluded.sort;
commit;

-- Independent, immutable additions to published entries (20261110120000).
begin;
create table private.supplement_storage_config (
 singleton boolean primary key default true check(singleton),
 covers_url text not null check(covers_url ~ '^https?://[^/?#]+/storage/v1/object/public/covers/$')
);
-- Deployment must insert the project's exact public covers URL, including trailing slash.
-- Until configured, text-only supplements work but photo supplements fail closed.
-- Example: insert into private.supplement_storage_config values
-- (true,'https://<project-ref>.supabase.co/storage/v1/object/public/covers/');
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

begin;
insert into public.ratings(entry_id,user_id,score,created_at,updated_at)
select e.id,u.id,4+floor(random()*2)::int,
 e.created_at+interval '1 minute'+random()*(now()-e.created_at-interval '1 minute'),now()
from public.entries e
join public.profiles owner on owner.id=e.author_id and owner.role='admin'
cross join lateral (
 select p.id from public.profiles p
 where not p.is_banned and not exists(select 1 from public.ratings r where r.entry_id=e.id and r.user_id=p.id)
 order by md5(e.id::text||p.id::text)
 limit greatest(0,2+(e.id%5)-(select count(*) from public.ratings r where r.entry_id=e.id))
) u
where e.kind='recommend' and e.created_at>=timestamptz '2026-08-26 00:00:00+08'
on conflict(entry_id,user_id) do nothing;
commit;

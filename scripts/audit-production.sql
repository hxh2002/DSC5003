\pset format unaligned
\pset tuples_only on
\pset fieldsep '\t'
select 'COUNTS', (select count(*) from public.entries), (select count(*) from public.comments), (select count(*) from public.ratings);
select 'ENTRY', e.id, e.name, coalesce(c.name,''), coalesce(p.role,''), coalesce(e.tag_ids::text,''), coalesce(e.letter,''), coalesce(e.tips,''), e.created_at from public.entries e left join public.categories c on c.id=e.category_id left join public.profiles p on p.id=e.author_id order by e.id;
select 'COMMENT', c.id, c.entry_id, coalesce(p.role,''), c.body, c.created_at from public.comments c left join public.profiles p on p.id=c.user_id order by c.id;
select 'RATING_COUNTS', r.entry_id, count(*), round(avg(r.score)::numeric,2) from public.ratings r group by r.entry_id order by r.entry_id;

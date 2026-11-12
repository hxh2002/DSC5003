select 'counts' section, jsonb_build_object('entries',(select count(*) from public.entries),'comments',(select count(*) from public.comments),'ratings',(select count(*) from public.ratings)) data
union all
select 'entry', jsonb_build_object('id',e.id,'name',e.name,'category',c.name,'role',p.role,'tag_ids',e.tag_ids,'letter',e.letter,'tips',e.tips,'created_at',e.created_at) from public.entries e left join public.categories c on c.id=e.category_id left join public.profiles p on p.id=e.author_id
union all
select 'comment', jsonb_build_object('id',c.id,'entry_id',c.entry_id,'role',p.role,'body',c.body,'created_at',c.created_at) from public.comments c left join public.profiles p on p.id=c.user_id
union all
select 'ratings', jsonb_build_object('entry_id',r.entry_id,'count',count(*),'average',round(avg(r.score)::numeric,2)) from public.ratings r group by r.entry_id;

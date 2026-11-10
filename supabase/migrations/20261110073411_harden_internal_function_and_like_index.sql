revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
create index if not exists comment_likes_user_idx on public.comment_likes(user_id);

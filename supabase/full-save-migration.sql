-- =========================================================
-- 完整存档同步 · 短迁移 SQL
-- 只做三件事：
--   1. 给 players 加 save_data / save_updated_at
--   2. 重建 sync_player（7 参数，带 p_save）
--   3. 新增 get_save（登录后拉完整存档）
-- 不动 admin_players / register_player / login_player
-- 在 Supabase SQL Editor 里整段执行
-- =========================================================

alter table public.players add column if not exists save_data jsonb;
alter table public.players add column if not exists save_updated_at timestamptz;

drop function if exists public.sync_player(text, text, bigint, int, int, int);

create or replace function public.sync_player(
  p_username text,
  p_hash text,
  p_credits bigint,
  p_raids int,
  p_extracts int,
  p_kills int,
  p_save jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v players;
begin
  select * into v from players where username_lower = lower(btrim(coalesce(p_username, '')));
  if not found then
    return jsonb_build_object('ok', false, 'msg', '账号不存在');
  end if;
  if v.password_hash <> p_hash then
    return jsonb_build_object('ok', false, 'msg', '账号校验失败');
  end if;
  update players
  set credits = greatest(0, least(2199000000, coalesce(p_credits, 0))),
      raids = greatest(0, coalesce(p_raids, 0)),
      extracts = greatest(0, coalesce(p_extracts, 0)),
      kills = greatest(0, coalesce(p_kills, 0)),
      save_data = case when p_save is null then save_data else p_save end,
      save_updated_at = case when p_save is null then save_updated_at else now() end,
      last_login = now()
  where id = v.id
  returning * into v;
  return jsonb_build_object('ok', true, 'profile', jsonb_build_object(
    'username', v.username, 'credits', v.credits, 'raids', v.raids,
    'extracts', v.extracts, 'kills', v.kills,
    'created_at', v.created_at, 'last_login', v.last_login,
    'save_data', v.save_data, 'save_updated_at', v.save_updated_at
  ));
end;
$$;

create or replace function public.get_save(p_username text, p_hash text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v players;
begin
  select * into v from players where username_lower = lower(btrim(coalesce(p_username, '')));
  if not found then
    return jsonb_build_object('ok', false, 'msg', '账号不存在');
  end if;
  if v.password_hash <> p_hash then
    return jsonb_build_object('ok', false, 'msg', '账号校验失败');
  end if;
  return jsonb_build_object(
    'ok', true,
    'save_data', v.save_data,
    'save_updated_at', v.save_updated_at
  );
end;
$$;

revoke all on function public.sync_player(text, text, bigint, int, int, int, jsonb) from public;
revoke all on function public.get_save(text, text) from public;

grant execute on function public.sync_player(text, text, bigint, int, int, int, jsonb) to anon, authenticated;
grant execute on function public.get_save(text, text) to anon, authenticated;

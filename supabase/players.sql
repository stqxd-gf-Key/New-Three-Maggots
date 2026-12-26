-- =========================================================
-- 三条蛆行动 · 玩家信息表（独立版）
-- 在 Supabase Dashboard → SQL Editor 里整段执行
-- 包含：players 表、app_secrets 表、所有玩家相关函数
-- =========================================================

create extension if not exists pgcrypto;

-- ---------- 玩家表 ----------
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  username_lower text generated always as (lower(username)) stored,
  password_hash text not null,
  credits bigint not null default 990000,
  raids int not null default 0,
  extracts int not null default 0,
  kills int not null default 0,
  save_data jsonb,
  save_updated_at timestamptz,
  created_at timestamptz not null default now(),
  last_login timestamptz
);

alter table public.players add column if not exists save_data jsonb;
alter table public.players add column if not exists save_updated_at timestamptz;

create unique index if not exists players_username_lower_key
  on public.players (username_lower);

alter table public.players enable row level security;
revoke all on public.players from anon, authenticated;

-- ---------- 管理员密钥表 ----------
create table if not exists public.app_secrets (
  name text primary key,
  value text not null
);

alter table public.app_secrets enable row level security;
revoke all on public.app_secrets from anon, authenticated;

insert into public.app_secrets (name, value)
values ('admin_key', '11Key')
on conflict (name) do nothing;

-- ---------- 序列化函数 ----------
create or replace function public.player_json(p_row public.players)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'username', p_row.username,
    'credits', p_row.credits,
    'raids', p_row.raids,
    'extracts', p_row.extracts,
    'kills', p_row.kills,
    'created_at', p_row.created_at,
    'last_login', p_row.last_login
  );
$$;

create or replace function public.self_json(p_row public.players)
returns jsonb
language sql
stable
as $$
  select player_json(p_row) || jsonb_build_object(
    'save_data', p_row.save_data,
    'save_updated_at', p_row.save_updated_at
  );
$$;

-- ---------- 注册 ----------
create or replace function public.register_player(p_username text, p_hash text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text := btrim(coalesce(p_username, ''));
  v players;
begin
  if length(v_username) < 2 or length(v_username) > 16 then
    return jsonb_build_object('ok', false, 'msg', '账号需 2–16 位');
  end if;
  if p_hash is null or length(p_hash) <> 64 then
    return jsonb_build_object('ok', false, 'msg', '密码哈希格式错误');
  end if;
  if exists (select 1 from players where username_lower = lower(v_username)) then
    return jsonb_build_object('ok', false, 'msg', '这个账号已经注册过了');
  end if;
  insert into players (username, password_hash)
  values (v_username, p_hash)
  returning * into v;
  return jsonb_build_object('ok', true, 'profile', self_json(v));
end;
$$;

-- ---------- 登录 ----------
create or replace function public.login_player(p_username text, p_hash text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text := btrim(coalesce(p_username, ''));
  v players;
begin
  select * into v from players where username_lower = lower(v_username);
  if not found then
    return jsonb_build_object('ok', false, 'msg', '账号不存在');
  end if;
  if v.password_hash <> p_hash then
    return jsonb_build_object('ok', false, 'msg', '密码错误');
  end if;
  update players set last_login = now() where id = v.id returning * into v;
  return jsonb_build_object('ok', true, 'profile', self_json(v));
end;
$$;

-- ---------- 同步存档 ----------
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
  v_username text := btrim(coalesce(p_username, ''));
  v players;
begin
  select * into v from players where username_lower = lower(v_username);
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
  return jsonb_build_object('ok', true, 'profile', self_json(v));
end;
$$;

-- ---------- 读取存档 ----------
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

-- ---------- 管理员查看所有玩家 ----------
create or replace function public.admin_players(p_key text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from app_secrets where name = 'admin_key' and value = p_key
  ) then
    return jsonb_build_object('ok', false, 'msg', '管理员代码错误');
  end if;
  return jsonb_build_object(
    'ok', true,
    'players', coalesce((
      select jsonb_agg(player_json(p) order by p.created_at desc)
      from players p
    ), '[]'::jsonb)
  );
end;
$$;

-- ---------- 权限 ----------
revoke all on function public.register_player(text, text) from public;
revoke all on function public.login_player(text, text) from public;
revoke all on function public.sync_player(text, text, bigint, int, int, int, jsonb) from public;
revoke all on function public.get_save(text, text) from public;
revoke all on function public.admin_players(text) from public;

grant execute on function public.register_player(text, text) to anon, authenticated;
grant execute on function public.login_player(text, text) to anon, authenticated;
grant execute on function public.sync_player(text, text, bigint, int, int, int, jsonb) to anon, authenticated;
grant execute on function public.get_save(text, text) to anon, authenticated;
grant execute on function public.admin_players(text) to anon, authenticated;

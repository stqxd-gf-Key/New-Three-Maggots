-- =========================================================
-- 三条蛆行动 · 全新建库脚本（唯一需要执行的文件）
-- 新项目第一次使用就跑这一个
-- 管理员代码：11Key
-- 改管理员代码：
--   update public.app_secrets set value='新代码' where name='admin_key';
-- =========================================================

-- ---------- 1. 清理（新库可跳过，重复执行也安全） ----------
drop function if exists public.match_enqueue(text, text, int, int, boolean, text) cascade;
drop function if exists public.match_status(text) cascade;
drop function if exists public.match_cancel(text) cascade;
drop function if exists public.cleanup_match() cascade;
drop function if exists public.create_room(text, text, int, int, boolean, bigint, text) cascade;
drop function if exists public.join_room(text, text, text, text) cascade;
drop function if exists public.sync_room_player(text, text, real, real, real, int, boolean, bigint, int, boolean) cascade;
drop function if exists public.start_room(text, text) cascade;
drop function if exists public.leave_room(text, text) cascade;
drop function if exists public.cleanup_rooms() cascade;
drop function if exists public.register_player(text, text) cascade;
drop function if exists public.login_player(text, text) cascade;
drop function if exists public.sync_player(text, text, bigint, int, int, int, jsonb) cascade;
drop function if exists public.sync_player(text, text, bigint, int, int, int) cascade;
drop function if exists public.get_save(text, text) cascade;
drop function if exists public.admin_players(text) cascade;
drop function if exists public.player_json(public.players) cascade;
drop function if exists public.self_json(public.players) cascade;

drop table if exists public.room_players cascade;
drop table if exists public.rooms cascade;
drop table if exists public.match_queue cascade;
drop table if exists public.players cascade;
drop table if exists public.app_secrets cascade;

create extension if not exists pgcrypto;

-- ---------- 2. 账号 ----------
create table public.players (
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

create unique index players_username_lower_key on public.players (username_lower);

create table public.app_secrets (
  name text primary key,
  value text not null
);

insert into public.app_secrets (name, value) values ('admin_key', '11Key');

alter table public.players enable row level security;
alter table public.app_secrets enable row level security;
revoke all on public.players from anon, authenticated;
revoke all on public.app_secrets from anon, authenticated;

-- ---------- 3. 房间 / 匹配表 ----------
create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  host_name text not null,
  host_hash text not null default '',
  map_index int not null default 0,
  difficulty int not null default 0,
  knife_mode boolean not null default false,
  seed bigint not null default 0,
  status text not null default 'lobby',
  max_players int not null default 4,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '3 hours'
);

create index rooms_code_idx on public.rooms (code);

create table public.room_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  username text not null,
  worm_id text not null default 'green',
  is_host boolean not null default false,
  alive boolean not null default true,
  hp int not null default 130,
  x real not null default 0,
  y real not null default 0,
  aim real not null default 0,
  loot bigint not null default 0,
  kills int not null default 0,
  extracted boolean not null default false,
  last_seen timestamptz not null default now(),
  joined_at timestamptz not null default now()
);

create unique index room_players_unique on public.room_players (room_id, username);
create index room_players_room_idx on public.room_players (room_id);

create table public.match_queue (
  username text primary key,
  map_index int not null default 0,
  difficulty int not null default 0,
  knife_mode boolean not null default false,
  worm_id text not null default 'green',
  room_code text,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);

alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.match_queue enable row level security;

create policy rooms_rw on public.rooms
  for all to anon, authenticated using (true) with check (true);
create policy room_players_rw on public.room_players
  for all to anon, authenticated using (true) with check (true);
create policy match_queue_rw on public.match_queue
  for all to anon, authenticated using (true) with check (true);

grant select, insert, update, delete on public.rooms to anon, authenticated;
grant select, insert, update, delete on public.room_players to anon, authenticated;
grant select, insert, update, delete on public.match_queue to anon, authenticated;

-- ---------- 4. 账号函数 ----------
create or replace function public.player_json(p_row public.players)
returns jsonb language sql stable as $fn$
  select jsonb_build_object(
    'username', p_row.username, 'credits', p_row.credits, 'raids', p_row.raids,
    'extracts', p_row.extracts, 'kills', p_row.kills,
    'created_at', p_row.created_at, 'last_login', p_row.last_login
  );
$fn$;

create or replace function public.self_json(p_row public.players)
returns jsonb language sql stable as $fn$
  select player_json(p_row) || jsonb_build_object(
    'save_data', p_row.save_data, 'save_updated_at', p_row.save_updated_at
  );
$fn$;

create or replace function public.register_player(p_username text, p_hash text)
returns jsonb language plpgsql security definer set search_path = public as $fn$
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
  insert into players (username, password_hash) values (v_username, p_hash) returning * into v;
  return jsonb_build_object('ok', true, 'profile', self_json(v));
end;
$fn$;

create or replace function public.login_player(p_username text, p_hash text)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare
  v players;
begin
  select * into v from players where username_lower = lower(btrim(coalesce(p_username, '')));
  if not found then
    return jsonb_build_object('ok', false, 'msg', '账号不存在');
  end if;
  if v.password_hash <> p_hash then
    return jsonb_build_object('ok', false, 'msg', '密码错误');
  end if;
  update players set last_login = now() where id = v.id returning * into v;
  return jsonb_build_object('ok', true, 'profile', self_json(v));
end;
$fn$;

create or replace function public.sync_player(
  p_username text, p_hash text, p_credits bigint,
  p_raids int, p_extracts int, p_kills int, p_save jsonb
)
returns jsonb language plpgsql security definer set search_path = public as $fn$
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
         save_data = coalesce(p_save, save_data),
         save_updated_at = case when p_save is null then save_updated_at else now() end,
         last_login = now()
   where id = v.id
  returning * into v;
  return jsonb_build_object('ok', true, 'profile', self_json(v));
end;
$fn$;

create or replace function public.get_save(p_username text, p_hash text)
returns jsonb language plpgsql security definer set search_path = public as $fn$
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
  return jsonb_build_object('ok', true, 'save_data', v.save_data, 'save_updated_at', v.save_updated_at);
end;
$fn$;

create or replace function public.admin_players(p_key text)
returns jsonb language plpgsql security definer set search_path = public as $fn$
begin
  if not exists (select 1 from app_secrets where name = 'admin_key' and value = p_key) then
    return jsonb_build_object('ok', false, 'msg', '管理员代码错误');
  end if;
  return jsonb_build_object('ok', true, 'players', coalesce((
    select jsonb_agg(player_json(p) order by p.created_at desc) from players p
  ), '[]'::jsonb));
end;
$fn$;

-- ---------- 5. 房间函数 ----------
create or replace function public.create_room(
  p_username text, p_hash text, p_map int, p_diff int,
  p_knife boolean, p_seed bigint, p_worm text
)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare
  v_code text;
  v_room rooms;
  v_try int := 0;
begin
  loop
    v_code := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 4));
    exit when not exists (select 1 from rooms where code = v_code and status <> 'closed');
    v_try := v_try + 1;
    if v_try > 40 then
      return jsonb_build_object('ok', false, 'msg', '房间码生成失败，请重试');
    end if;
  end loop;

  insert into rooms (code, host_name, host_hash, map_index, difficulty, knife_mode, seed, status)
  values (v_code, btrim(p_username), coalesce(p_hash, ''), coalesce(p_map, 0), coalesce(p_diff, 0),
          coalesce(p_knife, false), coalesce(p_seed, 0), 'lobby')
  returning * into v_room;

  insert into room_players (room_id, username, worm_id, is_host)
  values (v_room.id, btrim(p_username), coalesce(nullif(p_worm, ''), 'green'), true);

  return jsonb_build_object('ok', true, 'room_id', v_room.id, 'code', v_room.code, 'seed', v_room.seed);
end;
$fn$;

create or replace function public.join_room(p_code text, p_username text, p_hash text, p_worm text)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare
  v_room rooms;
  v_count int;
begin
  select * into v_room from rooms where code = upper(btrim(coalesce(p_code, '')));
  if not found then
    return jsonb_build_object('ok', false, 'msg', '房间不存在');
  end if;
  if v_room.status = 'closed' then
    return jsonb_build_object('ok', false, 'msg', '房间已关闭');
  end if;

  select count(*) into v_count from room_players where room_id = v_room.id;
  if v_count >= v_room.max_players
     and not exists (select 1 from room_players where room_id = v_room.id and username = btrim(p_username)) then
    return jsonb_build_object('ok', false, 'msg', '房间已满');
  end if;

  insert into room_players (room_id, username, worm_id, is_host)
  values (v_room.id, btrim(p_username), coalesce(nullif(p_worm, ''), 'yellow'), false)
  on conflict (room_id, username) do update
    set worm_id = excluded.worm_id, last_seen = now(), extracted = false;

  update rooms set updated_at = now() where id = v_room.id;

  return jsonb_build_object('ok', true, 'room_id', v_room.id, 'code', v_room.code,
    'seed', v_room.seed, 'map_index', v_room.map_index,
    'difficulty', v_room.difficulty, 'knife_mode', v_room.knife_mode);
end;
$fn$;

create or replace function public.sync_room_player(
  p_code text, p_username text, p_x real, p_y real, p_aim real,
  p_hp int, p_alive boolean, p_loot bigint, p_kills int, p_extracted boolean
)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare
  v_room rooms;
begin
  select * into v_room from rooms where code = upper(btrim(coalesce(p_code, '')));
  if not found then
    return jsonb_build_object('ok', false, 'msg', '房间不存在');
  end if;
  update room_players
     set x = coalesce(p_x, x), y = coalesce(p_y, y), aim = coalesce(p_aim, aim),
         hp = coalesce(p_hp, hp), alive = coalesce(p_alive, alive),
         loot = coalesce(p_loot, loot), kills = coalesce(p_kills, kills),
         extracted = coalesce(p_extracted, extracted), last_seen = now()
   where room_id = v_room.id and username = btrim(p_username);
  update rooms set updated_at = now() where id = v_room.id;
  return jsonb_build_object('ok', true);
end;
$fn$;

create or replace function public.start_room(p_code text, p_host_hash text)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare
  v_room rooms;
begin
  select * into v_room from rooms where code = upper(btrim(coalesce(p_code, '')));
  if not found then
    return jsonb_build_object('ok', false, 'msg', '房间不存在');
  end if;
  if coalesce(v_room.host_hash, '') <> '' and v_room.host_hash <> p_host_hash then
    return jsonb_build_object('ok', false, 'msg', '只有房主可以开始');
  end if;
  update rooms set status = 'raid', updated_at = now() where id = v_room.id;
  return jsonb_build_object('ok', true);
end;
$fn$;

create or replace function public.leave_room(p_code text, p_username text)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare
  v_room rooms;
  v_left int;
begin
  select * into v_room from rooms where code = upper(btrim(coalesce(p_code, '')));
  if not found then
    return jsonb_build_object('ok', true);
  end if;
  delete from room_players where room_id = v_room.id and username = btrim(p_username);
  select count(*) into v_left from room_players where room_id = v_room.id;
  if v_left = 0 then
    update rooms set status = 'closed', updated_at = now() where id = v_room.id;
  end if;
  return jsonb_build_object('ok', true);
end;
$fn$;

create or replace function public.cleanup_rooms()
returns void language sql security definer set search_path = public as $fn$
  delete from rooms where expires_at < now() or updated_at < now() - interval '2 hours';
$fn$;

-- ---------- 6. 匹配函数 ----------
create or replace function public.cleanup_match()
returns void language sql security definer set search_path = public as $fn$
  delete from match_queue where last_seen < now() - interval '60 seconds';
$fn$;

create or replace function public.match_enqueue(
  p_username text, p_hash text, p_map int, p_diff int, p_knife boolean, p_worm text
)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare
  v_user text := btrim(coalesce(p_username, ''));
  v_seed bigint;
  v_group jsonb;
  v_size int;
  v_host text;
  v_room rooms;
  v_code text;
  v_try int := 0;
  v_idx int;
begin
  if v_user = '' then
    return jsonb_build_object('ok', false, 'msg', '需要登录账号');
  end if;

  perform cleanup_match();
  perform cleanup_rooms();

  select code into v_code from rooms
   where status = 'lobby' and updated_at > now() - interval '2 hours'
     and exists (select 1 from room_players rp where rp.room_id = rooms.id and rp.username = v_user)
   limit 1;
  if v_code is not null then
    return jsonb_build_object('ok', true, 'matched', true, 'code', v_code);
  end if;

  insert into match_queue (username, map_index, difficulty, knife_mode, worm_id)
  values (v_user, coalesce(p_map, 0), coalesce(p_diff, 0), coalesce(p_knife, false),
          coalesce(nullif(p_worm, ''), 'green'))
  on conflict (username) do update
    set map_index = excluded.map_index, difficulty = excluded.difficulty,
        knife_mode = excluded.knife_mode, worm_id = excluded.worm_id,
        room_code = null, last_seen = now();

  select jsonb_agg(jsonb_build_object('username', username, 'worm', worm_id) order by created_at)
    into v_group from match_queue
   where room_code is null and username <> v_user
     and map_index = coalesce(p_map, 0)
     and difficulty = coalesce(p_diff, 0)
     and knife_mode = coalesce(p_knife, false)
     and last_seen > now() - interval '12 seconds';

  v_size := coalesce(jsonb_array_length(v_group), 0);
  if v_size = 0 then
    return jsonb_build_object('ok', true, 'matched', false, 'msg', '正在匹配…');
  end if;

  v_host := v_group -> 0 ->> 'username';
  v_seed := (floor(random() * 2000000000))::bigint;

  loop
    v_code := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 4));
    exit when not exists (select 1 from rooms where code = v_code and status <> 'closed');
    v_try := v_try + 1;
    if v_try > 40 then
      return jsonb_build_object('ok', false, 'msg', '匹配失败，请重试');
    end if;
  end loop;

  insert into rooms (code, host_name, host_hash, map_index, difficulty, knife_mode, seed, status)
  values (v_code, v_host, '', coalesce(p_map, 0), coalesce(p_diff, 0),
          coalesce(p_knife, false), v_seed, 'lobby')
  returning * into v_room;

  insert into room_players (room_id, username, worm_id, is_host)
  values (v_room.id, v_host, coalesce(v_group -> 0 ->> 'worm', 'green'), true)
  on conflict (room_id, username) do nothing;

  for v_idx in 1 .. v_size - 1 loop
    insert into room_players (room_id, username, worm_id, is_host)
    values (v_room.id, v_group -> v_idx ->> 'username', coalesce(v_group -> v_idx ->> 'worm', 'yellow'), false)
    on conflict (room_id, username) do nothing;
    update match_queue set room_code = v_code, last_seen = now()
     where username = v_group -> v_idx ->> 'username';
  end loop;

  insert into room_players (room_id, username, worm_id, is_host)
  values (v_room.id, v_user, coalesce(nullif(p_worm, ''), 'purple'), false)
  on conflict (room_id, username) do nothing;

  update match_queue set room_code = v_code, last_seen = now() where username = v_user;

  return jsonb_build_object('ok', true, 'matched', true, 'code', v_code,
    'seed', v_seed, 'players', v_size + 1);
end;
$fn$;

create or replace function public.match_status(p_username text)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare
  v_user text := btrim(coalesce(p_username, ''));
  v_row match_queue;
  v_room rooms;
  v_wait int;
begin
  perform cleanup_match();
  select * into v_row from match_queue where username = v_user;
  if not found then
    return jsonb_build_object('ok', true, 'state', 'idle');
  end if;
  if v_row.room_code is not null then
    select * into v_room from rooms where code = v_row.room_code;
    if found then
      return jsonb_build_object('ok', true, 'state', 'matched', 'code', v_room.code,
        'seed', v_room.seed, 'map_index', v_room.map_index,
        'difficulty', v_room.difficulty, 'knife_mode', v_room.knife_mode,
        'players', (select count(*) from room_players where room_id = v_room.id));
    end if;
  end if;
  select count(*) into v_wait from match_queue
   where room_code is null and last_seen > now() - interval '12 seconds';
  return jsonb_build_object('ok', true, 'state', 'waiting', 'waiting', v_wait,
    'seconds', floor(extract(epoch from (now() - v_row.created_at)))::int);
end;
$fn$;

create or replace function public.match_cancel(p_username text)
returns jsonb language plpgsql security definer set search_path = public as $fn$
begin
  delete from match_queue where username = btrim(coalesce(p_username, ''));
  return jsonb_build_object('ok', true);
end;
$fn$;

-- ---------- 7. 授权 ----------
revoke all on function public.register_player(text, text) from public;
revoke all on function public.login_player(text, text) from public;
revoke all on function public.sync_player(text, text, bigint, int, int, int, jsonb) from public;
revoke all on function public.get_save(text, text) from public;
revoke all on function public.admin_players(text) from public;
revoke all on function public.create_room(text, text, int, int, boolean, bigint, text) from public;
revoke all on function public.join_room(text, text, text, text) from public;
revoke all on function public.sync_room_player(text, text, real, real, real, int, boolean, bigint, int, boolean) from public;
revoke all on function public.start_room(text, text) from public;
revoke all on function public.leave_room(text, text) from public;
revoke all on function public.cleanup_rooms() from public;
revoke all on function public.match_enqueue(text, text, int, int, boolean, text) from public;
revoke all on function public.match_status(text) from public;
revoke all on function public.match_cancel(text) from public;
revoke all on function public.cleanup_match() from public;

grant execute on function public.register_player(text, text) to anon, authenticated;
grant execute on function public.login_player(text, text) to anon, authenticated;
grant execute on function public.sync_player(text, text, bigint, int, int, int, jsonb) to anon, authenticated;
grant execute on function public.get_save(text, text) to anon, authenticated;
grant execute on function public.admin_players(text) to anon, authenticated;
grant execute on function public.create_room(text, text, int, int, boolean, bigint, text) to anon, authenticated;
grant execute on function public.join_room(text, text, text, text) to anon, authenticated;
grant execute on function public.sync_room_player(text, text, real, real, real, int, boolean, bigint, int, boolean) to anon, authenticated;
grant execute on function public.start_room(text, text) to anon, authenticated;
grant execute on function public.leave_room(text, text) to anon, authenticated;
grant execute on function public.cleanup_rooms() to anon, authenticated;
grant execute on function public.match_enqueue(text, text, int, int, boolean, text) to anon, authenticated;
grant execute on function public.match_status(text) to anon, authenticated;
grant execute on function public.match_cancel(text) to anon, authenticated;
grant execute on function public.cleanup_match() to anon, authenticated;

-- Realtime（重复执行不报错）
do $$
begin
  begin
    alter publication supabase_realtime add table public.rooms;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.room_players;
  exception when duplicate_object then null;
  end;
end $$;

-- ---------- 8. 刷新 API 缓存 ----------
notify pgrst, 'reload schema';

-- 完成。自检：
-- select (select count(*) from public.players) as players,
--        (select value from public.app_secrets where name='admin_key') as admin_key;

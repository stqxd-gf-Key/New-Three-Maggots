-- =========================================================
-- 三条蛆行动 · 联机合作（房间 + 状态同步）
-- 在 Supabase SQL Editor 执行；开了 Realtime 后客户端可订阅
-- =========================================================

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  host_name text not null,
  host_hash text not null,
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

create index if not exists rooms_code_idx on public.rooms (code);

create table if not exists public.room_players (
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

create unique index if not exists room_players_unique
  on public.room_players (room_id, username);

create index if not exists room_players_room_idx on public.room_players (room_id);

alter table public.rooms enable row level security;
alter table public.room_players enable row level security;

drop policy if exists rooms_rw on public.rooms;
create policy rooms_rw on public.rooms
  for all to anon, authenticated using (true) with check (true);

drop policy if exists room_players_rw on public.room_players;
create policy room_players_rw on public.room_players
  for all to anon, authenticated using (true) with check (true);

grant select, insert, update, delete on public.rooms to anon, authenticated;
grant select, insert, update, delete on public.room_players to anon, authenticated;

-- 开启 Realtime（重复执行不会报错）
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

-- 清理过期房间
create or replace function public.cleanup_rooms()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.rooms where expires_at < now() or updated_at < now() - interval '2 hours';
$$;

revoke all on function public.cleanup_rooms() from public;
grant execute on function public.cleanup_rooms() to anon, authenticated;

-- 建房：自动生成 4 位房间码
create or replace function public.create_room(
  p_username text,
  p_hash text,
  p_map int,
  p_diff int,
  p_knife boolean,
  p_seed bigint,
  p_worm text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_room public.rooms;
  v_try int := 0;
begin
  perform cleanup_rooms();
  loop
    v_code := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 4));
    exit when not exists (select 1 from rooms where code = v_code and status <> 'closed');
    v_try := v_try + 1;
    if v_try > 40 then
      return jsonb_build_object('ok', false, 'msg', '房间码生成失败，请重试');
    end if;
  end loop;

  insert into rooms (code, host_name, host_hash, map_index, difficulty, knife_mode, seed, status)
  values (v_code, btrim(p_username), p_hash, coalesce(p_map, 0), coalesce(p_diff, 0),
          coalesce(p_knife, false), coalesce(p_seed, 0), 'lobby')
  returning * into v_room;

  insert into room_players (room_id, username, worm_id, is_host)
  values (v_room.id, btrim(p_username), coalesce(nullif(p_worm, ''), 'green'), true);

  return jsonb_build_object('ok', true, 'room_id', v_room.id, 'code', v_room.code, 'seed', v_room.seed);
end;
$$;

-- 加入房间
create or replace function public.join_room(
  p_code text,
  p_username text,
  p_hash text,
  p_worm text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
  v_count int;
begin
  select * into v_room from rooms where code = upper(btrim(p_code));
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
    set worm_id = excluded.worm_id,
        last_seen = now(),
        extracted = false;

  update rooms set updated_at = now() where id = v_room.id;

  return jsonb_build_object(
    'ok', true, 'room_id', v_room.id, 'code', v_room.code, 'seed', v_room.seed,
    'map_index', v_room.map_index, 'difficulty', v_room.difficulty, 'knife_mode', v_room.knife_mode
  );
end;
$$;

-- 心跳 / 战斗状态同步
create or replace function public.sync_room_player(
  p_code text,
  p_username text,
  p_x real,
  p_y real,
  p_aim real,
  p_hp int,
  p_alive boolean,
  p_loot bigint,
  p_kills int,
  p_extracted boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
begin
  select * into v_room from rooms where code = upper(btrim(p_code));
  if not found then
    return jsonb_build_object('ok', false, 'msg', '房间不存在');
  end if;
  update room_players
  set x = coalesce(p_x, x), y = coalesce(p_y, y), aim = coalesce(p_aim, aim),
      hp = coalesce(p_hp, hp), alive = coalesce(p_alive, alive),
      loot = coalesce(p_loot, loot), kills = coalesce(p_kills, kills),
      extracted = coalesce(p_extracted, extracted),
      last_seen = now()
  where room_id = v_room.id and username = btrim(p_username);

  update rooms set updated_at = now() where id = v_room.id;
  return jsonb_build_object('ok', true);
end;
$$;

-- 开始行动（房主）
create or replace function public.start_room(p_code text, p_host_hash text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
begin
  select * into v_room from rooms where code = upper(btrim(p_code));
  if not found then
    return jsonb_build_object('ok', false, 'msg', '房间不存在');
  end if;
  if v_room.host_hash <> p_host_hash then
    return jsonb_build_object('ok', false, 'msg', '只有房主可以开始');
  end if;
  update rooms set status = 'raid', updated_at = now() where id = v_room.id;
  return jsonb_build_object('ok', true);
end;
$$;

-- 离开 / 关闭
create or replace function public.leave_room(p_code text, p_username text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
  v_left int;
begin
  select * into v_room from rooms where code = upper(btrim(p_code));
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
$$;

revoke all on function public.create_room(text, text, int, int, boolean, bigint, text) from public;
revoke all on function public.join_room(text, text, text, text) from public;
revoke all on function public.sync_room_player(text, text, real, real, real, int, boolean, bigint, int, boolean) from public;
revoke all on function public.start_room(text, text) from public;
revoke all on function public.leave_room(text, text) from public;

grant execute on function public.create_room(text, text, int, int, boolean, bigint, text) to anon, authenticated;
grant execute on function public.join_room(text, text, text, text) to anon, authenticated;
grant execute on function public.sync_room_player(text, text, real, real, real, int, boolean, bigint, int, boolean) to anon, authenticated;
grant execute on function public.start_room(text, text) to anon, authenticated;
grant execute on function public.leave_room(text, text) to anon, authenticated;

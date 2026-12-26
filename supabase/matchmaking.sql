-- =========================================================
-- 三条蛆行动 · 快速匹配
-- 在 coop.sql 之后执行
-- =========================================================

create table if not exists public.match_queue (
  username text primary key,
  map_index int not null default 0,
  difficulty int not null default 0,
  knife_mode boolean not null default false,
  worm_id text not null default 'green',
  room_code text,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);

alter table public.match_queue enable row level security;

drop policy if exists match_queue_rw on public.match_queue;
create policy match_queue_rw on public.match_queue
  for all to anon, authenticated using (true) with check (true);

grant select, insert, update, delete on public.match_queue to anon, authenticated;

-- 进入匹配池；如果池里已有同配置的人，立即拼房
create or replace function public.match_enqueue(
  p_username text,
  p_hash text,
  p_map int,
  p_diff int,
  p_knife boolean,
  p_worm text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user text := btrim(coalesce(p_username, ''));
  v_seed bigint;
  v_group jsonb;
  v_size int;
  v_host text;
  v_room public.rooms;
  v_code text;
  v_try int := 0;
  v_worm text;
  v_idx int := 0;
  v_names text[];
begin
  if v_user = '' then
    return jsonb_build_object('ok', false, 'msg', '需要登录账号');
  end if;

  perform cleanup_match();

  -- 已在房间里的直接返回房间
  select code into v_code from rooms
   where status = 'lobby' and updated_at > now() - interval '2 hours'
     and exists (select 1 from room_players rp where rp.room_id = rooms.id and rp.username = v_user)
   limit 1;
  if v_code is not null then
    return jsonb_build_object('ok', true, 'matched', true, 'code', v_code);
  end if;

  -- 入池
  insert into match_queue (username, map_index, difficulty, knife_mode, worm_id)
  values (v_user, coalesce(p_map, 0), coalesce(p_diff, 0), coalesce(p_knife, false),
          coalesce(nullif(p_worm, ''), 'green'))
  on conflict (username) do update
    set map_index = excluded.map_index,
        difficulty = excluded.difficulty,
        knife_mode = excluded.knife_mode,
        worm_id = excluded.worm_id,
        room_code = null,
        last_seen = now();

  -- 找同配置、同排队的其他人
  select jsonb_agg(jsonb_build_object('username', username, 'worm', worm_id) order by created_at)
    into v_group
    from match_queue
   where room_code is null
     and username <> v_user
     and map_index = coalesce(p_map, 0)
     and difficulty = coalesce(p_diff, 0)
     and knife_mode = coalesce(p_knife, false)
     and last_seen > now() - interval '12 seconds';

  v_size := coalesce(jsonb_array_length(v_group), 0);

  if v_size = 0 then
    return jsonb_build_object('ok', true, 'matched', false, 'msg', '正在匹配…');
  end if;

  -- 拼一个房间：房主 = 排队最久的另一个人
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

  -- 房主
  insert into room_players (room_id, username, worm_id, is_host)
  values (v_room.id, v_host, coalesce(v_group -> 0 ->> 'worm', 'green'), true)
  on conflict (room_id, username) do nothing;

  -- 其他匹配到的人
  for v_idx in 1 .. v_size - 1 loop
    insert into room_players (room_id, username, worm_id, is_host)
    values (v_room.id, v_group -> v_idx ->> 'username', coalesce(v_group -> v_idx ->> 'worm', 'yellow'), false)
    on conflict (room_id, username) do nothing;
    update match_queue set room_code = v_code, last_seen = now()
     where username = v_group -> v_idx ->> 'username';
  end loop;

  -- 自己
  insert into room_players (room_id, username, worm_id, is_host)
  values (v_room.id, v_user, coalesce(nullif(p_worm, ''), 'purple'), false)
  on conflict (room_id, username) do nothing;

  update match_queue set room_code = v_code, last_seen = now() where username = v_user;

  return jsonb_build_object('ok', true, 'matched', true, 'code', v_code,
    'seed', v_seed, 'players', v_size + 1);
end;
$$;

-- 查询匹配状态
create or replace function public.match_status(p_username text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user text := btrim(coalesce(p_username, ''));
  v_row public.match_queue;
  v_room public.rooms;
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
$$;

create or replace function public.match_cancel(p_username text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from match_queue where username = btrim(coalesce(p_username, ''));
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.cleanup_match()
returns void
language sql
security definer
set search_path = public
as $$
  delete from match_queue where last_seen < now() - interval '60 seconds';
$$;

revoke all on function public.match_enqueue(text, text, int, int, boolean, text) from public;
revoke all on function public.match_status(text) from public;
revoke all on function public.match_cancel(text) from public;
revoke all on function public.cleanup_match() from public;

grant execute on function public.match_enqueue(text, text, int, int, boolean, text) to anon, authenticated;
grant execute on function public.match_status(text) to anon, authenticated;
grant execute on function public.match_cancel(text) to anon, authenticated;
grant execute on function public.cleanup_match() to anon, authenticated;

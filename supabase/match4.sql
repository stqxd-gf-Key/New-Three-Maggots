-- =========================================================
--  4 人排队匹配
--  用法：Supabase Dashboard → SQL Editor → 粘贴 → Run
--
--  改动：原来池里有 1 个人就开 2 人房；
--       现在要凑满 4 人才开房，最多等 45 秒，
--       超时后用当前人数（2~3 人）开局，避免无限排队。
-- =========================================================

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
  v_room public.rooms;
  v_code text;
  v_try int := 0;
  v_idx int;
  -- 4 人房：目标人数 / 最少开局人数 / 最长等待
  c_max constant int := 4;
  c_min constant int := 2;
  c_wait constant interval := interval '45 seconds';
  v_oldest timestamptz;
  v_waiting int;
begin
  if v_user = '' then
    return jsonb_build_object('ok', false, 'msg', '需要登录账号');
  end if;

  perform public.cleanup_match();
  perform public.cleanup_rooms();

  -- 已经在某个大厅房间里，直接回房
  select code into v_code from public.rooms
   where status = 'lobby' and updated_at > now() - interval '2 hours'
     and exists (
       select 1 from public.room_players rp
        where rp.room_id = rooms.id and rp.username = v_user
     )
   limit 1;
  if v_code is not null then
    return jsonb_build_object('ok', true, 'matched', true, 'code', v_code);
  end if;

  -- 入池
  insert into public.match_queue (username, map_index, difficulty, knife_mode, worm_id)
  values (v_user, coalesce(p_map, 0), coalesce(p_diff, 0), coalesce(p_knife, false),
          coalesce(nullif(p_worm, ''), 'green'))
  on conflict (username) do update
    set map_index = excluded.map_index, difficulty = excluded.difficulty,
        knife_mode = excluded.knife_mode, worm_id = excluded.worm_id,
        room_code = null, last_seen = now();

  -- 同地图 / 同难度 / 同模式的其他人（按等待时间排序，最多凑 4 人）
  select jsonb_agg(jsonb_build_object('username', username, 'worm', worm_id) order by created_at)
    into v_group
    from (
      select username, worm_id, created_at
        from public.match_queue
       where room_code is null
         and username <> v_user
         and map_index = coalesce(p_map, 0)
         and difficulty = coalesce(p_diff, 0)
         and knife_mode = coalesce(p_knife, false)
         and last_seen > now() - interval '12 seconds'
       order by created_at
       limit c_max - 1
    ) q;

  v_size := coalesce(jsonb_array_length(v_group), 0);

  -- 还差人：看看队列里最早的人等了多久
  if v_size + 1 < c_max then
    select min(created_at), count(*)
      into v_oldest, v_waiting
      from public.match_queue
     where room_code is null
       and map_index = coalesce(p_map, 0)
       and difficulty = coalesce(p_diff, 0)
       and knife_mode = coalesce(p_knife, false)
       and last_seen > now() - interval '12 seconds';

    -- 人不够，且还没等够时间 → 继续排
    if v_size + 1 < c_min or (v_oldest is not null and v_oldest > now() - c_wait) then
      return jsonb_build_object(
        'ok', true, 'matched', false,
        'waiting', coalesce(v_waiting, 1), 'need', c_max,
        'msg', '正在匹配… ' || coalesce(v_waiting, 1) || '/' || c_max
      );
    end if;
    -- 等够 45 秒还是不够 4 人 → 用现有的人开局（2~3 人）
  end if;

  if v_size = 0 then
    return jsonb_build_object('ok', true, 'matched', false,
      'waiting', 1, 'need', c_max, 'msg', '正在匹配… 1/' || c_max);
  end if;

  -- 拼房：房主 = 等最久的那个
  v_host := v_group -> 0 ->> 'username';
  v_seed := (floor(random() * 2000000000))::bigint;

  loop
    v_code := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 4));
    exit when not exists (
      select 1 from public.rooms where code = v_code and status <> 'closed'
    );
    v_try := v_try + 1;
    if v_try > 40 then
      return jsonb_build_object('ok', false, 'msg', '匹配失败，请重试');
    end if;
  end loop;

  insert into public.rooms (code, host_name, host_hash, map_index, difficulty, knife_mode, seed, status)
  values (v_code, v_host, '', coalesce(p_map, 0), coalesce(p_diff, 0),
          coalesce(p_knife, false), v_seed, 'lobby')
  returning * into v_room;

  insert into public.room_players (room_id, username, worm_id, is_host)
  values (v_room.id, v_host, coalesce(v_group -> 0 ->> 'worm', 'green'), true)
  on conflict (room_id, username) do nothing;

  for v_idx in 1 .. v_size - 1 loop
    insert into public.room_players (room_id, username, worm_id, is_host)
    values (v_room.id, v_group -> v_idx ->> 'username',
            coalesce(v_group -> v_idx ->> 'worm', 'yellow'), false)
    on conflict (room_id, username) do nothing;
    update public.match_queue set room_code = v_code, last_seen = now()
     where username = v_group -> v_idx ->> 'username';
  end loop;

  insert into public.room_players (room_id, username, worm_id, is_host)
  values (v_room.id, v_user, coalesce(nullif(p_worm, ''), 'purple'), false)
  on conflict (room_id, username) do nothing;

  update public.match_queue set room_code = v_code, last_seen = now()
   where username = v_user;

  return jsonb_build_object('ok', true, 'matched', true, 'code', v_code,
    'seed', v_seed, 'players', v_size + 1);
end;
$fn$;


-- ---------- 自检 ----------
-- 应该返回：4 人匹配版（含 c_max=4 / c_wait=45s）
select
  proname as 函数,
  pg_get_function_arguments(oid) as 参数
from pg_proc
where proname = 'match_enqueue';

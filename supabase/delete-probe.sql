-- =========================================================
-- 删除测试账号（我联调时留下的 schema_probe）
-- 在 Supabase SQL Editor 里整段执行一次即可，不需要建函数
-- 只删这一个账号，其他玩家账号不受影响
-- =========================================================

-- 1. 排队记录
delete from public.match_queue
 where lower(username) = lower('schema_probe');

-- 2. 房间席位
delete from public.room_players
 where lower(username) = lower('schema_probe');

-- 3. 账号本体（含存档 save_data）
delete from public.players
 where username_lower = lower('schema_probe');

-- 4. 清理没人了的空房间（测试房 9F7E 会在这里被删掉）
delete from public.rooms r
 where not exists (
   select 1 from public.room_players rp where rp.room_id = r.id
 );

-- 5. 确认结果
select
  (select count(*) from public.players      where username_lower = lower('schema_probe')) as probe_left,
  (select count(*) from public.players)      as players,
  (select count(*) from public.room_players) as room_players,
  (select count(*) from public.rooms)        as rooms,
  (select count(*) from public.match_queue)  as match_queue,
  (select value from public.app_secrets where name = 'admin_key') as admin_key;

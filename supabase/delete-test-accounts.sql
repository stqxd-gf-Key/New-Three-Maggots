-- =========================================================
--  删除测试账号（保留真人账号）
--  用法：Supabase Dashboard → SQL Editor → 粘贴 → Run
--
--  保留：Key, mjj, hhdfatherwmh, qw, 联机测试, 手游测试iphone
--  删除：31 个测试账号（gd*/sp*/join*/lat*/rt*/coop*/case*/__probe*/schema_probe）
-- =========================================================

-- ---------- 0. 先看一眼要删什么 ----------
select username, credits, created_at
from public.players
where username_lower not in (
  'key', 'mjj', 'hhdfatherwmh', 'qw', '联机测试', '手游测试iphone'
)
order by created_at desc;

-- ---------- 1. 清理这些人的匹配队列 / 房间 ----------

-- 匹配队列
delete from public.match_queue
where lower(username) in (
  select username_lower from public.players
  where username_lower not in ('key','mjj','hhdfatherwmh','qw','联机测试','手游测试iphone')
);

-- 房间玩家记录
delete from public.room_players
where lower(username) in (
  select username_lower from public.players
  where username_lower not in ('key','mjj','hhdfatherwmh','qw','联机测试','手游测试iphone')
);

-- ---------- 2. 删除账号本体 ----------
delete from public.players
where username_lower not in (
  'key', 'mjj', 'hhdfatherwmh', 'qw', '联机测试', '手游测试iphone'
);

-- ---------- 3. 清掉空房间 ----------
delete from public.rooms r
where not exists (
  select 1 from public.room_players rp where rp.room_id = r.id
);

-- ---------- 4. 自检：现在还剩谁 ----------
select username, credits, raids, extracts, created_at
from public.players
order by credits desc;

-- 预期结果：只剩 6 个
--   Key / mjj / hhdfatherwmh / qw / 联机测试 / 手游测试iphone

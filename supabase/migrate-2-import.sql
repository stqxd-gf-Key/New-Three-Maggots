-- =========================================================
--  老项目 → 新项目 数据迁移 · 第 2 步：导入
--
--  在新项目（xhnynlvdtwpokpzqwqsc）的 SQL Editor 里执行。
--  前提：已执行过 ALL-IN-ONE-v2.sql（表结构已建好）
--
--  用法：
--    把第 1 步导出的 JSON 数组整段粘贴到下面 $dump$ 之间，
--    然后 Run。
--
--  安全：
--    · 已存在的账号（username 相同）跳过，不覆盖
--    · 只插入，不删除任何数据
--    · 可重复执行
-- =========================================================

do $migrate$
declare
  v_dump jsonb := $dump$[]$dump$;   -- ← 把导出的 JSON 替换成这里
  v_row jsonb;
  v_count int := 0;
  v_skip int := 0;
begin
  if v_dump = '[]'::jsonb or v_dump is null then
    raise notice '没有要导入的数据（v_dump 为空）';
    return;
  end if;

  for v_row in select * from jsonb_array_elements(v_dump)
  loop
    -- 已存在就跳过
    if exists (
      select 1 from public.players
       where username_lower = lower(btrim(v_row ->> 'username'))
    ) then
      v_skip := v_skip + 1;
      continue;
    end if;

    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      btrim(v_row ->> 'username'),
      v_row ->> 'password_hash',
      coalesce((v_row ->> 'credits')::bigint, 990000),
      coalesce((v_row ->> 'raids')::int, 0),
      coalesce((v_row ->> 'extracts')::int, 0),
      coalesce((v_row ->> 'kills')::int, 0),
      v_row -> 'save_data',
      (v_row ->> 'save_updated_at')::timestamptz,
      coalesce((v_row ->> 'created_at')::timestamptz, now()),
      (v_row ->> 'last_login')::timestamptz
    );
    v_count := v_count + 1;
  end loop;

  raise notice '导入完成：新增 % 个账号，跳过 % 个已存在', v_count, v_skip;
end;
$migrate$;

-- 导入后核对
select
  username as 账号,
  credits as 信用点,
  raids as 出击,
  extracts as 撤离,
  kills as 击杀,
  case when save_data is null then '无' else '有' end as 存档,
  created_at as 创建时间,
  last_login as 最后登录
from public.players
order by created_at;

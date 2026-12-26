-- =========================================================
--  老项目 → 新项目 数据迁移 · 第 1 步：导出
--
--  在老项目（hfighghwenywrjwosvul）的 SQL Editor 里执行。
--  执行完会输出一个 JSON 数组，每行一个玩家，
--  包含 username / password_hash / credits / 战绩 / save_data。
--
--  把这个 JSON 全部复制，保存成 players-dump.json
-- =========================================================

select jsonb_agg(
  jsonb_build_object(
    'username', username,
    'password_hash', password_hash,
    'credits', credits,
    'raids', raids,
    'extracts', extracts,
    'kills', kills,
    'save_data', save_data,
    'save_updated_at', save_updated_at,
    'created_at', created_at,
    'last_login', last_login
  )
  order by created_at
) as players_dump
from public.players;

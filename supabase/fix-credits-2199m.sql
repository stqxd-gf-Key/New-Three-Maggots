-- =========================================================
-- 修复：注册 / 换账号可能白拿 2199M（以及反过来吃掉自己存档）
-- 在 Supabase SQL Editor 整段执行一次即可，不需要重跑 ALL-IN-ONE.sql
-- 只改/加函数，不动任何玩家数据
-- =========================================================

-- 1. 本地档案隔离键：无明文，只用来区分"这台机器上属于谁"的存档
--    有账号 = sha256('acct:' + 小写账号名)；未登录 = 'local'
create or replace function public.acct_owner_of(p_username text)
returns text language sql immutable as $fn$
  select case
    when coalesce(btrim(p_username), '') = '' then 'local'
    else encode(digest('acct:' || lower(btrim(p_username)), 'sha256'), 'hex')
  end;
$fn$;

-- 2. 开局虫币：新号固定 99 万
create or replace function public.start_credits()
returns bigint language sql immutable as $fn$
  select 990000::bigint;
$fn$;

-- 3. 注册时显式写入开局虫币（不再依赖表默认值）
create or replace function public.register_player(p_username text, p_hash text)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare
  v_username text := btrim(coalesce(p_username, ''));
  v public.players;
begin
  if length(v_username) < 2 or length(v_username) > 16 then
    return jsonb_build_object('ok', false, 'msg', '账号需 2–16 位');
  end if;
  if p_hash is null or length(p_hash) <> 64 then
    return jsonb_build_object('ok', false, 'msg', '密码哈希格式错误');
  end if;
  if exists (select 1 from public.players where username_lower = lower(v_username)) then
    return jsonb_build_object('ok', false, 'msg', '这个账号已经注册过了');
  end if;
  insert into public.players (username, password_hash, credits)
  values (v_username, p_hash, public.start_credits())
  returning * into v;
  return jsonb_build_object('ok', true, 'profile', public.self_json(v));
end;
$fn$;

revoke all on function public.acct_owner_of(text) from public;
revoke all on function public.start_credits() from public;
revoke all on function public.register_player(text, text) from public;

grant execute on function public.acct_owner_of(text) to anon, authenticated;
grant execute on function public.start_credits() to anon, authenticated;
grant execute on function public.register_player(text, text) to anon, authenticated;

notify pgrst, 'reload schema';
notify pgrst, 'reload config';

-- 4. 自检
select public.acct_owner_of('')                    as owner_未登录,
       public.acct_owner_of('Key')                 as owner_Key,
       public.acct_owner_of('key')                 as owner_key_小写应一致,
       public.start_credits()                      as 开局虫币;

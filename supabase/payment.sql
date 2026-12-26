-- =========================================================
-- 三条蛆行动 · 充值 / 支付后端
-- 在 Supabase Dashboard → SQL Editor 里整段执行
--
-- 设计要点（先读完再改）：
--   1. 商品价格只存在服务端这里（shop_products）：客户端传任何价格都不作数
--   2. 客户端只能「创建订单 / 轮询订单」，**不能**给自己加虫币
--   3. 加虫币只在 settle_order 里发生，只由服务端（service_role）或验签通过的支付回调调用
--   4. orders 表对 anon / authenticated 全表 REVOKE，玩家读不到任何订单
--   5. 每个订单只会被结算一次（granted_at 条件更新 + 行锁），重复回调安全
-- =========================================================

create extension if not exists pgcrypto;

-- ---------- 余额账本：所有虫币变动都要留痕 ----------
create table if not exists public.credit_ledger (
  id           uuid primary key default gen_random_uuid(),
  player_id    uuid not null references public.players(id) on delete cascade,
  delta        bigint not null,
  balance      bigint not null,
  reason       text not null,          -- deposit / deposit_capped / refund / admin ...
  ref_id       text,                   -- 订单号等外部引用
  created_at   timestamptz not null default now()
);
create index if not exists credit_ledger_player_idx on public.credit_ledger (player_id, created_at desc);

alter table public.credit_ledger enable row level security;
revoke all on public.credit_ledger from anon, authenticated;

-- ---------- 客户端可读的充值档位（只读，价格由服务端给） ----------
create table if not exists public.shop_products (
  id           text primary key,
  title        text not null,
  subtitle     text not null default '',
  price_cents  integer not null check (price_cents > 0),
  credits      bigint  not null check (credits >= 0),
  items        jsonb   not null default '{}'::jsonb,   -- {"medkit":2,"grenade":3}
  sort         integer not null default 0,
  active       boolean not null default true,
  created_at   timestamptz not null default now()
);

alter table public.shop_products enable row level security;
revoke all on public.shop_products from anon, authenticated;

-- ---------- 订单 ----------
create table if not exists public.orders (
  id            uuid primary key default gen_random_uuid(),
  order_no      text not null unique,
  player_id     uuid not null references public.players(id) on delete cascade,
  product_id    text not null references public.shop_products(id),
  amount_cents  integer not null,        -- 下单时的价格快照，结算时用它比对
  credits       bigint  not null,        -- 下单时的档位快照
  items         jsonb   not null default '{}'::jsonb,
  channel       text not null default 'wechat',   -- wechat / mock ...
  status        text not null default 'PENDING'
                check (status in ('PENDING','PAID','GRANTED','FAILED','CLOSED','REFUNDED')),
  tx_id         text,                    -- 渠道交易号
  code_url      text,                    -- 微信 Native 二维码链接（前端展示）
  raw_notify    jsonb,
  created_at    timestamptz not null default now(),
  paid_at       timestamptz,
  granted_at    timestamptz,
  granted_cents bigint,                  -- 实际发放的面值（封顶折现时 < credits）
  capped        boolean not null default false
);
create index if not exists orders_player_idx on public.orders (player_id, created_at desc);
create index if not exists orders_status_idx on public.orders (status, created_at);

alter table public.orders enable row level security;
revoke all on public.orders from anon, authenticated;

-- ---------- 档位（价格在这里改，客户端不能改） ----------
-- 面值对齐现有经济：开局 ◇99 万，最高地图准入 ◇7,000，交易行物价 ×100
insert into public.shop_products (id, title, subtitle, price_cents, credits, items, sort) values
  ('grub_small',  '虫食补给',   '最低一档，先试试手气', 600,   990000, '{"medkit":1}'::jsonb, 1),
  ('grub_mid',    '特勤补给箱',  '虫币 + 医疗包 / 手雷', 3000, 5490000, '{"medkit":2,"grenade":2}'::jsonb, 2),
  ('grub_large',  '深潜补给箱',  '虫币 + 全消耗品',     9800, 19990000, '{"medkit":3,"grenade":4,"smoke":2}'::jsonb, 3),
  ('grub_mega',   '巢母特供',    '大额虫币，接近上限',    32800, 99900000, '{"medkit":3,"grenade":6,"smoke":3}'::jsonb, 4)
on conflict (id) do update set
  title = excluded.title, subtitle = excluded.subtitle,
  price_cents = excluded.price_cents, credits = excluded.credits,
  items = excluded.items, sort = excluded.sort;

-- =========================================================
-- 公开函数
-- =========================================================

/** 对外暴露档位列表（商店界面用） */
create or replace function public.shop_products_list()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id, 'title', p.title, 'subtitle', p.subtitle,
    'price_cents', p.price_cents, 'credits', p.credits, 'items', p.items
  ) order by p.sort), '[]'::jsonb)
  from shop_products p
  where p.active;
$$;

/**
 * 创建订单。必须用**正确的账号密码哈希**调用，不能无脑给任意玩家下单。
 * 商品和价格由服务端决定；返回的 order_no 交给支付网关。
 */
create or replace function public.create_order(
  p_username text,
  p_hash     text,
  p_product_id text,
  p_channel  text default 'wechat'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_players public.players;
  v_prod    public.shop_products;
  v_no      text;
  v         public.orders;
begin
  select * into v_players from players where username_lower = lower(btrim(coalesce(p_username,'')));
  if not found or v_players.password_hash <> p_hash then
    return jsonb_build_object('ok', false, 'msg', '账号校验失败');
  end if;

  select * into v_prod from shop_products where id = p_product_id and active;
  if not found then
    return jsonb_build_object('ok', false, 'msg', '没有这个充值档位');
  end if;

  -- 同一玩家 3 秒内重复点同一档位：直接把未支付的那单还给他，避免刷单
  select * into v from orders
   where player_id = v_players.id and product_id = v_prod.id
     and status = 'PENDING' and created_at > now() - interval '3 seconds'
   order by created_at desc limit 1;
  if found then
    return jsonb_build_object('ok', true, 'order_no', v.order_no,
      'amount_cents', v.amount_cents, 'product_id', v.product_id, 'status', v.status);
  end if;

  v_no := 'TG' || to_char(now() at time zone 'Asia/Shanghai', 'YYYYMMDDHH24MISS')
          || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);

  insert into orders (order_no, player_id, product_id, amount_cents, credits, items, channel)
  values (v_no, v_players.id, v_prod.id, v_prod.price_cents, v_prod.credits, v_prod.items, coalesce(p_channel,'wechat'))
  returning * into v;

  return jsonb_build_object('ok', true, 'order_no', v.order_no,
    'amount_cents', v.amount_cents, 'product_id', v.product_id, 'status', v.status);
end;
$$;

/**
 * 查询自己的一笔订单（给客户端轮询支付结果）。只能查自己的。
 */
create or replace function public.get_order(p_username text, p_hash text, p_order_no text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_players public.players;
  v         public.orders;
begin
  select * into v_players from players where username_lower = lower(btrim(coalesce(p_username,'')));
  if not found or v_players.password_hash <> p_hash then
    return jsonb_build_object('ok', false, 'msg', '账号校验失败');
  end if;
  select * into v from orders where order_no = btrim(coalesce(p_order_no,'')) and player_id = v_players.id;
  if not found then
    return jsonb_build_object('ok', false, 'msg', '订单不存在');
  end if;
  return jsonb_build_object(
    'ok', true, 'order_no', v.order_no, 'product_id', v.product_id,
    'amount_cents', v.amount_cents, 'status', v.status,
    'credits', v.credits, 'granted_cents', v.granted_cents, 'capped', v.capped,
    'created_at', v.created_at, 'granted_at', v.granted_at,
    'credits_balance', v_players.credits,
    'items', case when v.status = 'GRANTED' then v.items else '{}'::jsonb end
  );
end;
$$;

-- =========================================================
-- 服务端专用函数：只授予 service_role
-- =========================================================

/**
 * 把订单标记为已支付，并在同一事务里发货。
 *
 * @param p_order_no     商户订单号
 * @param p_tx_id        渠道交易号（微信 transaction_id）
 * @param p_amount_cents 渠道实收金额（分）；必须与下单金额一致，否则拒绝
 * @param p_notify       原始回调报文（留档排查）
 *
 * 安全边界：
 *   - 只处理 status in ('PENDING','PAID') 的订单；GRANTED 直接返回幂等结果
 *   - 已关闭 / 已退款的订单拒绝发货（钱到了也要人工处理，绝不静默吞单）
 *   - 金额不符直接拒绝，不发货
 *   - 虫币到达上限时，只发到上限，实际面值写进 granted_cents + capped
 */
create or replace function public.settle_order(
  p_order_no text,
  p_tx_id    text,
  p_amount_cents bigint,
  p_notify   jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v       public.orders;
  v_bal   bigint;
  v_cap   bigint := 2199000000;   -- 与 BAL.CREDIT_CAP 保持一致
  v_add   bigint;
  v_after bigint;
begin
  -- 行锁：同一订单并发回调时串行执行
  select * into v from orders where order_no = btrim(coalesce(p_order_no,'')) for update;
  if not found then
    return jsonb_build_object('ok', false, 'msg', 'order_not_found');
  end if;

  if v.status = 'GRANTED' then
    -- 重复回调：不重复发，只回成功（渠道收到 200 就不会再重试）
    return jsonb_build_object('ok', true, 'duplicate', true, 'order_no', v.order_no,
      'credits_balance', (select credits from players where id = v.player_id));
  end if;

  if p_amount_cents is null or p_amount_cents <> v.amount_cents then
    update orders set raw_notify = coalesce(p_notify, raw_notify)
     where id = v.id;
    raise exception 'AMOUNT_MISMATCH order=% expect=% got=%',
      v.order_no, v.amount_cents, p_amount_cents;
  end if;

  -- 未支付 → 已支付；已支付但没发（上次事务失败/并发）→ 继续发
  if v.status = 'PENDING' then
    update orders set status = 'PAID', paid_at = now(),
      tx_id = coalesce(p_tx_id, tx_id),
      raw_notify = coalesce(p_notify, raw_notify)
     where id = v.id and status = 'PENDING';
    -- 被并发回调抢先处理了：重新读一次最新状态再判断
    select * into v from orders where id = v.id;
    if v.status = 'GRANTED' then
      return jsonb_build_object('ok', true, 'duplicate', true, 'order_no', v.order_no,
        'credits_balance', (select credits from players where id = v.player_id));
    end if;
  end if;

  if v.status not in ('PAID') then
    -- CLOSED / REFUNDED / FAILED：钱可能到了，但订单已终结，需要人工核对
    update orders set raw_notify = coalesce(p_notify, raw_notify) where id = v.id;
    return jsonb_build_object('ok', false, 'msg', 'order_not_payable', 'status', v.status);
  end if;

  -- ---------- 发货 ----------
  select credits into v_bal from players where id = v.player_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'msg', 'player_not_found');
  end if;

  v_add   := least(v.credits, greatest(0, v_cap - v_bal));
  v_after := v_bal + v_add;

  if v_add > 0 then
    update players set credits = v_after where id = v.player_id;
    insert into credit_ledger (player_id, delta, balance, reason, ref_id)
    values (v.player_id, v_add, v_after,
            case when v_add < v.credits then 'deposit_capped' else 'deposit' end,
            v.order_no);
  elsif v.credits > 0 then
    -- 用户已经满额，这一单的面值一点都发不出去：记一笔 0 变动，方便对账人工处理
    insert into credit_ledger (player_id, delta, balance, reason, ref_id)
    values (v.player_id, 0, v_bal, 'deposit_capped', v.order_no);
  end if;

  update orders
     set status = 'GRANTED', granted_at = now(),
         granted_cents = v_add, capped = (v_add < v.credits),
         tx_id = coalesce(p_tx_id, tx_id),
         raw_notify = coalesce(p_notify, raw_notify)
   where id = v.id and status = 'PAID';

  if not found then
    raise exception 'SETTLE_RACE order=%', v.order_no;
  end if;

  return jsonb_build_object('ok', true, 'order_no', v.order_no,
    'granted_cents', v_add, 'credits_balance', v_after,
    'capped', (v_add < v.credits),
    'items', v.items);
end;
$$;

/** 关单（超时未支付 / 重新下单前） */
create or replace function public.close_order(p_order_no text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v public.orders;
begin
  update orders set status = 'CLOSED'
   where order_no = btrim(coalesce(p_order_no,'')) and status = 'PENDING'
   returning * into v;
  if not found then
    return jsonb_build_object('ok', true, 'closed', false);
  end if;
  return jsonb_build_object('ok', true, 'closed', true, 'order_no', v.order_no);
end;
$$;

/** 无账号的充值到账记录（管理员看板用，鉴权沿用 app_secrets.admin_key） */
create or replace function public.admin_orders(p_key text, p_limit int default 100)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from app_secrets where name = 'admin_key' and value = p_key) then
    return jsonb_build_object('ok', false, 'msg', '管理员代码错误');
  end if;
  return jsonb_build_object('ok', true, 'orders', coalesce((
    select jsonb_agg(jsonb_build_object(
      'order_no', o.order_no, 'username', p.username, 'product_id', o.product_id,
      'amount_cents', o.amount_cents, 'status', o.status, 'granted_cents', o.granted_cents,
      'capped', o.capped, 'channel', o.channel, 'tx_id', o.tx_id,
      'created_at', o.created_at, 'granted_at', o.granted_at
    ) order by o.created_at desc)
    from orders o join players p on p.id = o.player_id
    order by o.created_at desc
    limit greatest(1, least(coalesce(p_limit,100), 500))
  ), '[]'::jsonb));
end;
$$;

-- =========================================================
-- 权限：客户端只拿到「下单 / 查自己的单 / 看档位」三个
-- =========================================================
revoke all on function public.shop_products_list() from public;
revoke all on function public.create_order(text, text, text, text) from public;
revoke all on function public.get_order(text, text, text) from public;
revoke all on function public.settle_order(text, text, bigint, jsonb) from public;
revoke all on function public.close_order(text) from public;
revoke all on function public.admin_orders(text, int) from public;

grant execute on function public.shop_products_list() to anon, authenticated;
grant execute on function public.create_order(text, text, text, text) to anon, authenticated;
grant execute on function public.get_order(text, text, text) to anon, authenticated;

grant execute on function public.settle_order(text, text, bigint, jsonb) to service_role;
grant execute on function public.close_order(text) to service_role;
grant execute on function public.admin_orders(text, int) to anon, authenticated;  -- 需要 admin_key 验参

-- 部署检查清单：
--   [ ] 已执行本文件
--   [ ] 已执行 schema.sql（players 表存在）
--   [ ] Node 服务端 .env 里 SUPABASE_SERVICE_ROLE_KEY 已填（绝不要放进前端）
--   [ ] 微信商户平台已配置 APIv3 密钥 + 回调地址
--   [ ] 商品价格改这里，不在前端改

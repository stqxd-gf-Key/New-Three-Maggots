-- =========================================================
--  三条蛆行动 · 玩家数据导入（自动生成）
--  生成时间: 2026-12-12T13:34:52.599Z
--  玩家数: 18
--
--  用法：新项目 SQL Editor → 粘贴全文 → Run
--  前提：已执行过 ALL-IN-ONE-v2.sql（表结构已建好）
--
--  安全：只插入，不删任何数据；已存在的账号（用户名相同）跳过
-- =========================================================

do $migrate$
declare
  v_count int := 0;
  v_skip int := 0;
begin

  -- chatA_652555
  if not exists (select 1 from public.players where username_lower = lower('chatA_652555')) then
    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      'chatA_652555',
      '9d6b6e65e30ab9801b5477b21f4ce48bce7200a888aae8ac31aa623ef719c248',
      990000,
      0,
      0,
      0,
      null,
      null,
      '2026-12-05T12:09:19.812Z'::timestamptz,
      null
    );
    v_count := v_count + 1;
  else
    v_skip := v_skip + 1;
  end if;

  -- chatB_613152
  if not exists (select 1 from public.players where username_lower = lower('chatB_613152')) then
    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      'chatB_613152',
      'ddda08a1b4f87f3eced48783b40fc16819ee7bd3c8cd6d31153bfc82f64e1f21',
      990000,
      0,
      0,
      0,
      null,
      null,
      '2026-12-05T12:09:22.659Z'::timestamptz,
      null
    );
    v_count := v_count + 1;
  else
    v_skip := v_skip + 1;
  end if;

  -- chatA_455047
  if not exists (select 1 from public.players where username_lower = lower('chatA_455047')) then
    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      'chatA_455047',
      'd197565e474fdf1882c62f3b980c989a8bbcc1a75aa4f11e7e8e32e2b82ff822',
      990000,
      0,
      0,
      0,
      null,
      null,
      '2026-12-05T12:09:45.469Z'::timestamptz,
      null
    );
    v_count := v_count + 1;
  else
    v_skip := v_skip + 1;
  end if;

  -- chatB_606366
  if not exists (select 1 from public.players where username_lower = lower('chatB_606366')) then
    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      'chatB_606366',
      '93d8b2a5e1c302a8e899001ec8868547e4ddf9136592a5716056d58259e0ce92',
      990000,
      0,
      0,
      0,
      null,
      null,
      '2026-12-05T12:09:47.900Z'::timestamptz,
      null
    );
    v_count := v_count + 1;
  else
    v_skip := v_skip + 1;
  end if;

  -- chatA_770433
  if not exists (select 1 from public.players where username_lower = lower('chatA_770433')) then
    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      'chatA_770433',
      '1a7515479ab841ffc60ef0da1deeba323eb2030d71073977a3da4e93ba180a59',
      990000,
      0,
      0,
      0,
      null,
      null,
      '2026-12-05T12:10:16.877Z'::timestamptz,
      null
    );
    v_count := v_count + 1;
  else
    v_skip := v_skip + 1;
  end if;

  -- chatB_611540
  if not exists (select 1 from public.players where username_lower = lower('chatB_611540')) then
    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      'chatB_611540',
      '815944e191687c9a7b98d9c25d652e54dfbe6d5020086d2fe50e25ef0667c303',
      990000,
      0,
      0,
      0,
      null,
      null,
      '2026-12-05T12:10:19.638Z'::timestamptz,
      null
    );
    v_count := v_count + 1;
  else
    v_skip := v_skip + 1;
  end if;

  -- chatA_721696
  if not exists (select 1 from public.players where username_lower = lower('chatA_721696')) then
    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      'chatA_721696',
      '9f7d10d57c0a6a8e4054c5c31ef1c828c7619f94b53324131408b9fefcad9d0c',
      990000,
      0,
      0,
      0,
      null,
      null,
      '2026-12-05T12:10:41.455Z'::timestamptz,
      null
    );
    v_count := v_count + 1;
  else
    v_skip := v_skip + 1;
  end if;

  -- chatB_537000
  if not exists (select 1 from public.players where username_lower = lower('chatB_537000')) then
    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      'chatB_537000',
      '6b4bc5dab7bf4c162d1b9755a9c9ae7916e25912f0e6c9a5df048c445e9afd9f',
      990000,
      0,
      0,
      0,
      null,
      null,
      '2026-12-05T12:10:43.604Z'::timestamptz,
      null
    );
    v_count := v_count + 1;
  else
    v_skip := v_skip + 1;
  end if;

  -- chatA_475448
  if not exists (select 1 from public.players where username_lower = lower('chatA_475448')) then
    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      'chatA_475448',
      '87d5d82e6bc680819d23c8c260fd536c0cff9f864e0cd1588b3f7babc5c6c57a',
      990000,
      0,
      0,
      0,
      null,
      null,
      '2026-12-05T12:11:09.414Z'::timestamptz,
      null
    );
    v_count := v_count + 1;
  else
    v_skip := v_skip + 1;
  end if;

  -- chatB_945715
  if not exists (select 1 from public.players where username_lower = lower('chatB_945715')) then
    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      'chatB_945715',
      'cd22304edfbb2df69390223b5590dd1ee7346929c783d857d7dd2deac4380dfb',
      990000,
      0,
      0,
      0,
      null,
      null,
      '2026-12-05T12:11:12.501Z'::timestamptz,
      null
    );
    v_count := v_count + 1;
  else
    v_skip := v_skip + 1;
  end if;

  -- hhdfatherwmh
  if not exists (select 1 from public.players where username_lower = lower('hhdfatherwmh')) then
    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      'hhdfatherwmh',
      '18a5ece5f162784898971755827ac8189195663a04a9ea09e13d2ff2c7d34f86',
      97684919,
      27,
      20,
      301,
      $j${"ammo":600,"gear":{"bag":"bag1","rig":"rig3","grid":[],"vest":"vest4","helmet":"helmet4"},"keys":{"up":"w","down":"s","left":"a","mute":"m","cycle":"q","knife":"v","pause":"escape","right":"d","smoke":"2","medkit":"1","reload":"r","ability":"shift","extract":"f","grenade":"g","interact":"e","inventory":"tab"},"mods":{"ar90":{},"dmr5":{"mag":"mag_drum","grip":"grip_f","sight":"sight_4x","stock":"stock_hv","barrel":"barrel_hb","muzzle":"supp3","tactical":"grip_fg"},"lmg9":{"mag":"mag_s","grip":"grip_f","sight":"sight_4x","stock":"stock_h","barrel":"barrel_hb","muzzle":"supp3","tactical":"grip_fg"},"smg9":{"mag":"mag_drum","grip":"grip_f","sight":"sight_4x","stock":"stock_hv","barrel":"barrel_hb","muzzle":"supp3","tactical":"grip_fg"},"smg12":{"mag":"mag_s","grip":"grip_a","sight":"sight_rd","stock":"stock_t","barrel":"barrel_l","muzzle":"supp3","tactical":"laser"},"pistol":{"sight":"sight_2x","muzzle":"supp3"},"shot12":{"sight":"sight_rd","barrel":"barrel_m","muzzle":"supp2","tactical":"laser"},"sniper":{"mag":"mag_drum","grip":"grip_f","sight":"sight_4x","stock":"stock_hv","barrel":"barrel_hb","muzzle":"supp3","tactical":"grip_fg"},"ak_grub":{"mag":"mag_s","grip":"grip_a","sight":"sight_2x","stock":"stock_t","barrel":"barrel_m","muzzle":"supp3","tactical":"laser"},"nailgun":{"mag":"mag_s","grip":"grip_v","sight":"sight_2x","stock":"stock_t","barrel":"barrel_m","muzzle":"supp3","tactical":"laser"},"rifle77":{"mag":"mag_s","grip":"grip_a","sight":"sight_rd","stock":"stock_t","barrel":"barrel_m","muzzle":"supp3","tactical":"laser"},"auto_shot":{"sight":"sight_rd","barrel":"barrel_m","muzzle":"supp2","tactical":"laser"}},"owner":"acct:hhdfatherwmh","stash":[],"stats":{"best":36680506,"loot":84067888,"kills":301,"raids":27,"earned":86506652,"extracts":20,"bossKills":1},"worms":{"green":{"downed":false},"purple":{"downed":false},"yellow":{"downed":false}},"market":{"day":20261206,"seed":2,"bought":{"ammo60":1,"ammo300":2}},"bgColor":null,"bgTheme":"blue","credits":97684919,"lastMap":5,"loadout":{"radar":true,"bonusHp":{"green":0,"purple":20,"yellow":0},"weapons":{"green":"rifle77","purple":"lmg9","yellow":"smg9"},"accuracy":0.15,"ammoBonus":0.5,"armorTier":{"green":1,"purple":1,"yellow":1},"acidResist":0.35,"bonusArmor":{"green":0,"purple":0,"yellow":0},"carryBonus":6,"eliteArmor":1150,"eliteHelmet":750},"version":1,"lastDiff":2,"redeemed":["250d5c96","d3fda2ea"],"stashCap":199,"welcomed":true,"economyV2":true,"lastSaved":1797077417946,"ownedGear":["filter_mask","radar","stash1","bandolier","scope","gland_core","stash2","stash3"],"ownedMods":["sight_rd","mag_s","laser","supp1","barrel_m","grip_a","stock_t","supp3","barrel_hb","sight_4x","grip_f","mag_drum","stock_hv","grip_fg","sight_2x","grip_v","barrel_l","bipod","light","supp2","stock_h"],"activeWorm":"yellow","consumables":{"smoke":2,"medkit":3,"refill":5,"grenade":7},"reviveCount":6,"ownedWeapons":["rifle77","smg9","shot12","lmg9","nailgun","smg12","sniper","ak_grub","pistol","ar90","dmr5","auto_shot"],"tutorialDone":true,"unlockedMaps":["pipes","city","yard","nest","chapel","heart"],"noticesClosed":[]}$j$::jsonb,
      '2026-12-12T12:10:10.134Z'::timestamptz,
      '2026-12-04T11:39:39.479Z'::timestamptz,
      '2026-12-12T12:10:10.134Z'::timestamptz
    );
    v_count := v_count + 1;
  else
    v_skip := v_skip + 1;
  end if;

  -- 队长阿绿
  if not exists (select 1 from public.players where username_lower = lower('队长阿绿')) then
    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      '队长阿绿',
      '154bce85bcc6a7603c6a92b678f6807789d214d3c5be0f1beb04a2913e114f12',
      990000,
      0,
      0,
      0,
      null,
      null,
      '2026-12-05T12:11:57.546Z'::timestamptz,
      null
    );
    v_count := v_count + 1;
  else
    v_skip := v_skip + 1;
  end if;

  -- Key
  if not exists (select 1 from public.players where username_lower = lower('Key')) then
    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      'Key',
      'e2dffb5d9d00c50c3e6fdd9a4392586ea5d29d11336a822e39efcf3e138629f6',
      2191659115,
      48,
      18,
      194,
      $j${"ammo":0,"gear":{"bag":"bag4","rig":"rig3","grid":[{"h":1,"w":1,"x":4,"y":0,"id":"token","uid":"gmxizqve0kxij","value":32181,"rarity":2},{"h":2,"w":2,"x":0,"y":1,"id":"reactor","uid":"gmxizr1iuy2kp","value":75985,"rarity":3},{"h":1,"w":1,"x":1,"y":3,"id":"slime","uid":"gmxizrfj0qnck","value":76928,"rarity":3}],"vest":"vest4","helmet":null},"keys":{"up":"w","down":"s","left":"a","mute":"m","cycle":"q","knife":"v","pause":"escape","right":"d","smoke":"2","medkit":"1","reload":"r","ability":"shift","extract":"f","grenade":"g","interact":"e","inventory":"tab"},"mods":{"ar90":{},"dmr5":{"mag":"mag_xx","grip":"grip_f","sight":"sight_4x","stock":"stock_hv","barrel":"barrel_hb","muzzle":"comp2","tactical":"grip_fg"},"lmg9":{},"smg9":{"mag":"mag_xx","grip":"grip_f","sight":"sight_4x","stock":"stock_hv","barrel":"barrel_hb","muzzle":"supp3","tactical":"bipod"},"smg12":{},"pistol":{},"shot12":{},"sniper":{},"ak_grub":{"mag":"mag_drum","grip":"grip_v","sight":"sight_rd","stock":"stock_t","barrel":"barrel_hb","muzzle":"supp2","tactical":"grip_fg"},"nailgun":{},"rifle77":{"mag":"mag_drum"},"auto_shot":{}},"owner":"acct:key","stash":[{"id":"specimen","value":89544},{"id":"specimen","value":60496},{"id":"medkit_box","value":22545},{"id":"encrypted","value":93338},{"id":"core","value":71990},{"id":"scope_part","value":39633},{"id":"core","value":90701},{"id":"bolt","value":2293},{"id":"tape","value":1759},{"id":"bolt","value":2375},{"id":"crystal","value":2487},{"id":"cloth","value":2461},{"id":"wire","value":9048},{"id":"tape","value":2206},{"id":"bolt","value":2180},{"id":"lens","value":6398},{"id":"crystal","value":2396},{"id":"tape","value":1975},{"id":"chip","value":8685},{"id":"specimen","value":75915},{"id":"queen_gland","value":146414},{"id":"scope_part","value":28408},{"id":"tape","value":1952},{"id":"plate","value":6040},{"id":"chip","value":6684},{"id":"wax","value":6479},{"id":"mag","value":1898},{"id":"plate","value":6489},{"id":"tape","value":1883},{"id":"cloth","value":2502},{"id":"specimen","value":99511},{"id":"lens","value":11158},{"id":"tape","value":1894},{"id":"chip","value":10780},{"id":"battery","value":2155},{"id":"battery","value":2547},{"id":"plate","value":9447},{"id":"bandage","value":2180},{"id":"jar","value":1920},{"id":"toolbox","value":36881},{"id":"plate","value":8531},{"id":"crystal","value":2148},{"id":"bandage","value":2240},{"id":"chip","value":6942},{"id":"wire","value":10724},{"id":"mag","value":2468},{"id":"battery","value":2103},{"id":"bandage","value":2130},{"id":"bolt","value":2219},{"id":"crystal","value":1998},{"id":"battery","value":1885},{"id":"cloth","value":1740},{"id":"vial","value":29938},{"id":"jar","value":1964},{"id":"royal_seal","value":138456},{"id":"plate","value":8463},{"id":"cloth","value":2233},{"id":"plate","value":7579},{"id":"tape","value":1962},{"id":"bandage","value":2291},{"id":"enzyme","value":11501},{"id":"tape","value":1733},{"id":"vial","value":31963},{"id":"biochip","value":75408},{"id":"toolbox","value":37197},{"id":"vial","value":35292},{"id":"chip","value":10502},{"id":"toolbox","value":37390},{"id":"encrypted","value":74170},{"id":"jar","value":1804},{"id":"filter","value":6068},{"id":"crystal","value":2037},{"id":"tape","value":2541},{"id":"prototype","value":127599},{"id":"wire","value":7413},{"id":"wire","value":9520},{"id":"bandage","value":1708},{"id":"cloth","value":2299},{"id":"bandage","value":2309},{"id":"tape","value":3081},{"id":"battery","value":3039},{"id":"tape","value":2599},{"id":"wax","value":12876},{"id":"mag","value":3107},{"id":"crystal","value":3065},{"id":"filter","value":10693},{"id":"enzyme","value":9157},{"id":"cloth","value":2099},{"id":"biochip","value":82573},{"id":"vial","value":37157},{"id":"chip","value":9489},{"id":"alloy","value":71775},{"id":"chip","value":11243},{"id":"gear","value":5864},{"id":"mag","value":1943},{"id":"chip","value":12027},{"id":"chip","value":7525},{"id":"wax","value":7208},{"id":"bolt","value":1446},{"id":"bandage","value":1709},{"id":"token","value":27912},{"id":"cloth","value":2164},{"id":"slime","value":76430},{"id":"chip","value":9275},{"id":"bolt","value":2061},{"id":"bolt","value":1393},{"id":"reactor","value":87512},{"id":"enzyme","value":9069},{"id":"crystal","value":1925},{"id":"prototype","value":121382},{"id":"chip","value":10274},{"id":"chip","value":5311},{"id":"biochip","value":53466},{"id":"medkit_box","value":28469},{"id":"tape","value":1976},{"id":"gear","value":6024},{"id":"plate","value":4507},{"id":"bandage","value":1893},{"id":"gland","value":28166},{"id":"medkit_box","value":19953},{"id":"plate","value":7860},{"id":"filter","value":9149},{"id":"bandage","value":1388},{"id":"token","value":30646},{"id":"gear","value":10436},{"id":"enzyme","value":5921},{"id":"crystal","value":1716},{"id":"mag","value":1793},{"id":"prototype","value":145707},{"id":"scope_part","value":36960},{"id":"token","value":34282},{"id":"module","value":23269},{"id":"plate","value":7088},{"id":"enzyme","value":4812},{"id":"toolbox","value":18907},{"id":"enzyme","value":8946},{"id":"toolbox","value":27296},{"id":"cloth","value":1365},{"id":"relic","value":109135},{"id":"token","value":20856},{"id":"bolt","value":1536},{"id":"encrypted","value":62490},{"id":"token","value":24243},{"id":"wire","value":4488},{"id":"chip","value":7836},{"id":"mag","value":1388},{"id":"tape","value":1650},{"id":"cloth","value":1776},{"id":"crystal","value":1647},{"id":"enzyme","value":5223},{"id":"jar","value":1486},{"id":"wire","value":4521},{"id":"lens","value":5646},{"id":"mag","value":1259},{"id":"bolt","value":1636},{"id":"jar","value":1479},{"id":"bolt","value":1498},{"id":"cloth","value":1513},{"id":"cloth","value":1682},{"id":"jar","value":1531},{"id":"token","value":22495},{"id":"filter","value":3391},{"id":"jar","value":1911},{"id":"bolt","value":1535},{"id":"filter","value":6776},{"id":"alloy","value":79473},{"id":"wire","value":7150},{"id":"coin","value":26407},{"id":"specimen","value":90086},{"id":"wax","value":10421},{"id":"battery","value":2272},{"id":"core","value":61884},{"id":"gland","value":21272},{"id":"mag","value":2376},{"id":"crystal","value":1837},{"id":"prototype","value":141256},{"id":"reactor","value":90063},{"id":"core","value":99476},{"id":"prototype","value":136872},{"id":"biochip","value":92575},{"id":"gear","value":7209},{"id":"wax","value":8951},{"id":"bandage","value":2286},{"id":"toolbox","value":34444},{"id":"alloy","value":98194},{"id":"gland","value":29375},{"id":"enzyme","value":6803},{"id":"mag","value":2156},{"id":"crystal","value":2175},{"id":"filter","value":9727},{"id":"jar","value":2020},{"id":"chip","value":13196},{"id":"jar","value":1867},{"id":"bolt","value":1939},{"id":"bandage","value":1836},{"id":"filter","value":8644},{"id":"wire","value":5346},{"id":"plate","value":7088},{"id":"medkit_box","value":20239}],"stats":{"best":1126915,"loot":4494532,"kills":194,"raids":48,"earned":192139,"extracts":18,"bossKills":0},"worms":{"green":{"downed":false},"purple":{"downed":false},"yellow":{"downed":false}},"market":{"day":20261210,"seed":1,"bought":{"smoke":3,"medkit":3,"grenade":1}},"bgColor":null,"bgTheme":"default","credits":2191659115,"lastMap":0,"loadout":{"radar":false,"bonusHp":{"green":0,"purple":0,"yellow":0},"weapons":{"green":"rifle77","purple":"ak_grub","yellow":"smg9"},"accuracy":0,"ammoBonus":0,"armorTier":{"green":1,"purple":1,"yellow":1},"acidResist":0,"bonusArmor":{"green":0,"purple":0,"yellow":0},"carryBonus":0,"eliteArmor":1150,"eliteHelmet":750},"version":1,"lastDiff":2,"redeemed":["5d20e37b","a4c2e9fe"],"stashCap":199,"welcomed":true,"economyV2":true,"lastSaved":1797053687729,"ownedGear":["stash3","stash1","stash2"],"ownedMods":["barrel_hb","stock_hv","grip_fg","bipod","mag_drum","sight_rd","grip_v","supp2","stock_t","mag_xx","grip_f","sight_4x","flash1","comp2","comp1","supp3"],"activeWorm":"green","consumables":{"smoke":1,"medkit":4,"refill":5,"grenade":0},"reviveCount":11,"ownedWeapons":["rifle77","smg9","shot12","lmg9","auto_shot","sniper","pistol","ak_grub","ar90","smg12","dmr5","nailgun"],"tutorialDone":true,"unlockedMaps":["pipes","city","yard","nest","chapel","heart"],"noticesClosed":["site-move-2027"]}$j$::jsonb,
      '2026-12-12T05:34:40.270Z'::timestamptz,
      '2026-12-02T14:56:58.454Z'::timestamptz,
      '2026-12-12T05:34:40.270Z'::timestamptz
    );
    v_count := v_count + 1;
  else
    v_skip := v_skip + 1;
  end if;

  -- shiyukai_is_gay
  if not exists (select 1 from public.players where username_lower = lower('shiyukai_is_gay')) then
    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      'shiyukai_is_gay',
      'a1d841ec41c11d9d3776169d40c3e766418789e003cc6571437ba61fae3deb11',
      9864595,
      2,
      1,
      17,
      $j${"ammo":0,"gear":{"bag":"bag1","rig":null,"grid":[],"vest":null,"helmet":null},"keys":{"up":"w","down":"s","left":"a","mute":"m","cycle":"q","knife":"v","pause":"escape","right":"d","smoke":"2","medkit":"1","reload":"r","ability":"shift","extract":"f","grenade":"g","interact":"e","inventory":"tab"},"mods":{"ar90":{"mag":"mag_s","grip":"grip_v","sight":"sight_holo","stock":"stock_t","barrel":"barrel_m","muzzle":"supp1","tactical":"bipod"},"dmr5":{},"lmg9":{},"smg9":{},"shot12":{},"ak_grub":{},"rifle77":{}},"owner":"acct:shiyukai_is_gay","stash":[{"id":"prototype","value":105301},{"id":"reactor","value":78053},{"id":"scope_part","value":26870},{"id":"medkit_box","value":19138},{"id":"bandage","value":1600},{"id":"cloth","value":1774},{"id":"jar","value":1303},{"id":"crystal","value":1794},{"id":"cloth","value":1559},{"id":"gland","value":21385},{"id":"wire","value":3337},{"id":"filter","value":6917},{"id":"bolt","value":1461},{"id":"chip","value":9351},{"id":"coin","value":18611},{"id":"chip","value":9589},{"id":"mag","value":1436},{"id":"jar","value":1328},{"id":"bandage","value":1531},{"id":"jar","value":1857},{"id":"scope_part","value":25825},{"id":"wax","value":6444},{"id":"wax","value":3091},{"id":"crystal","value":1317},{"id":"battery","value":1795},{"id":"enzyme","value":5748},{"id":"bolt","value":1813},{"id":"mag","value":1818},{"id":"bolt","value":1358},{"id":"cloth","value":1356},{"id":"bolt","value":1227},{"id":"filter","value":3524},{"id":"vial","value":26096},{"id":"cloth","value":1581},{"id":"slime","value":65623},{"id":"bolt","value":1547},{"id":"chip","value":8027},{"id":"mag","value":1382},{"id":"gear","value":5485},{"id":"tape","value":1625},{"id":"battery","value":1589},{"id":"enzyme","value":8864},{"id":"mag","value":1738},{"id":"chip","value":9692},{"id":"crystal","value":1361},{"id":"token","value":16860},{"id":"filter","value":3773}],"stats":{"best":314530,"loot":524754,"kills":17,"raids":2,"earned":650,"extracts":1,"bossKills":0},"worms":{"green":{"downed":false},"purple":{"downed":false},"yellow":{"downed":true}},"market":{"day":20261211,"seed":1,"bought":{"ar90":1}},"bgColor":null,"bgTheme":"default","credits":9864595,"lastMap":0,"loadout":{"radar":false,"bonusHp":{"green":0,"purple":0,"yellow":0},"weapons":{"green":"ar90","purple":"shot12","yellow":"smg9"},"accuracy":0,"ammoBonus":0,"armorTier":{"green":1,"purple":1,"yellow":1},"acidResist":0,"bonusArmor":{"green":0,"purple":0,"yellow":0},"carryBonus":0,"eliteArmor":1150,"eliteHelmet":750},"version":1,"lastDiff":0,"redeemed":["a4c2e9fe"],"stashCap":99,"welcomed":true,"economyV2":true,"lastSaved":1797001946928,"ownedGear":[],"ownedMods":["supp1","barrel_m","sight_holo","grip_v","mag_s","stock_t","bipod"],"activeWorm":"green","consumables":{"smoke":1,"medkit":3,"grenade":3},"reviveCount":0,"ownedWeapons":["rifle77","smg9","shot12","ar90","auto_shot","lmg9","nailgun","sniper","ak_grub"],"tutorialDone":true,"unlockedMaps":["pipes"],"noticesClosed":[]}$j$::jsonb,
      '2026-12-11T15:12:32.938Z'::timestamptz,
      '2026-12-05T13:47:36.188Z'::timestamptz,
      '2026-12-11T15:12:32.938Z'::timestamptz
    );
    v_count := v_count + 1;
  else
    v_skip := v_skip + 1;
  end if;

  -- 联机测试
  if not exists (select 1 from public.players where username_lower = lower('联机测试')) then
    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      '联机测试',
      'f9ad6ecd138863441766ffaff89c930f5b7202967edecc38e5249c3b25e61aaf',
      2199000000,
      24,
      9,
      94,
      $j${"ammo":0,"gear":{"bag":"bag1","rig":null,"grid":[],"vest":null,"helmet":null},"keys":{"up":"w","down":"s","left":"a","mute":"m","cycle":"q","pause":"escape","right":"d","smoke":"2","medkit":"1","reload":"r","ability":"shift","extract":"f","grenade":"g","interact":"e","inventory":"tab"},"mods":{"smg9":{},"shot12":{},"rifle77":{}},"owner":"acct:联机测试","stash":[{"id":"lens","value":6325},{"id":"token","value":26761},{"id":"gear","value":8483},{"id":"bandage","value":1280},{"id":"scope_part","value":22732},{"id":"plate","value":6558},{"id":"lens","value":8544},{"id":"enzyme","value":7348},{"id":"tape","value":1820},{"id":"mag","value":1298},{"id":"wire","value":7751},{"id":"gland","value":16428},{"id":"prototype","value":102228},{"id":"lens","value":9555},{"id":"token","value":27100},{"id":"bandage","value":1409},{"id":"crystal","value":1291},{"id":"plate","value":5073}],"stats":{"best":261984,"loot":265525,"kills":94,"raids":24,"earned":800,"extracts":9,"bossKills":0},"worms":{"green":{"downed":false},"purple":{"downed":false},"yellow":{"downed":false}},"market":{"day":0,"seed":1,"bought":{}},"bgColor":null,"bgTheme":"default","credits":2199000000,"lastMap":2,"loadout":{"radar":false,"bonusHp":{"green":0,"purple":0,"yellow":0},"weapons":{"green":"rifle77","purple":"shot12","yellow":"smg9"},"accuracy":0,"ammoBonus":0,"armorTier":{"green":1,"purple":1,"yellow":1},"acidResist":0,"bonusArmor":{"green":0,"purple":0,"yellow":0},"carryBonus":0,"eliteArmor":0,"eliteHelmet":0},"version":1,"lastDiff":0,"redeemed":[],"stashCap":40,"welcomed":true,"economyV2":true,"lastSaved":1796382741905,"ownedGear":[],"ownedMods":[],"activeWorm":"green","consumables":{"smoke":1,"medkit":2,"grenade":2},"reviveCount":0,"ownedWeapons":["rifle77","smg9","shot12"],"tutorialDone":true,"unlockedMaps":["pipes","city","yard","nest","chapel"]}$j$::jsonb,
      '2026-12-04T11:12:26.843Z'::timestamptz,
      '2026-12-03T14:15:35.652Z'::timestamptz,
      '2026-12-04T11:12:26.843Z'::timestamptz
    );
    v_count := v_count + 1;
  else
    v_skip := v_skip + 1;
  end if;

  -- mjj
  if not exists (select 1 from public.players where username_lower = lower('mjj')) then
    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      'mjj',
      '7dce7a8a49dc62b6361c858ce57b38c5c3869f1ea49b20beeb0047d62c10056d',
      101392778,
      38,
      34,
      667,
      $j${"ammo":0,"gear":{"bag":"bag4","rig":"rig3","grid":[],"vest":"vest4","helmet":"helmet4"},"keys":{"up":"w","down":"s","left":"a","mute":"m","cycle":"q","knife":"v","pause":"escape","right":"d","smoke":"2","medkit":"1","reload":"r","ability":"shift","extract":"f","grenade":"g","interact":"e","inventory":"tab"},"mods":{"ar90":{},"dmr5":{},"lmg9":{},"smg9":{},"smg12":{},"shot12":{},"ak_grub":{"mag":"mag_drum","grip":"grip_f","sight":"sight_4x","stock":"stock_hv","barrel":"barrel_hb","muzzle":"supp3","tactical":"grip_fg"},"nailgun":{},"rifle77":{"mag":null,"grip":null,"sight":null,"stock":null,"barrel":null,"muzzle":null,"tactical":null}},"owner":"acct:mjj","stash":[],"stats":{"best":24808625,"loot":62638619,"kills":667,"raids":38,"earned":66011581,"extracts":34,"bossKills":0},"worms":{"green":{"downed":false},"purple":{"downed":false},"yellow":{"downed":false}},"market":{"day":20261211,"seed":1,"bought":{}},"bgColor":null,"bgTheme":"default","credits":101392778,"lastMap":0,"loadout":{"radar":false,"bonusHp":{"green":20,"purple":0,"yellow":0},"weapons":{"green":"ak_grub","purple":"shot12","yellow":"smg9"},"accuracy":0,"ammoBonus":0.5,"armorTier":{"green":1,"purple":1,"yellow":1},"acidResist":0.35,"bonusArmor":{"green":0,"purple":0,"yellow":0},"carryBonus":6,"eliteArmor":1150,"eliteHelmet":750},"version":1,"lastDiff":2,"redeemed":["5d20e37b","a4c2e9fe"],"stashCap":149,"welcomed":true,"economyV2":true,"lastSaved":1796968023619,"ownedGear":["bandolier","filter_mask","gland_core","stash3"],"ownedMods":["supp3","barrel_hb","sight_4x","grip_f","mag_drum","stock_hv","grip_fg","stock_h"],"activeWorm":"green","consumables":{"smoke":0,"medkit":49,"grenade":29},"reviveCount":1,"ownedWeapons":["rifle77","smg9","shot12","dmr5","nailgun","auto_shot","ak_grub","sniper","lmg9","smg12","pistol","ar90"],"tutorialDone":true,"unlockedMaps":["pipes","city","yard","nest","chapel","heart"],"noticesClosed":["site-move-2027"]}$j$::jsonb,
      '2026-12-11T05:47:04.901Z'::timestamptz,
      '2026-12-03T10:16:14.463Z'::timestamptz,
      '2026-12-11T05:47:04.901Z'::timestamptz
    );
    v_count := v_count + 1;
  else
    v_skip := v_skip + 1;
  end if;

  -- qw
  if not exists (select 1 from public.players where username_lower = lower('qw')) then
    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      'qw',
      '5146f0e314a2e15bb54c7d5fe7220c013941d8d5af109af47f38edd6cb70a53f',
      51399510,
      26,
      17,
      222,
      $j${"ammo":0,"gear":{"bag":"bag1","rig":null,"grid":[{"h":2,"w":2,"x":0,"y":0,"id":"specimen","uid":"gmxjp0wvo4i35","value":54981,"rarity":3}],"vest":null,"helmet":null},"keys":{"up":"w","down":"s","left":"a","mute":"m","cycle":"q","knife":"v","pause":"escape","right":"d","smoke":"2","medkit":"1","reload":"r","ability":"shift","extract":"f","grenade":"g","interact":"e","inventory":"tab"},"mods":{"ar90":{},"dmr5":{},"lmg9":{},"smg9":{},"shot12":{},"ak_grub":{},"rifle77":{"barrel":"barrel_hb"},"auto_shot":{}},"owner":"acct:qw","stash":[{"id":"encrypted","value":72340},{"id":"specimen","value":54981},{"id":"toolbox","value":33198}],"stats":{"best":18495425,"loot":42076950,"kills":222,"raids":26,"earned":41926731,"extracts":17,"bossKills":0},"worms":{"green":{"downed":false},"purple":{"downed":true},"yellow":{"downed":true}},"market":{"day":20261212,"seed":1,"bought":{}},"bgColor":null,"bgTheme":"black","credits":51399510,"lastMap":0,"loadout":{"radar":false,"bonusHp":{"green":0,"purple":0,"yellow":0},"weapons":{"green":"rifle77","purple":"shot12","yellow":"smg9"},"accuracy":0,"ammoBonus":0,"armorTier":{"green":1,"purple":1,"yellow":1},"acidResist":0,"bonusArmor":{"green":0,"purple":0,"yellow":0},"carryBonus":0,"eliteArmor":1150,"eliteHelmet":750},"version":1,"lastDiff":0,"redeemed":["5d20e37b"],"stashCap":99,"welcomed":true,"economyV2":true,"lastSaved":1797036393736,"ownedGear":[],"ownedMods":["barrel_s","barrel_m","barrel_l","barrel_hb"],"activeWorm":"green","consumables":{"smoke":0,"medkit":2,"grenade":3},"reviveCount":6,"ownedWeapons":["rifle77","smg9","shot12","dmr5","ar90","smg12","pistol","ak_grub"],"tutorialDone":true,"unlockedMaps":["pipes","city","yard","nest","chapel","heart"],"noticesClosed":["site-move-2027"]}$j$::jsonb,
      '2026-12-12T00:46:34.236Z'::timestamptz,
      '2026-12-03T12:10:15.633Z'::timestamptz,
      '2026-12-12T00:46:34.236Z'::timestamptz
    );
    v_count := v_count + 1;
  else
    v_skip := v_skip + 1;
  end if;

  -- 手游测试iphone
  if not exists (select 1 from public.players where username_lower = lower('手游测试iphone')) then
    insert into public.players (
      username, password_hash, credits, raids, extracts, kills,
      save_data, save_updated_at, created_at, last_login
    ) values (
      '手游测试iphone',
      '8088ef178893153bf4d46a2e95d973c13f93ad36a066c5d854418a651826d04a',
      990000,
      0,
      0,
      0,
      $j${"ammo":0,"gear":{"bag":"bag1","rig":null,"grid":[],"vest":null,"helmet":null},"keys":{"up":"w","down":"s","left":"a","mute":"m","cycle":"q","knife":"v","pause":"escape","right":"d","smoke":"2","medkit":"1","reload":"r","ability":"shift","extract":"f","grenade":"g","interact":"e","inventory":"tab"},"mods":{"smg9":{},"shot12":{},"rifle77":{}},"owner":"acct:手游测试iphone","stash":[],"stats":{"best":0,"loot":0,"kills":0,"raids":0,"earned":0,"extracts":0,"bossKills":0},"worms":{"green":{"downed":false},"purple":{"downed":false},"yellow":{"downed":false}},"market":{"day":0,"seed":1,"bought":{}},"bgColor":null,"bgTheme":"default","credits":990000,"lastMap":0,"loadout":{"radar":false,"bonusHp":{"green":0,"purple":0,"yellow":0},"weapons":{"green":"rifle77","purple":"shot12","yellow":"smg9"},"accuracy":0,"ammoBonus":0,"armorTier":{"green":1,"purple":1,"yellow":1},"acidResist":0,"bonusArmor":{"green":0,"purple":0,"yellow":0},"carryBonus":0,"eliteArmor":0,"eliteHelmet":0},"version":1,"lastDiff":0,"redeemed":[],"stashCap":40,"welcomed":true,"economyV2":true,"lastSaved":1796471265921,"ownedGear":[],"ownedMods":[],"activeWorm":"green","consumables":{"smoke":1,"medkit":2,"grenade":2},"reviveCount":0,"ownedWeapons":["rifle77","smg9","shot12"],"tutorialDone":true,"unlockedMaps":["pipes"],"noticesClosed":[]}$j$::jsonb,
      '2026-12-05T11:47:51.259Z'::timestamptz,
      '2026-12-05T11:39:33.055Z'::timestamptz,
      '2026-12-05T11:47:51.259Z'::timestamptz
    );
    v_count := v_count + 1;
  else
    v_skip := v_skip + 1;
  end if;

  raise notice '导入完成：新增 % 个账号，跳过 % 个已存在', v_count, v_skip;
end;
$migrate$;

-- 管理员密钥
insert into public.app_secrets (name, value)
values ('admin_key', '11Key')
on conflict (name) do nothing;

-- =========================================================
-- 核对结果
-- =========================================================
select
  username as "账号",
  credits as "信用点",
  raids as "出击",
  extracts as "撤离",
  kills as "击杀",
  case when save_data is null then '无' else '有' end as "存档",
  created_at as "创建时间",
  last_login as "最后登录"
from public.players
order by created_at;

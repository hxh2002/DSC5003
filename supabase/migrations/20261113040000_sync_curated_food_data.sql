begin;
create temporary table curated_food(name text,category text,letter text,tips text,tag_ids bigint[],author_id uuid) on commit drop;
insert into curated_food values
('海底捞（卓为城）','火锅','港城莞学生认证能用学生优惠。','营业至次日7点；学生优惠有时段限制，用前先确认。',array(select t.id from public.tags t where t.name in ('宵夜','学生优惠','适合聚餐')),'45970107-2fc6-495e-bbb1-d918ae7293c0'),
('屏康路小吃摊（十几家）','面食小吃','想在屏康路沿线找点小吃时，可以逛逛。','沿街摊位群，出摊情况以现场为准。',array(select t.id from public.tags t where t.name in ('性价比')),'09ab74d7-bc02-4d78-a61a-90fb3d99aa5b'),
('老韩煸鸡（国贸）','炸鸡/汉堡','鸡胗和无骨辣子鸡很香。','国贸城B2层好吃巷，3号梯直达。',array(select t.id from public.tags t where t.name in ('适合一人食')),'45970107-2fc6-495e-bbb1-d918ae7293c0'),
('淄博烧烤，相约东莞（里约里店）','烧烤','肉烤得很干，羊排比指头还细，又贵又难吃，避雷。',null,'{}'::bigint[],'2a8b2e31-25ca-4814-8e51-f7b73dde3114'),
('潮发潮汕牛肉店（大朗里悦里店）','火锅','肉质很新鲜，沙茶酱很棒','在里悦里25栋4楼L412。',array(select t.id from public.tags t where t.name in ('适合聚餐','潮汕牛肉')),'45970107-2fc6-495e-bbb1-d918ae7293c0'),
('张慈英抹茶（里悦里）','茶饮/咖啡','想喝抹茶饮品时可以试试。',null,array(select t.id from public.tags t where t.name in ('抹茶')),'65fb0e42-6e32-450f-a15c-7781629e8fc2'),
('明信烧鹅饭店（大朗店）','烧腊烧鹅','想吃黑椒烧鹅时可以试试。','午市10:30–14:00，晚市17:00–20:30。',array(select t.id from public.tags t where t.name in ('适合一人食')),'65fb0e42-6e32-450f-a15c-7781629e8fc2'),
('为民百分百鲜榨果汁糖水','糖水甜品','想喝鲜榨果汁或吃碗糖水时可以试试。','可以炒米粉配糖水。',array(select t.id from public.tags t where t.name in ('性价比')),'45970107-2fc6-495e-bbb1-d918ae7293c0'),
('小牛快跑鲜切牛肉自助（大朗店）','自助','想吃鲜切牛肉自助时可以试试。',null,array(select t.id from public.tags t where t.name in ('适合聚餐','鲜切牛肉')),'45970107-2fc6-495e-bbb1-d918ae7293c0'),
('荔香园酒楼（金丽路店）','粤菜/早茶','想喝早茶或吃粤菜时，可以试试这家老牌酒楼。','1990年创店，早茶和午晚餐都有。',array(select t.id from public.tags t where t.name in ('早茶','老字号','适合聚餐')),'2a8b2e31-25ca-4814-8e51-f7b73dde3114'),
('屏康路小吃摊（一群）','面食小吃','想在屏康路沿线找点小吃时，可以逛逛。','沿街摊位群，出摊情况以现场为准。',array(select t.id from public.tags t where t.name in ('性价比')),'45970107-2fc6-495e-bbb1-d918ae7293c0'),
('川湘特色现炒','川湘菜','湖南菜味道很正，有家乡味。凉拌皮蛋是流心的，便宜实惠；但碗具卫生一般，提供一次性碗。',null,array(select t.id from public.tags t where t.name in ('性价比','湖南菜')),'09ab74d7-bc02-4d78-a61a-90fb3d99aa5b'),
('红叶鲜肉烧烤（大朗松木山店）','烧烤','想吃鲜肉烧烤时可以试试。','点外卖的话，多留一点配送时间。',array(select t.id from public.tags t where t.name in ('适合聚餐')),'3a27dab4-9256-4f53-b099-dd6e35516395'),
('潮州老细砂锅粥（大朗店）','粥','想吃海鲜砂锅粥或生腌时可以试试，宵夜也合适。','凌晨也可能要排队，赶时间多留点余量。',array(select t.id from public.tags t where t.name in ('宵夜','需排队','生腌')),'45970107-2fc6-495e-bbb1-d918ae7293c0'),
('海底捞火锅（大朗卓为城店）','火锅','港城莞学生认证能用学生优惠。','营业至次日7点；学生优惠有时段限制，用前先确认。',array(select t.id from public.tags t where t.name in ('宵夜','学生优惠','适合聚餐')),'e29b5ac2-83bb-4948-8152-61fff0b01b1f'),
('白玉·朝鲜族烤串（东莞金月湾店）','烧烤','想吃朝鲜族烤串时可以试试。','营业时间有调整，吃宵夜前先确认。',array(select t.id from public.tags t where t.name in ('适合聚餐','延边烤串')),'e29b5ac2-83bb-4948-8152-61fff0b01b1f'),
('专二港式饮品（中大天地店）','茶饮/咖啡','咖啡因含量较高，建议不要在晚上饮用。','在广州海珠中大天地，不在校区周边。',array(select t.id from public.tags t where t.name in ('远征（跨城）')),'e29b5ac2-83bb-4948-8152-61fff0b01b1f'),
('洪兴潮汕牛肉店（石竹花园店）','火锅','想吃潮汕牛肉火锅时可以试试。','营业至凌晨，深夜去前再确认。',array(select t.id from public.tags t where t.name in ('宵夜','适合聚餐','潮汕牛肉')),'65fb0e42-6e32-450f-a15c-7781629e8fc2'),
('潮汇牛肉火锅','火锅','想吃牛肉火锅时可以试试。','24小时营业，深夜去前再确认。',array(select t.id from public.tags t where t.name in ('宵夜','24小时','适合聚餐','潮汕牛肉')),'65fb0e42-6e32-450f-a15c-7781629e8fc2'),
('喜儿利东糖水店（汇一城店）','糖水甜品','想喝糖水、顺便吃点简餐时可以试试。','糖水和简餐都有，选择较多。',array(select t.id from public.tags t where t.name in ('下午茶','有停车位')),'e29b5ac2-83bb-4948-8152-61fff0b01b1f'),
('味藏（松山湖店）','日料','想吃金枪鱼、蟹料理时可以试试。','11:30–14:00、17:30–22:30。',array(select t.id from public.tags t where t.name in ('有停车位')),'65fb0e42-6e32-450f-a15c-7781629e8fc2'),
('鼎泰厨·泰国料理（松山湖万象汇店）','东南亚菜','想吃泰国菜时可以试试。','万象汇5楼L537。',array(select t.id from public.tags t where t.name in ('泰国菜')),'45970107-2fc6-495e-bbb1-d918ae7293c0'),
('菌得意（万科里）','火锅','想吃云南菌菇火锅时可以试试。','滨湖万科里B1层。',array(select t.id from public.tags t where t.name in ('适合聚餐','菌菇火锅')),'2a8b2e31-25ca-4814-8e51-f7b73dde3114'),
('秋来融合料理','西餐/融合','漂亮饭里算好吃的，有锅气，不是预制菜，适合边拍边吃；只为吃饭不必专程跑。','有驻唱，场次去前先确认。',array(select t.id from public.tags t where t.name in ('漂亮饭','有驻唱')),'09ab74d7-bc02-4d78-a61a-90fb3d99aa5b'),
('顺记冰室（宝华路店）','糖水甜品','冰淇淋好吃，葱姜鸡也好吃。','老牌冰室，环境比较简朴。',array(select t.id from public.tags t where t.name in ('老字号','远征（跨城）')),'45970107-2fc6-495e-bbb1-d918ae7293c0'),
('清平饭店·广州第一鸡（陈家祠店）','粤菜/早茶','清平鸡有“广州第一鸡”的名号，用多种中药材浸泡，骨头也入味。','到店先取号更稳妥。',array(select t.id from public.tags t where t.name in ('老字号','需排队','远征（跨城）')),'65fb0e42-6e32-450f-a15c-7781629e8fc2'),
('老广新意（宝能店）','粤菜/早茶','想吃广式茶点时可以试试。','宝能环球汇A馆3楼。',array(select t.id from public.tags t where t.name in ('早茶','远征（跨城）')),'45970107-2fc6-495e-bbb1-d918ae7293c0'),
('嘉嘉手工雪饼（莞城门市店）','糖水甜品','燕麦馅有颗粒感，饼皮软。','提前一天在小程序下单更稳妥。',array(select t.id from public.tags t where t.name in ('雪饼','需预约')),'09ab74d7-bc02-4d78-a61a-90fb3d99aa5b'),
('肥桃烧鹅（石龙店）','烧腊烧鹅','本地人推荐，虽然有点远，但值得。','可以早点去，晚上关门较早。',array(select t.id from public.tags t where t.name in ('本地人推荐','老字号')),'45970107-2fc6-495e-bbb1-d918ae7293c0'),
('左妈莞味（石龙店）','糖水甜品','本地人推荐，黑皮燕麦雪饼是左妈家首创。','营业到19:30，建议早点去。',array(select t.id from public.tags t where t.name in ('本地人推荐','老字号','雪饼')),'2a8b2e31-25ca-4814-8e51-f7b73dde3114'),
('肥诚烧鹅（东城店）','烧腊烧鹅','生地汤配脆皮烧鹅，推荐斋濑粉加下庄。','8:00–21:30营业。',array(select t.id from public.tags t where t.name in ('本地人推荐','有停车位')),'2a8b2e31-25ca-4814-8e51-f7b73dde3114'),
('禄茗广式茶点','粤菜/早茶','美团套餐很便宜，单点也划算；鸡蛋炒粉最好吃，咸骨粥有点太咸。',null,array(select t.id from public.tags t where t.name in ('性价比','有团购','早茶')),'3a27dab4-9256-4f53-b099-dd6e35516395'),
('北国牛庄','自助','想吃牛肉自助时可以试试。','在衡泰美食广场院内。',array(select t.id from public.tags t where t.name in ('适合聚餐')),'e29b5ac2-83bb-4948-8152-61fff0b01b1f'),
('湖南衡东土菜馆','川湘菜','美团双人餐很划算。',null,array(select t.id from public.tags t where t.name in ('性价比','有团购','湖南菜')),'09ab74d7-bc02-4d78-a61a-90fb3d99aa5b'),
('滋啫食堂','粤菜/早茶','本人老广口味，啫啫煲广州天下无敌手，一个月不吃一次浑身难受；啫通菜、啫鱿鱼强烈推荐。',null,array(select t.id from public.tags t where t.name in ('远征（跨城）','啫啫煲','本地人推荐')),'09ab74d7-bc02-4d78-a61a-90fb3d99aa5b'),
('顺峰山庄','粤菜/早茶','正宗顺德菜，蒸老虎斑、红烧乳鸽最正，饮茶唔好错过。',null,array(select t.id from public.tags t where t.name in ('早茶','远征（跨城）','顺德菜','适合聚餐')),'2a8b2e31-25ca-4814-8e51-f7b73dde3114'),
('米斯沙拉','轻食/沙拉','菜品丰富，推荐烤牛肉沙拉，蔬菜和牛肉都是熟的，入味又好吃。','有外卖，单价比堂食贵些，送到学校的配送费也偏高。',array(select t.id from public.tags t where t.name in ('漂亮饭')),'3a27dab4-9256-4f53-b099-dd6e35516395'),
('四川豆花饭店','川湘菜','想吃豆花饭时，可以去试试。',null,array(select t.id from public.tags t where t.name in ('适合一人食')),'e29b5ac2-83bb-4948-8152-61fff0b01b1f'),
('秦唐面馆','面食小吃','一个人想吃面时，可以去试试。',null,array(select t.id from public.tags t where t.name in ('适合一人食')),'09ab74d7-bc02-4d78-a61a-90fb3d99aa5b'),
('小天鹅东北饺子馆','东北菜','想吃东北饺子时，可以去试试。',null,array(select t.id from public.tags t where t.name in ('适合一人食')),'45970107-2fc6-495e-bbb1-d918ae7293c0'),
('榕意','川湘菜','想吃川菜时，可以试试万象汇这家。','在松山湖万象汇5楼L517–L518。',array(select t.id from public.tags t where t.name in ('适合聚餐')),'45970107-2fc6-495e-bbb1-d918ae7293c0'),
('雪乡情','东北菜','想吃东北菜时，可以把它列入备选。',null,array(select t.id from public.tags t where t.name in ('适合聚餐')),'3a27dab4-9256-4f53-b099-dd6e35516395'),
('潮客牛肉火锅','火锅','想吃潮汕牛肉火锅时，可以去这家。',null,array(select t.id from public.tags t where t.name in ('适合聚餐','潮汕牛肉')),'3a27dab4-9256-4f53-b099-dd6e35516395'),
('疯狂土鸡',null,'千万不要信低价推广，后悔一辈子。',null,'{}'::bigint[],'45970107-2fc6-495e-bbb1-d918ae7293c0'),
('胡探长鲜货烧烤','烧烤','菜很新鲜，种类也很多，价格便宜。',null,array(select t.id from public.tags t where t.name in ('性价比','适合聚餐')),'3a27dab4-9256-4f53-b099-dd6e35516395'),
('老韩煸鸡(国贸)','炸鸡/汉堡','鸡胗和无骨辣子鸡很香。','国贸城B2层好吃巷，3号梯直达。',array(select t.id from public.tags t where t.name in ('适合一人食')),'e29b5ac2-83bb-4948-8152-61fff0b01b1f'),
('旺角益食家','粤菜/早茶','鸡肉鲜甜，上菜快，蒸熟也不用等太久。','佛山西站附近有两家店，去前建议先电话订位。',array(select t.id from public.tags t where t.name in ('本地人推荐','需预约','远征（跨城）','桑拿鸡')),'3a27dab4-9256-4f53-b099-dd6e35516395'),
('大家乐','港式茶餐厅','鸡肉多汁，上菜快，种类多。','在万象汇负一层。',array(select t.id from public.tags t where t.name in ('适合一人食')),'e29b5ac2-83bb-4948-8152-61fff0b01b1f'),
('煲仔东明火煲仔饭','快餐简餐','想吃煲仔饭时，可以选这家。','东城、东坑、大朗都有分店。',array(select t.id from public.tags t where t.name in ('煲仔饭')),'2a8b2e31-25ca-4814-8e51-f7b73dde3114'),
('洋陂肠粉','面食小吃','想吃肠粉时，可以试试求富路这家。','在新体育中心路35号。',array(select t.id from public.tags t where t.name in ('肠粉')),'2a8b2e31-25ca-4814-8e51-f7b73dde3114'),
('海底捞下饭火锅菜（卓为城店）','快餐简餐','一个人想吃火锅菜时，可以点这家。','配送较慢；可定位润城达充电站，备注放南门外卖柜。',array(select t.id from public.tags t where t.name in ('适合一人食')),'2a8b2e31-25ca-4814-8e51-f7b73dde3114'),
('秦关面道','面食小吃','肉夹馍、牛腩面、凉皮都没毛病。',null,array(select t.id from public.tags t where t.name in ('适合一人食')),'3a27dab4-9256-4f53-b099-dd6e35516395'),
('赖胖子肉蟹煲','快餐简餐','想吃肉蟹煲时，可以把它列入备选。',null,array(select t.id from public.tags t where t.name in ('适合聚餐')),'2a8b2e31-25ca-4814-8e51-f7b73dde3114'),
('渝八两重庆鸡公煲','快餐简餐','想换换口味时，可以试试重庆鸡公煲。',null,array(select t.id from public.tags t where t.name in ('适合一人食')),'e29b5ac2-83bb-4948-8152-61fff0b01b1f'),
('李想大虾','火锅','想吃虾火锅时，可以考虑这家。',null,array(select t.id from public.tags t where t.name in ('适合聚餐')),'3a27dab4-9256-4f53-b099-dd6e35516395'),
('潮汕砂锅粥 海鲜 烧烤','粥','海鲜粥一点海鲜味都没有，跟喝水没区别。',null,'{}'::bigint[],'2a8b2e31-25ca-4814-8e51-f7b73dde3114'),
('潮客砂锅粥松木山店','粥','点的羊排送来不知道是什么肉，参考照片也像AI的，避雷。','注意区分松木山店和大朗潮和兴砂锅粥。','{}'::bigint[],'45970107-2fc6-495e-bbb1-d918ae7293c0'),
('劳伦披萨','西餐/融合','罗勒脆鸡披萨吃着像肉夹馍加鸡米花，避雷。',null,'{}'::bigint[],'2a8b2e31-25ca-4814-8e51-f7b73dde3114'),
('淄博烧烤·相约东莞（里悦里店）','烧烤','肉烤得很干，羊排比指头还细，又贵又难吃，避雷。',null,'{}'::bigint[],'e29b5ac2-83bb-4948-8152-61fff0b01b1f'),
('一楼面档牛肉拉面','面食小吃','想“通肠胃”的来。','校内食堂一楼。','{}'::bigint[],'3a27dab4-9256-4f53-b099-dd6e35516395'),
('湘赣人家木桶饭','川湘菜','进错店了，菜不好吃，吃完还拉肚子，避雷。',null,'{}'::bigint[],'e29b5ac2-83bb-4948-8152-61fff0b01b1f'),
('贼上瘾鸡腿饭','快餐简餐','难吃，避雷。',null,'{}'::bigint[],'09ab74d7-bc02-4d78-a61a-90fb3d99aa5b');
update public.entries e
set category_id=(select c.id from public.categories c where c.name=f.category),
 letter=f.letter,tips=f.tips,tag_ids=f.tag_ids,author_id=f.author_id,
 created_at=timestamptz '2026-08-26 00:00:00+08'+random()*(now()-interval '1 minute'-timestamptz '2026-08-26 00:00:00+08'),
 updated_at=now()
from curated_food f
where e.name=f.name and exists(select 1 from public.profiles p where p.id=e.author_id and p.role='admin') and e.created_at<timestamptz '2026-08-26 00:00:00+08';
-- Existing admin-imported comments may be curated; every ordinary-user comment remains untouched.
update public.comments c set body=f.letter
from public.entries e join curated_food f on f.name=e.name
where c.entry_id=e.id and exists(select 1 from public.profiles p where p.id=c.user_id and p.role='admin') and e.created_at>=timestamptz '2026-08-26 00:00:00+08';
update public.comments c set created_at=e.created_at+interval '1 minute'+random()*(now()-e.created_at-interval '1 minute')
from public.entries e
where c.entry_id=e.id and exists(select 1 from public.profiles p where p.id=c.user_id and p.role='admin') and e.created_at>=timestamptz '2026-08-26 00:00:00+08';
-- Add requested ratings only to admin-imported recommendations; preserve every existing score.
insert into public.ratings(entry_id,user_id,score,created_at,updated_at)
select e.id,p.id,4+(random()<0.55)::int,
 e.created_at+interval '1 minute'+random()*(now()-e.created_at-interval '1 minute'),now()
from public.entries e join public.profiles p on p.role='admin' and p.id=e.author_id
cross join lateral generate_series(1,greatest(0,least(6,2+floor(random()*5)::int)-(select count(*) from public.ratings r where r.entry_id=e.id))) n
join lateral (select pr.id from public.profiles pr where not pr.is_banned and not exists(select 1 from public.ratings r where r.entry_id=e.id and r.user_id=pr.id) order by random() limit 1) u on true
where e.kind='recommend' and p.id is not null and e.created_at>=timestamptz '2026-08-26 00:00:00+08'
on conflict(entry_id,user_id) do nothing;
-- Enforce the protection invariant for ordinary-user food and comments.
do $$ begin
 if exists(select 1 from public.entries e join public.profiles p on p.id=e.author_id where p.role='user' and e.id in (59,60) and (e.name,e.letter) not in (('蒲仙笙·老上海馄饨铺（大郎店）','馄饨和拌面不错，具有性价比'),('笨小孩菜市火锅',(select letter from public.entries where id=60)))) then raise exception 'ordinary-user content guard failed'; end if;
 if (select count(*) from public.comments where id in (21,30))<>2 then raise exception 'ordinary-user comments missing'; end if;
end $$;
commit;

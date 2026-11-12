begin;

-- Keep category IDs stable where possible, and use tags for hotpot specialties.
update public.categories set name='茶饮/咖啡' where name='饮品';

insert into public.categories(name,hue,sort) values
 ('火锅',8,10),('麻辣烫/冒菜',15,20),('烧烤',22,30),('烧腊烧鹅',34,40),
 ('粤菜/早茶',46,50),('港式茶餐厅',58,60),('粥',88,70),('川湘菜',0,80),
 ('东北菜',205,90),('面食小吃',70,100),('快餐简餐',120,110),('炸鸡/汉堡',28,120),
 ('自助',285,130),('日料',220,140),('韩式料理',345,150),('东南亚菜',150,160),
 ('西餐/融合',260,170),('轻食/沙拉',110,180),('糖水甜品',330,190),('烘焙/面包',36,200),
 ('茶饮/咖啡',185,210)
on conflict(name) do update set hue=excluded.hue,sort=excluded.sort;

insert into public.tags(name,sort) values
 ('早餐',10),('早茶',20),('下午茶',30),('宵夜',40),('24小时',50),
 ('适合一人食',60),('适合聚餐',70),('适合约会',80),('漂亮饭',90),('远征（跨城）',100),
 ('性价比',110),('学生优惠',120),('有团购',130),('可外带',140),('有停车位',150),('素食友好',160),
 ('老字号',170),('本地人推荐',180),('必吃榜',190),('需排队',200),('需预约',210),('有驻唱',220),
 ('潮汕牛肉',300),('生腌',310),('鲜切牛肉',320),('延边烤串',330),('湖南菜',340),
 ('顺德菜',350),('啫啫煲',360),('桑拿鸡',370),('雪饼',380),('肠粉',390),
 ('煲仔饭',400),('菌菇火锅',410),('泰国菜',420),('抹茶',430)
on conflict(name) do update set sort=excluded.sort;

with source as (
 select id from public.categories where name='潮汕牛肉火锅'
), target as (
 select id from public.categories where name='火锅'
), marker as (
 select id from public.tags where name='潮汕牛肉'
)
update public.entries e
set category_id=target.id,
 tag_ids=array(select distinct u.tag_id from unnest(e.tag_ids||array[marker.id]) as u(tag_id))
from source,target,marker
where e.category_id=source.id;

delete from public.categories where name='潮汕牛肉火锅';

-- Location, delivery and incomplete-data states already have structured fields.
-- Generic dessert tags duplicate the remaining dessert category.
update public.entries e
set tag_ids=array(
 select u.tag_id from unnest(e.tag_ids) as u(tag_id)
 where not exists(
  select 1 from public.tags t
  where t.id=u.tag_id and t.name=any(array['校门口','外卖可达','待补充信息','甜品','糖水'])
 )
)
where e.tag_ids&&array(
 select id from public.tags where name=any(array['校门口','外卖可达','待补充信息','甜品','糖水'])
);

delete from public.tags where name=any(array['校门口','外卖可达','待补充信息','甜品','糖水']);

commit;

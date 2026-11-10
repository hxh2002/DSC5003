// 条目类型
export const KIND_LABELS = {
  recommend: '推荐信',
  avoid: '避雷帖'
};

// 审核状态
export const STATUS_LABELS = {
  pending: '待审核',
  published: '已发布',
  rejected: '已退回'
};

// 身份
export const IDENTITY_LABELS = {
  undergrad: '本科生',
  postgrad: '研究生',
  phd: '博士生',
  staff: '教职工',
  other: '其他'
};

// 排序
export const SORT_OPTIONS = [
  { value: 'recent', label: '最新提交' },
  { value: 'rating', label: '评分最高' },
  { value: 'rating_count', label: '评价最多' },
  { value: 'price_asc', label: '人均从低到高' },
  { value: 'price_desc', label: '人均从高到低' },
  { value: 'distance', label: '距离最近' }
];

// 距离
export const DISTANCE_OPTIONS = [
  { value: 1, label: '1km 内' },
  { value: 2, label: '2km 内' },
  { value: 5, label: '5km 内' },
  { value: 10, label: '10km 内' }
];

// 价格
export const PRICE_OPTIONS = [
  { value: 30, label: '¥30 以内' },
  { value: 50, label: '¥50 以内' },
  { value: 100, label: '¥100 以内' },
  { value: 200, label: '¥200 以内' }
];

// 评分维度
export const RATING_DIMENSIONS = [
  { key: 'taste', label: '口味' },
  { key: 'value', label: '性价比' },
  { key: 'vibe', label: '环境' }
];

# DSC5003 Video Recording Script｜视频拍摄脚本

**Project｜项目：SPACE-D — Local Food Discovery Platform｜周边美食研究计划**  
**Target length｜目标时长：About 7 minutes 10 seconds｜约 7 分 10 秒**  
**Flow｜展示顺序：Website → Code → GitHub → Supabase → Vercel → Cloudflare DNS → Test Results → Summary**

**English text is for recording. Chinese text is only for reference.**  
**英文用于口播。中文仅用于理解，不用朗读。**

## Before Recording｜录制前准备

1. 提前打开网站、GitHub、Vercel、Cloudflare 和 Supabase。
2. 在代码编辑器中打开脚本列出的三个文件，并定位到对应行。
3. 提前登录后台。确认 Vercel 最新部署成功。
4. 提前运行一次脚本中的 SQL。确认有结果，再开始录制。
5. 隐藏书签栏和桌面通知。浏览器页面放大到 110% 至 125%。
6. 用测试账号演示。遮住邮箱、邀请码、密码和后台密钥。
7. 不修改或删除真实数据。后台只展示和查询。
8. 在 Cloudflare 只查看 DNS 记录，不点击保存或删除。
9. 数据可能继续增加。数量以录制时的页面为准。

---

## 0:00–0:25｜Opening｜开场

### Screen Actions｜画面操作

打开 `https://space-d.com`。停留在首页。缓慢向下滚动一小段。

### English Voice-over｜英文口播

> Hello. We are the DSC5003 project team.
> Our project is SPACE-D, a local food discovery platform.
> It helps users find and discuss food near campus.
> We will show the website, the code, the database, and the deployment process.

### 中文对照（不朗读）

大家好。我们是 DSC5003 项目小组。我们的项目是周边美食研究计划。它帮助用户查找和讨论校园周边的美食。接下来，我们会展示网站、代码、数据库和部署过程。

---

## 0:25–1:25｜Website Features｜网站功能

### Screen Actions｜画面操作

1. 进入 Explore 页面。
2. 选择一个分类，再设置一个价格或商圈条件。
3. 点开一条结果，展示详情、图片和评论。
4. 展示评分或收藏按钮。不要提交测试内容。
5. 回到首页，打开随机选餐。抽取一次即可。

### English Voice-over｜英文口播

> This is the Explore page.
> Users can filter records by category, district, and price.
> Each record has details and images.
> Signed-in users can also rate, comment, and save favorites.
> New posts from regular users are reviewed before they appear publicly.
> Moderators handle this review step.
> The random pick page offers a quick choice when users do not know what to eat.

### 中文对照（不朗读）

这里是探索页面。用户可以按分类、商圈和价格筛选。每条记录都有详情和图片。登录用户还能评分、评论和收藏。普通用户的新投稿会先经过审核，然后才会公开。管理员负责审核。如果不知道吃什么，随机选餐可以快速给出一个选择。

---

## 1:25–2:30｜Frontend Code and Queries｜前端代码与查询

### Screen Actions｜画面操作

依次打开以下文件，并停在对应位置：

1. `src/lib/supabase.js`：第 3–20 行。
2. `src/services/entries.service.js`：第 5–46 行。
3. `src/services/interactions.service.js`：第 56–62 行。

每换一个文件，停顿一秒。不要快速滚动整份代码。

### English Voice-over｜英文口播

> The frontend uses Vue 3.
> This file creates the Supabase client and keeps the login session.
> Here is the list query.
> It first selects published records.
> It then adds filters for category, price, and distance.
> Finally, it sorts the results and loads them in pages.
> When a user changes a filter, the app sends a new query.
> Ratings use both the entry ID and the user ID.
> Together, they identify one rating.
> This prevents duplicate ratings by the same user on the same entry.

### 中文对照（不朗读）

前端使用 Vue 3。这个文件创建 Supabase 客户端，并保存登录状态。这里是列表查询。系统先选择已经公开的内容，再加上分类、价格和距离等条件。最后排序，并分页加载。用户改变筛选条件后，应用会发送新的查询。评分同时使用条目编号和用户编号。这两个编号一起确定一条评分，防止同一用户对同一条目留下重复评分。

---

## 2:30–3:20｜GitHub Repository｜GitHub 仓库

### Screen Actions｜画面操作

1. 打开仓库首页：`https://github.com/hxh2002/DSC5003`。
2. 展示 `src`、`supabase` 和 `.github` 三个目录。
3. 打开 `supabase/migrations`，展示按时间排列的迁移文件。
4. 打开 Actions，展示最近一次成功的数据库部署。

### English Voice-over｜英文口播

> Our source code is stored on GitHub.
> The src folder contains the frontend.
> The supabase folder contains database scripts.
> Each migration file records one database change.
> This gives us a clear history of schema changes.
> When these files are merged into the main branch, GitHub Actions deploys the database changes.
> Vercel deploys the frontend separately.
> These are two different deployment paths.

### 中文对照（不朗读）

源代码保存在 GitHub。`src` 目录放前端代码。`supabase` 目录放数据库脚本。每个迁移文件记录一次数据库变更。这样可以清楚看到数据库结构的变化。这些文件合入 main 分支后，GitHub Actions 会部署数据库变更。Vercel 单独部署前端。两者是不同的部署流程。

---

## 3:20–4:55｜Supabase Database and Access Rules｜数据库与权限

### Screen Actions｜画面操作

1. 打开 Supabase 的 Table Editor。
2. 依次展示 `entries`、`categories` 和 `ratings`。
3. 在 `ratings` 中标出 `entry_id`、`user_id` 和 `score`。
4. 打开 SQL Editor，运行下面的只读查询。
5. 打开 `entries` 的 RLS 规则页面。
6. 打开数据库函数 `save_entry`，只展示函数名和开头部分。
7. 展示 `entries_status_kind_created` 索引。可以在迁移文件中打开，不必在后台寻找。

### Read-only SQL｜只读查询

```sql
select status, kind, count(*) as total
from public.entries
group by status, kind
order by status, kind;
```

### English Voice-over｜英文口播

> The backend uses Supabase, with PostgreSQL as the main database.
> The entries table stores food records.
> Categories stores the category list.
> Ratings stores user scores.
> Comments, favorites, and later updates have their own tables.
> Foreign keys connect these tables.
> For example, a rating stores both an entry ID and a user ID.
> This SQL query groups entries by status and type.
> It runs directly on the live database.
> It only reads data.
> We also use row-level security, or RLS.
> These rules control which rows each user can read or change.
> A regular user cannot publish a post directly.
> The save_entry database function controls the save process.
> Access checks happen in the database, not only on the web page.
> Finally, this index supports the recent-content query.
> It matches status and type first.
> Then it reads records in time order.

### 中文对照（不朗读）

后端使用 Supabase，核心数据库是 PostgreSQL。`entries` 保存美食条目。`categories` 保存分类。`ratings` 保存用户评分。评论、收藏和后续补充各有自己的表。外键负责连接这些表。例如，一条评分同时保存条目编号和用户编号。这条 SQL 按发布状态和条目类型分组。它直接查询线上数据库，而且只读取数据。我们还使用行级安全规则，也就是 RLS。这些规则决定每个用户能读哪些行、能改哪些行。普通用户不能直接公开投稿。`save_entry` 数据库函数控制保存过程。因此，权限检查不只在网页里，也在数据库里。最后，这个索引支持最新内容查询。它先匹配状态和类型，再按时间顺序读取记录。

---

## 4:55–5:35｜Vercel Deployment｜Vercel 部署

### Screen Actions｜画面操作

1. 打开 Vercel 项目首页，展示 Production 状态。
2. 打开最近一次成功部署，展示构建结果。
3. 展示域名设置。
4. 展示环境变量的名称，不展示具体值。

### English Voice-over｜英文口播

> Vercel hosts the frontend.
> The project is connected to our GitHub repository.
> When the main branch changes, Vercel builds the site again.
> The build command is npm run build.
> The output is stored in the dist folder.
> This page shows the active production deployment and the public domain.
> The environment variables contain the public Supabase connection details.
> Database passwords and private keys are never placed in frontend code.

### 中文对照（不朗读）

Vercel 托管前端。这个项目连接 GitHub 仓库。main 分支更新后，Vercel 会重新构建网站。构建命令是 `npm run build`。生成的文件放在 `dist` 目录。这个页面显示当前正式部署和公开域名。环境变量保存 Supabase 的公开连接信息。数据库密码和私密密钥不会放进前端代码。

---

## 5:35–6:10｜Cloudflare DNS｜域名解析

### Screen Actions｜画面操作

1. 打开 Cloudflare，进入 `space-d.com` 的 **DNS → Records**。
2. 指向当前主域名使用的记录。
3. 展示 **Proxy status** 和 **TTL**，不要修改任何值。
4. 如果记录较多，用搜索框只保留主域名相关记录。

### English Voice-over｜英文口播

> Cloudflare manages DNS for space-d.com.
> DNS connects our domain name to the hosting service.
> These records direct visitors to the Vercel deployment.
> The proxy status controls whether traffic passes through Cloudflare.
> DNS only directs visitors.
> It does not store project data.
> The application data remains in Supabase.

### 中文对照（不朗读）

Cloudflare 管理 `space-d.com` 的 DNS。DNS 把域名连接到网站托管服务。这些记录把访问者引导到 Vercel 部署。代理状态决定流量是否经过 Cloudflare。DNS 只负责引导访问，不保存项目数据。应用数据仍保存在 Supabase。

---

## 6:10–6:45｜Test Results｜测试结果

### Screen Actions｜画面操作

打开最终报告的第 5 页。展示索引测试表和性能曲线。鼠标指向横轴和两条曲线。

### English Voice-over｜英文口播

> We also tested query performance.
> The test uses generated data, from ten thousand to five hundred thousand rows.
> These timings measure the database only.
> They do not include page loading.
> In this local test, the index reduced the amount of scanned data.
> The full method, data, and charts are included in the report.

### 中文对照（不朗读）

我们还测试了查询效率。测试使用生成的数据，规模从一万行到五十万行。这里记录的是数据库时间，不包含网页加载时间。在这项本地测试中，索引减少了需要扫描的数据。完整方法、数据和图表都放在报告中。

---

## 6:45–7:10｜Summary｜总结

### Screen Actions｜画面操作

回到网站首页。停留在项目标志和主要数据上。

### English Voice-over｜英文口播

> To summarize, SPACE-D is more than a web interface.
> It has real data tables, login workflows, and access rules.
> The website, source code, and database are deployed.
> User content is stored and can be queried again.
> That completes our demonstration.
> Thank you for watching.

### 中文对照（不朗读）

总结一下，SPACE-D 不只有网页界面。它有真实的数据表、登录流程和权限规则。网站、代码和数据库都已经部署。用户的内容会保存下来，并能再次查询。我们的展示到这里。感谢观看。

---

## Recording Tips｜录制时注意

- 每句英文读完再点击下一块内容。
- 代码只讲当前高亮的几行，不逐行朗读。
- 页面加载时暂停讲解，不要反复点击。
- 不要朗读中文对照。
- 如果超过八分钟，先删去随机选餐，不删查询、权限和 DNS 部分。
- 如果口播失误，停顿两秒，再从当前短句重说。

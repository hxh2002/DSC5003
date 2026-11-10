# 部署指南：GitHub + Vercel + Supabase

## 1. 部署边界与准备

本项目是 Vue 3 / Vite 单页应用：Vercel 托管 `dist` 静态文件，浏览器通过 Supabase 客户端访问 Auth、Postgres 与 Storage。

- GitHub → Vercel 集成自动部署 **Web 代码**；GitHub Actions 通过 CLI 执行 **数据库迁移**。二者独立运行，没有默认的先后依赖。
- 这不是数据库数据同步：不会把本地用户、帖子、评论、图片或 Auth 账号同步到线上。迁移中的显式初始化数据会执行，但业务数据与 Storage 文件需要单独规划导入、备份与恢复。
- `.github/workflows/supabase.yml` 仅执行 `link` 与 `db push`，不推送 Auth 控制台设置，不上传文件，也不执行 `seed.sql`（没有使用 `--include-seed`）。
- `supabase/config.toml` 中的 `project_id = "cityu-dg-food-research"` 是本地项目标识，不是线上 Project ref；其中 localhost Auth URL 也不会被本工作流同步到云端。
- 需要：GitHub 仓库及 Actions 权限、Vercel 项目权限、Supabase 项目管理权限、可用的邮件 SMTP、支持当前 Vite 的 Node.js（建议使用受支持的 Node.js 22 LTS）。
- 当前仅准备了配置与指导。缺少实际平台授权、项目、Secrets、前端环境变量、域名及邮件配置时，无法实际上线或证明线上验收通过。本次不提交代码、不连接或变更远端。

## 2. 配置 GitHub Actions 的 Secrets

在 GitHub 仓库 **Settings → Secrets and variables → Actions → New repository secret** 创建：

| Secret | 获取方式 | 用途 |
| --- | --- | --- |
| `SUPABASE_ACCESS_TOKEN` | Supabase 账号设置 → Access Tokens，生成个人访问令牌 | CLI 管理 API 鉴权；使用对目标项目有权限的账号 |
| `SUPABASE_DB_PASSWORD` | 创建目标 Supabase 项目时设置的数据库密码；遗失时在项目 Database 设置重置，并更新其他使用者 | CLI 连接远端 Postgres；不是登录账号密码，也不是 API key |
| `SUPABASE_PROJECT_ID` | 项目 Settings → General 中的 Project ID / Reference ID；通常也是 `https://<project-ref>.supabase.co` 的 `<project-ref>` | `supabase link --project-ref` 绑定目标项目，不填项目显示名称或完整 URL |

不要把上述凭据放进源码、`.env.example`、日志或任何 `VITE_*` 变量。令牌仅赋予必要项目权限，泄漏后立即撤销并轮换。

工作流具有只读 `contents` 权限；同一生产库的迁移串行运行，且不会主动取消已在执行的迁移。CLI 固定使用已检查的 `3.1.0`，避免 `latest` 自动升级引入不兼容配置。只在 `main` 分支 push 且 `supabase/migrations/**`、`supabase/config.toml` 或工作流自身变动时自动运行，也允许手动触发；手动选择非 `main` 分支会跳过作业。保护 `main` 分支并审查迁移，避免未经审核的 SQL 获得数据库权限。

## 3. 首次建库：优先运行 Actions，不要重复手工执行 SQL

1. 新建空白 Supabase 项目，准备前述 Secrets。
2. 将代码提交到自己的 GitHub 仓库并合入 `main`（由维护者操作）。若这次 push 未命中迁移路径，或第一次运行时 Secrets 尚未配置，进入 **Actions → Supabase migrations → Run workflow → main** 手动运行。
3. 确认 `Check required secrets`、`Link Supabase project`、`Apply pending migrations` 全部成功，再继续开放网站。
4. 当前已经核实存在的初始迁移是 `supabase/migrations/20261110000000_initial.sql`，版本号为 **`20261110000000`**。不要再去 SQL Editor 执行 `supabase/schema.sql` 或同一初始迁移，否则会因重复建表、策略或函数而失败。
5. 迁移包含表、函数、RLS、`avatars` / `covers` 桶及分类等基础数据；空站没有真实帖子是正常的。

### 如果此前已经手工执行了初始 SQL

先暂停自动迁移，核对手工执行的 SQL 与当前迁移是否一致、是否完整成功（包括触发器、权限、桶和初始化数据），并备份现有数据库。**不能仅因为某些表已存在就标记成功**。若只有部分对象或不同版本，需要先制定差异修复迁移，不要盲目 repair，也不要重置生产数据库。

安装 Supabase CLI（例如 macOS 使用 `brew install supabase/tap/supabase`），在仓库根目录执行以下命令。所需环境变量应通过可信的凭据管理方式注入当前终端，不要把真实值写入文件或命令历史：

```sh
supabase link --project-ref "$SUPABASE_PROJECT_ID"
supabase migration list --linked
# 仅在核实远端完整等价且历史缺失后执行：
supabase migration repair 20261110000000 --status applied --linked
supabase migration list --linked
supabase db push --linked --dry-run
```

CLI 需使用 `SUPABASE_ACCESS_TOKEN`、`SUPABASE_DB_PASSWORD` 完成鉴权。`migration repair --status applied` **只修正迁移历史，不执行 SQL，也不验证结构一致性**。确认本地与远端历史一致后再恢复 Actions。将来若迁移文件版本变化，请以实际文件名和远端历史为准，不要直接照搬此版本号。

后续变更新增 `supabase/migrations/<唯一时间戳>_<说明>.sql`，不要修改已经部署的迁移。先在隔离环境验证并备份，再合入 `main`。迁移失败时先查明事务与历史状态，不反复手工执行整份 SQL；回退通常需要新的前向修复迁移。Vercel 回退不会回退数据库。

## 4. 配置 Supabase Auth 与邮件

在云端 Supabase 控制台 **Authentication → URL Configuration** 配置，而不是只修改本地 TOML：

- **Site URL**：首次引导管理员时暂用 `http://localhost:5173`；正式上线后改为最终的 `https://你的域名`。
- **Redirect URLs**：按实际使用加入 `http://localhost:5173/reset-password`、`http://127.0.0.1:5173/reset-password` 以及 `https://你的域名/reset-password`；如有必要加入受信任的站点根地址。
- 当前注册没有传 `emailRedirectTo`，确认注册邮件的返回地址依赖 Site URL；忘记密码显式使用当前站点的 `/reset-password`，因此该精确 URL 必须在允许列表。
- 预览域名若需要测试认证，逐个允许受信任域名；不要为生产项目开放任意域名通配。测试 / Preview 尽量连接独立 Supabase 项目。

在 Auth 邮件设置开启 Email 登录 / 注册和邮箱确认，配置 **自定义 SMTP** 的 host、port、用户名、密码、发件地址 / 名称，并按供应商要求验证域名的 SPF / DKIM 等。检查邮件模板的确认链接、限流和投递情况；Supabase 默认邮件服务限制较多，不应视作生产 SMTP。SMTP 密码仅存于 Supabase 配置，不进入 Vercel 前端变量。先实测注册确认、重发及密码找回，再对外开放。

## 5. 首管理员：先本地连接线上库完成注册

**重要：初始迁移会把第一个成功创建的 Auth 用户自动设为管理员，无须邀请码；后续账号需要有效邀请码。邮箱尚未确认时，账号创建触发器也已执行。公开网站前存在首管理员被抢注的风险。**

建议在迁移完成后、Vercel 公开部署前执行：

1. 不公开项目 URL / 客户端 key，不提前发布可注册的线上页面。线上 Supabase Auth 仍是公网服务，仅隐藏网页并非绝对访问控制，应尽量缩短引导窗口并限制接触凭据的人员。
2. 在本地新建被忽略的 `.env.local`，按 `.env.example` 填入目标线上项目的 URL 和公开 key；运行 `npm ci`、`npm run dev`，使用 `http://localhost:5173` 打开 `/register`。
3. 由可信维护者用自己的邮箱注册首账号并完成确认，再登录验证 `/admin` 权限。确认数据库 `profiles` 中该账号 `role = 'admin'`，并安全保存账号及恢复方式。
4. 拿到管理员邀请码后，用第二个邮箱测试受邀注册，确认普通账号不能访问管理功能。不要为重做首注册删除所有用户：迁移中的持久引导标记不会因此复位。
5. 将云端 Site URL 改为正式地址，再发布 / 开放线上站点。若发现陌生用户已成为首管理员，立即停止开放并调查，不要直接继续部署。

## 6. GitHub → Vercel 自动部署 Web

1. 在 Vercel 选择 **Add New → Project → Import Git Repository**，授权并导入目标 GitHub 仓库。Root Directory 为仓库根目录，Framework Preset 选择 **Vite**。
2. Build Command 为 `npm run build`，Output Directory 为 `dist`；依赖可使用 `npm ci`（仓库已提供 `package-lock.json`）。Production Branch 设为 **main**。
3. 首次 Deploy 前，在项目 **Settings → Environment Variables** 配置：

   | 变量 | 值 |
   | --- | --- |
   | `VITE_SUPABASE_URL` | Supabase 项目 Connect / API 设置中的 Project URL，例如 `https://<project-ref>.supabase.co` |
   | `VITE_SUPABASE_ANON_KEY` | 同一项目 API Keys 中的公开 `anon` key 或新式 `sb_publishable_...` key；现有代码使用此变量名，即便填 publishable key 也不改名 |

   **绝不能填 `service_role` 或 `sb_secret_...` key**。所有 `VITE_*` 变量都会被编译进浏览器代码，公开 key 的安全依赖正确的 RLS 和授权策略，而不是隐藏变量名。
4. 为 Production 配置正式项目；Preview / Development 根据需要使用隔离项目，不要默认让每个预览部署写入生产库。Vite 在构建时注入变量，修改后需要 **Redeploy** 才会生效。
5. 确认数据库迁移、首管理员与邮件配置已完成后再 Deploy，绑定自定义域名，依照 Vercel 提示配置 DNS / HTTPS，并同步更新 Supabase Site URL 与 Redirect URLs。
6. 之后 `main` 的提交自动触发 Production Web 构建，其他分支 / PR 通常生成 Preview。前端部署并不等待数据库 Actions；跨前后端版本的变更应先合入向后兼容的数据库迁移，确认成功，再发布依赖它的前端。

`vercel.json` 将 Vue history 深链交给 `index.html`，现有静态文件优先正常提供；仅 Vite 带内容哈希的 `/assets/*` 使用一年 immutable 缓存，不给 HTML 设置长期缓存。不要把无哈希的可变文件放进该路径。`.gitignore` 不提交依赖、构建产物、各环境 `.env`、本地 Supabase / Vercel 缓存及 `.qa`，保留 `.env.example`。已经被 Git 跟踪的敏感文件不会因忽略规则自动移除，需要维护者核查历史并轮换泄漏凭据。

## 7. 上线验收清单

- [ ] GitHub Secrets 已设置，目标 Project ref 正确；迁移工作流成功，迁移历史无缺失，未重复执行初始 SQL。
- [ ] Vercel Production 构建成功，前端 URL / 公开 key 指向同一项目，无 service-role / secret key 外泄；变量更新后已重新部署。
- [ ] 首管理员由可信维护者持有，第二个受邀账号为普通用户；未登录 / 普通用户不能越权执行管理操作，RLS 生效。
- [ ] Site URL / Redirect URLs 与当前 HTTPS 域名一致；注册确认、重发、登录 / 退出、找回密码与 `/reset-password` 全链路实测通过。
- [ ] 直接打开或刷新 `/explore`、`/entry/<实际ID>`、`/admin`、`/reset-password` 不出现 Vercel 404；未知路由显示应用自己的未找到页面。
- [ ] JS / CSS 的响应类型正确、带长期缓存；HTML 不被长期锁定，发布后能获取新版本。
- [ ] 管理员维护分类、用户投稿、审核发布、评论 / 评分 / 收藏按权限工作；封禁及他人数据访问受限。
- [ ] 头像与封面上传 / 展示成功，`avatars` / `covers` 的大小、类型与路径策略有效；真实数据与文件未误认为会自动从本地同步。
- [ ] 数据库备份 / 恢复方案、邮件额度、项目配额和失败通知已安排。迁移失败不视作 Web 部署成功即完成上线；缺凭据或平台配置的项目不勾选验收通过。

# 高三冲刺学习看板 · 正式发布版（含注册登录）

完全独立的学习看板：静态网页托管在 GitHub Pages，数据保存在你自己的 Supabase 云端数据库。不依赖 WorkBuddy。带**邮箱注册登录**，每个用户的数据互相隔离、只有自己能看到，题库/答案则是所有用户共享。

包含 6 大模块：成绩趋势、任务管理、错题本、试卷题库、答案解析、题库资源。支持从题库一键选题到错题本，也支持**在网页上直接上传试卷 PDF 自动解析入库**，错题本可**一键导出 Word（.docx）**。

页面已按模块拆成多个独立 HTML：成绩=`index.html`、任务=`tasks.html`、错题=`mistakes.html`、题库=`bank.html`、答案=`answer.html`、资源=`lib.html`。样式集中在 `css/style.css`，公共逻辑在 `js/core.js`，各页面逻辑在 `js/page-*.js`。发布时**必须把所有文件上传**（含 css、js、vendor 子目录），保持目录结构不变。

---

## 一、创建 Supabase 数据库（约 5 分钟）

Supabase 免费额度对个人学习看板完全够用。

1. 打开 [supabase.com](https://supabase.com/)，用 GitHub 账号登录，点 **New project**
2. 填写项目名（如 `gaokao-dashboard`）、数据库密码（自己记牢）、区域选 `Southeast Asia (Singapore)` 或离你近的，点创建，等 1~2 分钟初始化
3. 配置邮箱注册（左侧 **Authentication → Providers → Email**）：
   - 确保 **Enable email provider** 是开启的
   - 把 **Confirm email** 关掉（这样注册后可直接登录，不用去邮箱点确认链接）
4. 左侧菜单点 **SQL Editor** → **New query**
   - 打开本项目的 `sql/schema.sql`，把全文复制进去，点 **Run** 执行（建表 + 数据隔离策略）
   - 再新建 query，把 `sql/seed.sql` 复制进去执行（导入你现有的题库题目）
   - **如果你已经执行过旧版 schema.sql**：再新建 query，把 `sql/patch_bank_insert.sql` 复制进去执行一次（开放网页上传入库权限，不影响原有数据隔离）。新库用最新 schema.sql 则无需此步。
5. 左侧点 **Project Settings → API**，记下两个值：
   - **Project URL**（形如 `https://abcdefg.supabase.co`）
   - **anon public** 密钥（以 `eyJ` 开头的一长串）

> `anon public` 是公开公钥，放在前端是安全的。**千万不要**用 `service_role` 密钥。

## 二、填入配置

用文本编辑器打开 `config.js`，把开头两个值替换成你自己的：

```js
window.GK_CONFIG = {
  SUPABASE_URL: "https://你的项目.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGci...你的anon公钥",
  ...
```

## 三、发布到 GitHub Pages

1. 在 [GitHub](https://github.com/) 新建一个仓库，比如 `gaokao-dashboard`
2. 把本项目所有文件上传到仓库（网页上传或 `git push` 均可）
3. 仓库页面点 **Settings → Pages**
   - Build and deployment → Source 选 **Deploy from a branch**
   - Branch 选 `main`，目录选 `/ (root)`，点 Save
4. 等 1~2 分钟，访问地址形如：`https://你的用户名.github.io/gaokao-dashboard/`

> 如果仓库建在用户名下且名字是 `用户名.github.io`，那么网址就是 `https://用户名.github.io`，且 Source 同样选 main/root。

## 四、本地先预览（可选）

不想先建数据库也能先看页面长什么样：直接双击 `index.html` 用浏览器打开即可（未配置数据库时会以空数据展示并给出提示）。配好 Supabase 后即可正常读写。

---

## 常见问题

**Q：数据会被别人看到吗？**
A：不会。已接入注册登录 + 行级隔离：每个人只能看到自己的成绩、任务、错题（数据库 RLS 策略强制隔离，别人即使拿到网址也看不到你的数据）。只有试卷题库和答案是所有用户共享的公共内容。

**Q：注册后为什么要登录才能用？**
A：因为数据按用户隔离，系统需要知道你是谁。首次使用点「注册」，填邮箱和密码即可；之后打开会自动登录。忘记密码可在 Supabase 控制台重置。

**Q：可以多人各用各的账号吗？**
A：可以。每个账号的数据完全独立，适合同学之间各自记录。题库是共享的，大家都能看到同一批试卷题目。

**Q：更新了数据，页面要重新发布吗？**
A：不用。数据存在 Supabase，页面只是读取。刷新浏览器即可看到最新数据。

**Q：怎么在网站上上传试卷并解析？**
A：打开「试卷题库」→ 点顶部「⬆️ 上传试卷 PDF，自动解析入库」→ 填试卷名称、选科目、选 PDF 文件 → 点「解析试卷」。文字版 PDF 会直接提取文字；扫描版/图片型 PDF 勾选「强制用 OCR 识别」（会联网下载中文语言包，首次较慢）。解析后会列出可编辑的题目表格，核对无误后勾选、点「确认入库」即可写入共享题库。图形题的文字层可能不完整，建议对照原卷修正。上传需先登录，且需先执行 `sql/patch_bank_insert.sql` 开放写入权限。

**Q：以后新增试卷怎么办？**
A：两种方式：① 推荐直接在网页上上传解析（见上）；② 或把试卷发给我解析，我生成 INSERT 语句你在 SQL Editor 执行。注意 **seed.sql 不要重复执行**：每执行一次就会追加一批题目。万一执行多了导致题目重复（例如 20 题执行 3 次变成 60 题），页面已自动按「试卷 + 题号」去重显示；要彻底清理数据库里的重复记录，请在 SQL Editor 执行一次 `sql/dedupe.sql`（幂等，可安全重复执行）。

**Q：题库页面为什么是一套套试卷，而不是一长串题目？**
A：题库按「整套试卷」为单位组织：页面先列出试卷卡片（显示科目、题数、答案进度、含图数），点开卡片才展开该试卷下的各题。可用「展开全部/收起全部」快速切换，也可按试卷、题型、含图、关键词筛选。

**Q：为什么选 GitHub Pages + Supabase？**
A：GitHub Pages 免费托管静态网页（无后端），Supabase 提供免费云数据库和 REST 接口，两者结合零服务器成本、免运维。

---

## 文件说明

| 文件 | 作用 |
|---|---|
| `index.html` / `tasks.html` / `mistakes.html` / `bank.html` / `answer.html` / `lib.html` | 六个独立页面，顶部导航互相跳转 |
| `css/style.css` | 全站样式（各页面共用） |
| `js/core.js` | 公共核心层：数据访问、工具函数、启动流程（各页面共用） |
| `js/page-*.js` | 各页面专属交互逻辑 |
| `js/export-word.js` | 错题本导出 Word 逻辑 |
| `config.js` | ⭐ 你唯一需要修改的文件：填 Supabase 地址和公钥 |
| `supabase-adapter.js` | 数据适配层：把页面读写翻译成 Supabase REST 调用，携带登录令牌 |
| `auth.js` | 注册/登录/登出与会话管理（六个页面共用登录态） |
| `pdf-parser.js` | 前端试卷解析核心（文字层提取 + OCR + 切题逻辑） |
| `vendor/` | 本地化的 pdf.js / tesseract.js / docx.js，避免依赖外链 CDN 稳定性 |
| `sql/schema.sql` | 建表 + 数据隔离安全策略脚本（含题库写入权限） |
| `sql/seed.sql` | 题库数据迁移脚本（⚠️ 只执行一次，重复执行会产生重复题目） |
| `sql/dedupe.sql` | 题库去重脚本：seed 执行多了导致题目重复时，执行它清理（幂等） |
| `sql/patch_bank_insert.sql` | 补丁：给已部署的旧库开放网页上传入库权限（幂等） |

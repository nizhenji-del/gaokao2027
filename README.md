# 高三冲刺学习看板 · 正式发布版（含注册登录）

完全独立的学习看板：静态网页托管在 GitHub Pages，数据保存在你自己的 Supabase 云端数据库。不依赖 WorkBuddy。带**邮箱注册登录**，每个用户的数据互相隔离、只有自己能看到，题库/答案则是所有用户共享。

包含 6 大模块：成绩趋势、任务管理、错题本、试卷题库、答案解析、题库资源。支持从题库一键选题到错题本。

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

**Q：以后新增试卷怎么办？**
A：把试卷发给我解析，我生成新的 INSERT 语句，你在 Supabase SQL Editor 执行一次即可导入题库。

**Q：为什么选 GitHub Pages + Supabase？**
A：GitHub Pages 免费托管静态网页（无后端），Supabase 提供免费云数据库和 REST 接口，两者结合零服务器成本、免运维。

---

## 文件说明

| 文件 | 作用 |
|---|---|
| `index.html` | 看板主页面（全部界面和交互，含登录界面） |
| `config.js` | ⭐ 你唯一需要修改的文件：填 Supabase 地址和公钥 |
| `supabase-adapter.js` | 数据适配层：把页面读写翻译成 Supabase REST 调用，携带登录令牌 |
| `auth.js` | 注册/登录/登出与会话管理 |
| `sql/schema.sql` | 建表 + 数据隔离安全策略脚本 |
| `sql/seed.sql` | 题库数据迁移脚本 |

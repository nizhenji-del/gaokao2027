/* ============================================================
 * 高三冲刺学习看板 - 配置文件
 * ------------------------------------------------------------
 * 你只需要在 Supabase 创建项目后，把下面两个值替换成你自己的：
 *   1. SUPABASE_URL  = 你的项目 URL（形如 https://abcdefgh.supabase.co）
 *   2. SUPABASE_ANON_KEY = 你的 anon public 公钥（以 eyJ 开头的一长串）
 *
 * 在哪里找：Supabase 控制台 → 左侧 Project Settings → API
 *   - Project URL        → 填到 SUPABASE_URL
 *   - anon / public key  → 填到 SUPABASE_ANON_KEY
 *
 * ⚠️ anon key 是公开公钥，放在前端是安全的（不是 service_role 密钥！）。
 *    数据安全由 Supabase 的 RLS 策略控制（见 sql/schema.sql）。
 * ============================================================ */
window.GK_CONFIG = {
  SUPABASE_URL: "https://spftnoejizphtnuohslx.supabase.co/rest/v1/",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNwZnRub2VqaXpwaHRudW9oc2x4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0MDU1NDcsImV4cCI6MjExMTk4MTU0N30.0ESI0wlbjiQ0awuJxTWNwYbj-M9MSqRnMymWGxTVWEA",

  // 数据表名（与 sql/schema.sql 保持一致，一般不用改）
  TABLES: {
    score: "scores",
    task: "tasks",
    mistake: "mistakes",
    bank: "questions"
  },

  // 是否在控制台打印调试日志
  DEBUG: false
};

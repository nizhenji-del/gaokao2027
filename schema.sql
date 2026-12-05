-- ============================================================
-- 高三冲刺学习看板 · Supabase 建表脚本（含注册登录 + 数据隔离）
-- 用法：Supabase 控制台 → SQL Editor → New query → 全文粘贴 → Run
-- 执行成功后，再执行 seed.sql 导入题库数据
-- ============================================================

-- 通用时间戳触发器函数
CREATE OR REPLACE FUNCTION public.gk_touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

-- ========================= 考试成绩（私密）=========================
CREATE TABLE IF NOT EXISTS public.scores (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  "考试名称"   text,
  "科目"       text,
  "分数"       numeric,
  "满分"       numeric,
  "班级排名"   numeric,
  "考试日期"   date,
  "备注"       text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.scores ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
DROP TRIGGER IF EXISTS touch_scores ON public.scores;
CREATE TRIGGER touch_scores BEFORE UPDATE ON public.scores
  FOR EACH ROW EXECUTE FUNCTION public.gk_touch_updated_at();

-- ========================= 学习任务（私密）=========================
CREATE TABLE IF NOT EXISTS public.tasks (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  "任务名称"   text,
  "科目"       text,
  "优先级"     text,
  "状态"       text,
  "截止日期"   date,
  "备注"       text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
DROP TRIGGER IF EXISTS touch_tasks ON public.tasks;
CREATE TRIGGER touch_tasks BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.gk_touch_updated_at();

-- ========================= 错题本（私密）==========================
CREATE TABLE IF NOT EXISTS public.mistakes (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  "题目知识点"   text,
  "科目"         text,
  "错因"         text,
  "掌握程度"     text,
  "记录日期"     date,
  "题目链接"     text,
  "正解复盘"     text,
  "来源题目ID"   text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.mistakes ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
DROP TRIGGER IF EXISTS touch_mistakes ON public.mistakes;
CREATE TRIGGER touch_mistakes BEFORE UPDATE ON public.mistakes
  FOR EACH ROW EXECUTE FUNCTION public.gk_touch_updated_at();

-- ========================= 试卷题库（共享只读）=========================
-- 题库和答案是公共学习资源：所有登录用户可读，仅管理员通过 SQL 导入
CREATE TABLE IF NOT EXISTS public.questions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "题号"         text,
  "来源试卷"     text,
  "科目"         text,
  "题型"         text,
  "分值"         numeric,
  "题干"         text,
  "选项"         text,
  "含图"         text,
  "备注"         text,
  "上传日期"     date,
  "答案"         text,
  "解析"         text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
DROP TRIGGER IF EXISTS touch_questions ON public.questions;
CREATE TRIGGER touch_questions BEFORE UPDATE ON public.questions
  FOR EACH ROW EXECUTE FUNCTION public.gk_touch_updated_at();

-- ============================================================
-- 行级安全 (RLS)
-- 私密表：用户只能读写自己的数据（user_id = 当前登录用户）
-- 题库表：所有登录用户可读，不可从前端修改
-- ============================================================
ALTER TABLE public.scores    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mistakes  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;

-- 私密表：按用户隔离（SELECT / INSERT / UPDATE / DELETE 全部限定自己的行）
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['scores','tasks','mistakes'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS "gk_own_select_%s" ON public.%I', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "gk_own_insert_%s" ON public.%I', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "gk_own_update_%s" ON public.%I', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "gk_own_delete_%s" ON public.%I', t, t);
    EXECUTE format('CREATE POLICY "gk_own_select_%s" ON public.%I FOR SELECT TO authenticated USING (auth.uid() = user_id)', t, t);
    EXECUTE format('CREATE POLICY "gk_own_insert_%s" ON public.%I FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id)', t, t);
    EXECUTE format('CREATE POLICY "gk_own_update_%s" ON public.%I FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)', t, t);
    EXECUTE format('CREATE POLICY "gk_own_delete_%s" ON public.%I FOR DELETE TO authenticated USING (auth.uid() = user_id)', t, t);
  END LOOP;
END $$;

-- 题库：登录用户可读；允许登录用户上传解析结果（新增题目），但不开放前端修改/删除，避免共享内容被破坏
DROP POLICY IF EXISTS "gk_bank_read" ON public.questions;
CREATE POLICY "gk_bank_read" ON public.questions FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "gk_bank_insert" ON public.questions;
CREATE POLICY "gk_bank_insert" ON public.questions FOR INSERT TO authenticated WITH CHECK (true);

-- 完成。接下来执行 seed.sql 导入题库。

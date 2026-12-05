-- ============================================================
-- 补丁：允许登录用户在网页上上传试卷后把解析出的题目写入题库
-- 背景：原来题库只允许读（gk_bank_read），现在需要支持网站上传入库。
-- 本补丁只「新增」写入权限，不改读取隔离，也不开放 UPDATE / DELETE，
-- 因此共享题库仍不会被前端篡改或删除。
-- 可重复执行（幂等）。
--
-- 用法：Supabase 控制台 → SQL Editor → 粘贴全部内容 → Run
-- ============================================================

DROP POLICY IF EXISTS "gk_bank_insert" ON public.questions;
CREATE POLICY "gk_bank_insert" ON public.questions
  FOR INSERT TO authenticated WITH CHECK (true);

-- 完成后，网页端上传试卷并确认即可把题目写入 questions 表。

-- ============================================================
-- 题库去重：解决「同一套试卷执行多次 seed.sql 导致题目重复」的问题
-- 例如 20 道题执行了 3 次 → 60 条记录。
-- 本脚本按「来源试卷 + 题号」分组，每组只保留最早的一条，删除其余重复行。
-- 可重复执行（幂等）：没有重复行时不会产生任何变化。
--
-- 用法：Supabase 控制台 → SQL Editor → 粘贴全部内容 → Run
-- ============================================================

-- 先看看当前有多少重复（可选，只读，不会改动数据）
-- SELECT "来源试卷", "题号", COUNT(*) AS n
-- FROM public.questions
-- GROUP BY "来源试卷", "题号"
-- HAVING COUNT(*) > 1
-- ORDER BY n DESC;

DELETE FROM public.questions
WHERE ctid IN (
  SELECT ctid
  FROM (
    SELECT ctid,
           ROW_NUMBER() OVER (
             PARTITION BY "来源试卷", "题号"
             ORDER BY created_at ASC NULLS LAST, ctid ASC
           ) AS rn
    FROM public.questions
  ) t
  WHERE t.rn > 1
);

-- 执行后可用下面这句确认题量（正常应回到 20）
-- SELECT COUNT(*) FROM public.questions;

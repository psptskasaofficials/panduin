BEGIN;
CREATE OR REPLACE FUNCTION public.tka_v1_1_session_mastery_level(p_session_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  WITH level_order(level_key, sort_order) AS (
    VALUES ('intervensi', 1), ('level_0', 2), ('level_1_2', 3), ('cakap', 4), ('mahir', 5)
  ),
  evidence AS (
    SELECT
      CASE lower(coalesce(i.question_payload->>'levelCode', i.question_payload->>'level_code',
                          q.level_code, q.level, q.cognitive_level::text, ''))
        WHEN 'prasyarat' THEN 'intervensi'
        WHEN 'level_1' THEN 'level_1_2'
        ELSE lower(coalesce(i.question_payload->>'levelCode', i.question_payload->>'level_code',
                            q.level_code, q.level, q.cognitive_level::text, ''))
      END AS level_key,
      count(*)::integer AS total,
      count(*) FILTER (WHERE r.is_correct IS TRUE)::integer AS correct
    FROM public.tka_v1_1_student_assessment_items i
    JOIN public.tka_v1_1_student_responses r
      ON r.session_id = i.session_id AND r.assessment_item_id = i.id
    LEFT JOIN public.question_bank q ON q.id = i.question_id
    WHERE i.session_id = p_session_id AND r.is_correct IS NOT NULL
    GROUP BY 1
  ),
  first_failed AS (
    SELECT min(lo.sort_order) AS sort_order
    FROM level_order lo
    LEFT JOIN evidence e ON e.level_key = lo.level_key
    WHERE coalesce(e.total, 0) < 2
       OR coalesce(e.correct, 0) < ceil(coalesce(e.total, 0)::numeric * 0.5)
  )
  SELECT CASE
    WHEN f.sort_order IS NULL THEN 'mahir'
    WHEN f.sort_order = 5 THEN 'cakap'
    ELSE lo.level_key
  END
  FROM first_failed f
  LEFT JOIN level_order lo ON lo.sort_order = f.sort_order;
$function$;
REVOKE ALL ON FUNCTION public.tka_v1_1_session_mastery_level(uuid) FROM PUBLIC, anon, authenticated;
COMMIT;
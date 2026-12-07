begin;

select plan(3);

select ok(
  position('q.level_code' in pg_get_functiondef(
    'public.student_submit_drill_attempt_secure(text,uuid,character varying,character varying,jsonb)'::regprocedure
  )) > 0,
  'secure Drill submission loads the canonical level_code from question_bank'
);

select ok(
  position('v_question.level_code' in pg_get_functiondef(
    'public.student_submit_drill_attempt_secure(text,uuid,character varying,character varying,jsonb)'::regprocedure
  )) > 0,
  'secure Drill submission uses the database question level in its persisted result'
);

select ok(
  position('values(v_student_id,p_question_id,p_mapel,p_level_code' in pg_get_functiondef(
    'public.student_submit_drill_attempt_secure(text,uuid,character varying,character varying,jsonb)'::regprocedure
  )) = 0,
  'client-supplied p_level_code is not written to student_drill_logs'
);

select * from finish();

rollback;

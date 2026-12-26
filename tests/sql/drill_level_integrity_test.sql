-- Disposable PostgreSQL regression test for canonical Drill level persistence.
create table public.schools (
  id uuid primary key,
  jenjang text
);
create table public.students (
  id uuid primary key,
  school_id uuid references public.schools(id)
);
create table public.question_bank (
  id uuid primary key,
  mapel text not null,
  jenjang text,
  level_code text not null,
  question_type text not null,
  correct_answer jsonb not null,
  is_active boolean not null,
  is_drill_available boolean
);
create table public.student_drill_logs (
  id bigserial primary key,
  student_id uuid not null,
  question_id uuid not null,
  mapel text not null,
  level_code text not null,
  is_correct boolean not null,
  stars_earned integer not null
);

create or replace function public.student_session_student_id(p_session_token text)
returns uuid
language sql
stable
as $$
  select case when p_session_token = 'valid-test-session'
    then '00000000-0000-4000-8000-000000000001'::uuid
    else null end
$$;

\ir ../../supabase/migrations/20261226170000_prevent_null_drill_correctness.sql

insert into public.schools(id,jenjang)
values ('00000000-0000-4000-8000-000000000010','SD');
insert into public.students(id,school_id)
values ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000010');
insert into public.question_bank(
  id,mapel,jenjang,level_code,question_type,correct_answer,is_active,is_drill_available
) values (
  '00000000-0000-4000-8000-000000000020',
  'Matematika','SD','level_1_2','pg_tunggal','1'::jsonb,true,true
);

-- Deliberately send a forged client level. The stored level must remain canonical.
select public.student_submit_drill_attempt_secure(
  'valid-test-session',
  '00000000-0000-4000-8000-000000000020',
  'Matematika',
  'mahir',
  '1'::jsonb
);

-- Empty answer must be recorded as incorrect (false), not NULL.
select public.student_submit_drill_attempt_secure(
  'valid-test-session',
  '00000000-0000-4000-8000-000000000020',
  'Matematika',
  'level_1_2',
  null::jsonb
);

-- PGK Kategori accepts an object answer and validates the exact number of keys.
insert into public.question_bank(
  id,mapel,jenjang,level_code,question_type,correct_answer,is_active,is_drill_available
) values (
  '00000000-0000-4000-8000-000000000021',
  'Matematika','SD','level_0','pgk_kategori','[true,false,true]'::jsonb,true,true
);

select public.student_submit_drill_attempt_secure(
  'valid-test-session',
  '00000000-0000-4000-8000-000000000021',
  'Matematika',
  'level_0',
  '{"0":true,"1":false,"2":true}'::jsonb
);

-- Extra keys must not be accepted as a valid category response.
select public.student_submit_drill_attempt_secure(
  'valid-test-session',
  '00000000-0000-4000-8000-000000000021',
  'Matematika',
  'level_0',
  '{"0":true,"1":false,"2":true,"3":false}'::jsonb
);

-- Non-boolean JSON values must be rejected safely, not cast or accepted.
select public.student_submit_drill_attempt_secure(
  'valid-test-session',
  '00000000-0000-4000-8000-000000000021',
  'Matematika',
  'level_0',
  '{"0":"true","1":false,"2":true}'::jsonb
);

do $assert$
begin
  if (select count(*) from public.student_drill_logs) <> 5 then
    raise exception 'Expected exactly five Drill history rows, including the empty-answer attempt.';
  end if;

  if (select level_code from public.student_drill_logs limit 1) <> 'level_1_2' then
    raise exception 'Drill history persisted a client-supplied level instead of question_bank.level_code.';
  end if;

  if (select is_correct from public.student_drill_logs limit 1) is not true then
    raise exception 'Server-side answer evaluation unexpectedly changed.';
  end if;

  if (select stars_earned from public.student_drill_logs limit 1) <> 2 then
    raise exception 'Server-side star calculation unexpectedly changed.';
  end if;

  if (select is_correct from public.student_drill_logs where question_id='00000000-0000-4000-8000-000000000020' order by id desc limit 1) is not false then
    raise exception 'An empty single-choice answer must be stored as false, not NULL.';
  end if;

  if (select stars_earned from public.student_drill_logs where question_id='00000000-0000-4000-8000-000000000020' order by id desc limit 1) <> 0 then
    raise exception 'An empty single-choice answer must earn zero stars.';
  end if;

  if (select is_correct from public.student_drill_logs where question_id='00000000-0000-4000-8000-000000000021' order by id asc limit 1) is not true then
    raise exception 'PGK Kategori object answer should be accepted and evaluated correctly.';
  end if;

  if (select stars_earned from public.student_drill_logs where question_id='00000000-0000-4000-8000-000000000021' order by id asc limit 1) <> 2 then
    raise exception 'PGK Kategori object answer should earn the expected stars.';
  end if;

  if (select is_correct from public.student_drill_logs where question_id='00000000-0000-4000-8000-000000000021' order by id desc offset 1 limit 1) is not false then
    raise exception 'PGK Kategori object answer with extra keys must be rejected.';
  end if;

  if (select is_correct from public.student_drill_logs where question_id='00000000-0000-4000-8000-000000000021' order by id desc limit 1) is not false then
    raise exception 'PGK Kategori object answer with non-boolean values must be rejected.';
  end if;
end
$assert$;

select 'drill_level_integrity_test: PASS' as result;

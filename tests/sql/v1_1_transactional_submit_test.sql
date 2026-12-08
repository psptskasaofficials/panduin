\set ON_ERROR_STOP on

create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_roles where rolname='anon') then execute 'create role anon'; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then execute 'create role authenticated'; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then execute 'create role service_role'; end if;
end $$;

create table public.schools (id uuid primary key, jenjang text, is_active boolean);
create table public.exam_tokens (id uuid primary key);
create table public.school_exam_schedules (id uuid primary key);
create table public.mapping_cycles (id uuid primary key);
create table public.students (id uuid primary key, school_id uuid references public.schools(id), kelas text);
create table public.tka_framework_versions (id uuid primary key, jenjang text, mapel text, status text);
create table public.tka_competency_nodes (id uuid primary key, framework_version_id uuid references public.tka_framework_versions(id), node_type text, label text);
create table public.question_bank (
  id uuid primary key, jenjang text, mapel text, question_type text, is_active boolean,
  is_official_exam boolean, school_id uuid, correct_answer jsonb
);
create table public.tka_question_competency_mappings (
  id uuid primary key, question_id uuid, competency_node_id uuid,
  mapping_role text, mapping_status text
);
create table public.tka_v1_1_question_release_gate (
  question_id uuid primary key, jenjang text, mapel text, review_status text
);

\ir ../../supabase/migrations/20261207042826_pandu_tka_v1_1_student_diagnostic_persistence.sql

insert into public.schools values ('10000000-0000-4000-8000-000000000001','SD',true);
insert into public.students values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','5');
insert into public.tka_framework_versions values ('30000000-0000-4000-8000-000000000001','SD','Matematika','verified');
insert into public.tka_competency_nodes values
 ('40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','subkompetensi','Bilangan');
insert into public.question_bank values
 ('50000000-0000-4000-8000-000000000001','SD','Matematika','pg_tunggal',true,true,null,'1'::jsonb),
 ('50000000-0000-4000-8000-000000000002','SD','Matematika','pgk_mcma',true,true,null,'[0,2]'::jsonb),
 ('50000000-0000-4000-8000-000000000003','SD','Matematika','pgk_kategori',true,true,null,'[true,false,true]'::jsonb),
 ('50000000-0000-4000-8000-000000000004','SD','Matematika','pg_tunggal',true,true,null,'0'::jsonb),
 ('50000000-0000-4000-8000-000000000005','SD','Matematika','pg_tunggal',true,true,null,'0'::jsonb);
insert into public.tka_question_competency_mappings values
 ('60000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001','primary','approved'),
 ('60000000-0000-4000-8000-000000000002','50000000-0000-4000-8000-000000000002','40000000-0000-4000-8000-000000000001','primary','approved'),
 ('60000000-0000-4000-8000-000000000003','50000000-0000-4000-8000-000000000003','40000000-0000-4000-8000-000000000001','primary','approved'),
 ('60000000-0000-4000-8000-000000000004','50000000-0000-4000-8000-000000000004','40000000-0000-4000-8000-000000000001','primary','approved'),
 ('60000000-0000-4000-8000-000000000005','50000000-0000-4000-8000-000000000005','40000000-0000-4000-8000-000000000001','primary','approved');
insert into public.tka_v1_1_question_release_gate values
 ('50000000-0000-4000-8000-000000000001','SD','Matematika','content_pass'),
 ('50000000-0000-4000-8000-000000000002','SD','Matematika','content_pass'),
 ('50000000-0000-4000-8000-000000000003','SD','Matematika','content_pass'),
 ('50000000-0000-4000-8000-000000000004','SD','Matematika','content_pass'),
 ('50000000-0000-4000-8000-000000000005','SD','Matematika','content_pass');

insert into public.tka_v1_1_student_assessment_sessions
 (id,student_id,school_id,jenjang,mapel,framework_version_id,status,expires_at)
 values ('70000000-0000-4000-8000-000000000001',
 '20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001',
 'SD','Matematika','30000000-0000-4000-8000-000000000001','in_progress',now()+interval '30 minutes');

insert into public.tka_v1_1_student_assessment_items
 (id,session_id,question_id,mapping_id,competency_node_id,position,question_payload,answer_key)
 values
 ('80000000-0000-4000-8000-000000000001','70000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001',1,'{"competencyLabel":"Bilangan","options":["A","B","C","D"]}','1'),
 ('80000000-0000-4000-8000-000000000002','70000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000002','60000000-0000-4000-8000-000000000002','40000000-0000-4000-8000-000000000001',2,'{"competencyLabel":"Bilangan","options":["A","B","C","D"]}','[0,2]'),
 ('80000000-0000-4000-8000-000000000003','70000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000003','60000000-0000-4000-8000-000000000003','40000000-0000-4000-8000-000000000001',3,'{"competencyLabel":"Bilangan","options":["Pernyataan 1","Pernyataan 2","Pernyataan 3"]}','[true,false,true]'),
 ('80000000-0000-4000-8000-000000000004','70000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000004','60000000-0000-4000-8000-000000000004','40000000-0000-4000-8000-000000000001',4,'{"competencyLabel":"Bilangan","options":["A","B","C","D"]}','0'),
 ('80000000-0000-4000-8000-000000000005','70000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000005','60000000-0000-4000-8000-000000000005','40000000-0000-4000-8000-000000000001',5,'{"competencyLabel":"Bilangan","options":["A","B","C","D"]}','0');

do $$
declare
  v jsonb;
  v_draft_count integer;
  v_draft_scored integer;
begin
  v := public.tka_v1_1_save_student_assessment_responses(
    '70000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '[{"itemId":"80000000-0000-4000-8000-000000000001","answer":0},
      {"itemId":"80000000-0000-4000-8000-000000000002","answer":[0,2]},
      {"itemId":"80000000-0000-4000-8000-000000000003","answer":[true,false,true]}]'::jsonb
  );
  if v->>'savedCount' <> '3' then raise exception 'Expected three draft answers to be saved'; end if;
  select count(*), count(*) filter (where is_correct is not null)
  into v_draft_count, v_draft_scored
  from public.tka_v1_1_student_responses
  where session_id='70000000-0000-4000-8000-000000000001';
  if v_draft_count <> 3 or v_draft_scored <> 0 then
    raise exception 'Draft answers must persist without scoring';
  end if;
  if exists (select 1 from public.tka_v1_1_diagnostic_events where session_id='70000000-0000-4000-8000-000000000001') then
    raise exception 'Routine autosave must not create per-request audit events';
  end if;
  if (select answer_payload from public.tka_v1_1_student_responses
      where assessment_item_id='80000000-0000-4000-8000-000000000001') <> '0'::jsonb then
    raise exception 'Draft answer must be available for resume';
  end if;
  -- Simulate a later edit before submit; upsert must replace the earlier draft.
  perform public.tka_v1_1_save_student_assessment_responses(
    '70000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '[{"itemId":"80000000-0000-4000-8000-000000000001","answer":1}]'::jsonb
  );
  if (select answer_payload from public.tka_v1_1_student_responses
      where assessment_item_id='80000000-0000-4000-8000-000000000001') <> '1'::jsonb then
    raise exception 'Updated draft answer must replace the previous answer';
  end if;
  if (select count(*) from public.tka_v1_1_student_responses
      where session_id='70000000-0000-4000-8000-000000000001') <> 3 then
    raise exception 'Dirty-only autosave must preserve answers for untouched items';
  end if;
  v := public.tka_v1_1_save_student_assessment_responses(
    '70000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '[]'::jsonb
  );
  if v->>'savedCount' <> '0' then
    raise exception 'Empty dirty set must perform zero response writes';
  end if;
  if (select count(*) from public.tka_v1_1_student_responses
      where session_id='70000000-0000-4000-8000-000000000001') <> 3 then
    raise exception 'Empty dirty set must not alter existing draft answers';
  end if;
end $$;

do $$
declare
  v jsonb;
  v_correct integer;
  v_responses integer;
  v_results integer;
  v_status text;
begin
  v := public.tka_v1_1_submit_student_assessment(
    '70000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '[{"itemId":"80000000-0000-4000-8000-000000000001","answer":1},
      {"itemId":"80000000-0000-4000-8000-000000000002","answer":[0,1]},
      {"itemId":"80000000-0000-4000-8000-000000000003","answer":[false,false,false]},
      {"itemId":"80000000-0000-4000-8000-000000000004","answer":null},
      {"itemId":"80000000-0000-4000-8000-000000000005","answer":"0"}]'::jsonb
  );
  select count(*) filter (where is_correct) into v_correct
  from public.tka_v1_1_student_responses
  where session_id='70000000-0000-4000-8000-000000000001';
  if v_correct <> 1 then raise exception 'Expected exactly one correct response across all question types'; end if;
  select count(*) into v_responses from public.tka_v1_1_student_responses
  where session_id='70000000-0000-4000-8000-000000000001' and answer_payload is not null;
  if v_responses <> 3 then raise exception 'Blank and malformed answers must not be counted as answered evidence'; end if;
  if (v->'result'->>'eligibleEvidence')::integer <> 3 then
    raise exception 'Blank answer must not count as evidence';
  end if;
  if v->'result'->'competencies'->0->>'tendencyLabel' <> 'Indikasi perlu penguatan' then
    raise exception 'Expected one correct answer out of three to show an indication for reinforcement'; 
  end if;
  select count(*) into v_results from public.tka_v1_1_diagnostic_results
  where session_id='70000000-0000-4000-8000-000000000001';
  if v_results <> 1 then raise exception 'Expected exactly one diagnostic result'; end if;
  select status into v_status from public.tka_v1_1_student_assessment_sessions
  where id='70000000-0000-4000-8000-000000000001';
  if v_status <> 'submitted' then raise exception 'Session must be submitted'; end if;

  v := public.tka_v1_1_submit_student_assessment(
    '70000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '[]'::jsonb
  );
  if v->>'alreadySubmitted' <> 'true' then raise exception 'Replay must be idempotent'; end if;

  if (select count(*) from public.tka_v1_1_diagnostic_results
      where session_id='70000000-0000-4000-8000-000000000001') <> 1 then
    raise exception 'Replay must not create another result';
  end if;
end $$;


-- The earlier fixture session has completed; free the unique open-session slot.
update public.tka_v1_1_student_assessment_sessions
set status='submitted', submitted_at=now()
where id='70000000-0000-4000-8000-000000000001';

-- Session and all item rows are one database transaction: a failed item insert
-- must not leave an in_progress session that blocks the student's retry.
do $atomic$
declare
  v_created jsonb;
  v_failed boolean := false;
begin
  v_created := public.tka_v1_1_create_student_assessment(
    jsonb_build_object(
      'id','90000000-0000-4000-8000-000000000001',
      'student_id','20000000-0000-4000-8000-000000000001',
      'school_id','10000000-0000-4000-8000-000000000001',
      'jenjang','SD','mapel','Bahasa Indonesia',
      'framework_version_id','30000000-0000-4000-8000-000000000001',
      'expires_at',now()+interval '30 minutes'
    ),
    '[{"question_id":"50000000-0000-4000-8000-000000000001",
       "mapping_id":"60000000-0000-4000-8000-000000000001",
       "competency_node_id":"40000000-0000-4000-8000-000000000001",
       "position":1,"question_payload":{"competencyLabel":"Bilangan"},"answer_key":1}]'::jsonb
  );
  if v_created->'session'->>'id' <> '90000000-0000-4000-8000-000000000001'
     or jsonb_array_length(v_created->'items') <> 1 then
    raise exception 'Atomic assessment creation must return the persisted session and item';
  end if;
  if not exists (
    select 1 from public.tka_v1_1_diagnostic_events
    where session_id='90000000-0000-4000-8000-000000000001'
      and event_type='session_started'
  ) then
    raise exception 'Atomic assessment creation must persist its initial event';
  end if;

  begin
    perform public.tka_v1_1_create_student_assessment(
      jsonb_build_object(
        'id','91000000-0000-4000-8000-000000000001',
        'student_id','20000000-0000-4000-8000-000000000001',
        'school_id','10000000-0000-4000-8000-000000000001',
        'jenjang','SD','mapel','Matematika',
        'framework_version_id','30000000-0000-4000-8000-000000000001',
        'expires_at',now()+interval '30 minutes'
      ),
      '[{"question_id":"99999999-0000-4000-8000-000000000001",
         "mapping_id":"60000000-0000-4000-8000-000000000001",
         "competency_node_id":"40000000-0000-4000-8000-000000000001",
         "position":1,"question_payload":{"competencyLabel":"Bilangan"},"answer_key":1}]'::jsonb
    );
  exception when foreign_key_violation then
    v_failed := true;
  end;
  if not v_failed then raise exception 'Invalid item reference must fail the whole creation'; end if;
  if exists (select 1 from public.tka_v1_1_student_assessment_sessions
             where id='91000000-0000-4000-8000-000000000001') then
    raise exception 'Failed item insertion must roll back the new session';
  end if;
  if exists (select 1 from public.tka_v1_1_diagnostic_events
             where session_id='91000000-0000-4000-8000-000000000001') then
    raise exception 'Failed item insertion must not leave a started event';
  end if;
end $atomic$;

select 'V1.1 atomic creation, autosave, resume, and transactional submit tests passed' as result;

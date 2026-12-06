-- V1.1 student diagnostic persistence foundation.
-- DRAFT ONLY: apply only after a dedicated V1.1 database environment is confirmed.
-- Do not apply to the shared/production Supabase project.

begin;

create table public.tka_v1_1_student_assessment_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id),
  school_id uuid not null references public.schools(id),
  jenjang text not null check (jenjang in ('SD', 'SMP')),
  mapel text not null check (mapel in ('Bahasa Indonesia', 'Matematika')),
  framework_version_id uuid not null references public.tka_framework_versions(id),
  exam_token_id uuid references public.exam_tokens(id),
  schedule_id uuid references public.school_exam_schedules(id),
  cycle_id uuid references public.mapping_cycles(id),
  session_token_hash text unique,
  status text not null default 'in_progress'
    check (status in ('in_progress', 'submitted', 'expired', 'cancelled')),
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (expires_at > started_at),
  check ((status = 'submitted') = (submitted_at is not null))
);

create unique index tka_v11_one_open_session_per_student_subject
  on public.tka_v1_1_student_assessment_sessions(student_id, mapel)
  where status = 'in_progress';

-- Supports the exact resume lookup: student + subject + exam token, newest first.
create index tka_v11_sessions_resume_lookup
  on public.tka_v1_1_student_assessment_sessions
    (student_id, mapel, exam_token_id, created_at desc)
  where exam_token_id is not null;

create table public.tka_v1_1_student_assessment_items (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.tka_v1_1_student_assessment_sessions(id) on delete cascade,
  question_id uuid not null references public.question_bank(id),
  mapping_id uuid not null references public.tka_question_competency_mappings(id),
  competency_node_id uuid not null references public.tka_competency_nodes(id),
  position smallint not null check (position between 1 and 60),
  question_payload jsonb not null,
  answer_key jsonb not null,
  created_at timestamptz not null default now(),
  unique (session_id, position),
  unique (session_id, question_id)
);

create table public.tka_v1_1_student_responses (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.tka_v1_1_student_assessment_sessions(id) on delete cascade,
  assessment_item_id uuid not null references public.tka_v1_1_student_assessment_items(id),
  answer_payload jsonb,
  is_correct boolean,
  answered_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, assessment_item_id)
);

create table public.tka_v1_1_diagnostic_results (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.tka_v1_1_student_assessment_sessions(id),
  student_id uuid not null references public.students(id),
  school_id uuid not null references public.schools(id),
  jenjang text not null check (jenjang in ('SD', 'SMP')),
  mapel text not null check (mapel in ('Bahasa Indonesia', 'Matematika')),
  eligible_evidence integer not null default 0 check (eligible_evidence >= 0),
  is_preliminary boolean not null default true,
  result_payload jsonb not null,
  created_at timestamptz not null default now()
);

create index tka_v11_results_student_recent
  on public.tka_v1_1_diagnostic_results(student_id, created_at desc);
create index tka_v11_results_school_recent
  on public.tka_v1_1_diagnostic_results(school_id, created_at desc);

create table public.tka_v1_1_diagnostic_events (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references public.tka_v1_1_student_assessment_sessions(id),
  student_id uuid references public.students(id),
  event_type text not null check (event_type in (
    'session_started', 'session_submitted',
    'session_expired', 'result_created', 'session_cancelled'
  )),
  event_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Create the session, all question items, and the initial event atomically.
-- Any invalid item or constraint failure rolls back the session as well.
create or replace function public.tka_v1_1_create_student_assessment(
  p_session jsonb,
  p_items jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog
as $function$
declare
  v_session public.tka_v1_1_student_assessment_sessions%rowtype;
  v_item_count integer;
  v_inserted_count integer;
  v_items jsonb;
begin
  if p_session is null or jsonb_typeof(p_session) is distinct from 'object'
     or p_items is null or jsonb_typeof(p_items) is distinct from 'array'
     or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 60 then
    raise exception using errcode = '22023', message = 'invalid_assessment_creation_payload';
  end if;

  v_item_count := jsonb_array_length(p_items);
  if exists (
    select 1 from jsonb_array_elements(p_items) x(value)
    where jsonb_typeof(x.value) is distinct from 'object'
       or coalesce(x.value->>'question_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or coalesce(x.value->>'mapping_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or coalesce(x.value->>'competency_node_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or coalesce(x.value->>'position', '') !~ '^[1-9][0-9]*$'
       or (x.value->>'position')::integer > 60
       or jsonb_typeof(x.value->'question_payload') is distinct from 'object'
       or jsonb_typeof(x.value->'answer_key') is null
   ) then
     raise exception using errcode = '22023', message = 'invalid_assessment_item_payload';
   end if;

   insert into public.tka_v1_1_student_assessment_sessions (
     student_id, school_id, jenjang, mapel, framework_version_id,
     exam_token_id, schedule_id, cycle_id, session_token_hash, expires_at
   ) values (
     (p_session->>'student_id')::uuid,
     (p_session->>'school_id')::uuid,
     p_session->>'jenjang',
     p_session->>'mapel',
     (p_session->>'framework_version_id')::uuid,
     nullif(p_session->>'exam_token_id', '')::uuid,
     nullif(p_session->>'schedule_id', '')::uuid,
     nullif(p_session->>'cycle_id', '')::uuid,
     nullif(p_session->>'session_token_hash', ''),
     (p_session->>'expires_at')::timestamptz
   )
   returning * into v_session;

   insert into public.tka_v1_1_student_assessment_items (
     session_id, question_id, mapping_id, competency_node_id,
     position, question_payload, answer_key
   )
   select
     v_session.id,
     (x.value->>'question_id')::uuid,
     (x.value->>'mapping_id')::uuid,
     (x.value->>'competency_node_id')::uuid,
     (x.value->>'position')::smallint,
     x.value->'question_payload',
     x.value->'answer_key'
   from jsonb_array_elements(p_items) x(value);

   get diagnostics v_inserted_count = row_count;
   if v_inserted_count <> v_item_count then
     raise exception using errcode = '23514', message = 'assessment_item_count_mismatch';
   end if;

   insert into public.tka_v1_1_diagnostic_events(session_id, student_id, event_type)
   values (v_session.id, v_session.student_id, 'session_started');

   select coalesce(jsonb_agg(to_jsonb(i) order by i.position), '[]'::jsonb)
     into v_items
   from public.tka_v1_1_student_assessment_items i
   where i.session_id = v_session.id;

   return jsonb_build_object('session', to_jsonb(v_session), 'items', v_items);
end;
$function$;

revoke all on function public.tka_v1_1_create_student_assessment(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.tka_v1_1_create_student_assessment(jsonb, jsonb) to service_role;

-- transactional submit function below; draft rows always keep is_correct = NULL.
create or replace function public.tka_v1_1_save_student_assessment_responses(
  p_session_id uuid,
  p_student_id uuid,
  p_answers jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog
as $function$
declare
  v_session public.tka_v1_1_student_assessment_sessions%rowtype;
  v_answer jsonb;
  v_item_id uuid;
  v_answer_payload jsonb;
  v_now timestamptz := clock_timestamp();
  v_saved integer := 0;
  v_input_count integer := 0;
  v_unique_count integer := 0;
begin
  if p_session_id is null or p_student_id is null
     or p_answers is null or jsonb_typeof(p_answers) is distinct from 'array'
     or jsonb_array_length(p_answers) > 60 then
    raise exception using errcode = '22023', message = 'invalid_draft_payload';
  end if;
  select * into v_session
  from public.tka_v1_1_student_assessment_sessions
  where id = p_session_id and student_id = p_student_id
  for update;
  if not found then raise exception using errcode = 'P0002', message = 'assessment_not_found'; end if;
  if v_session.status <> 'in_progress' then raise exception using errcode = '55000', message = 'assessment_not_in_progress'; end if;
  if v_session.expires_at <= v_now then
    update public.tka_v1_1_student_assessment_sessions set status = 'expired', updated_at = v_now
    where id = p_session_id and student_id = p_student_id;
    insert into public.tka_v1_1_diagnostic_events(session_id, student_id, event_type, event_payload)
    values (p_session_id, p_student_id, 'session_expired', '{}'::jsonb);
    return jsonb_build_object('expired', true, 'savedCount', 0);
  end if;
  select count(*), count(distinct lower(x.value->>'itemId'))
  into v_input_count, v_unique_count
  from jsonb_array_elements(p_answers) x(value);
  if v_input_count <> v_unique_count then raise exception using errcode = '22023', message = 'duplicate_draft_item'; end if;
  for v_answer in select x.value from jsonb_array_elements(p_answers) x(value)
  loop
    if jsonb_typeof(v_answer) <> 'object' then raise exception using errcode = '22023', message = 'malformed_draft_item'; end if;
    if coalesce(v_answer->>'itemId', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception using errcode = '22023', message = 'malformed_draft_item';
    end if;
    if not (v_answer ? 'answer') then raise exception using errcode = '22023', message = 'malformed_draft_item'; end if;
    v_item_id := (v_answer->>'itemId')::uuid;
    if not exists (select 1 from public.tka_v1_1_student_assessment_items where id = v_item_id and session_id = p_session_id) then
      raise exception using errcode = '22023', message = 'draft_item_not_in_assessment';
    end if;
    v_answer_payload := v_answer->'answer';
    if length(coalesce(v_answer_payload::text, 'null')) > 2000 then raise exception using errcode = '22023', message = 'draft_answer_too_large'; end if;
    insert into public.tka_v1_1_student_responses
      (session_id, assessment_item_id, answer_payload, is_correct, answered_at, updated_at)
    values (p_session_id, v_item_id, nullif(v_answer_payload, 'null'::jsonb), null, v_now, v_now)
    on conflict (session_id, assessment_item_id) do update
      set answer_payload = excluded.answer_payload, is_correct = null,
          answered_at = excluded.answered_at, updated_at = excluded.updated_at;
    v_saved := v_saved + 1;
  end loop;
  return jsonb_build_object('expired', false, 'savedCount', v_saved);
end;
$function$;

revoke all on function public.tka_v1_1_save_student_assessment_responses(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.tka_v1_1_save_student_assessment_responses(uuid, uuid, jsonb) to service_role;

-- Transactional submit and server-side scoring.
-- SECURITY INVOKER: called only by the Edge Function using service_role.
-- The browser never receives the answer key and never supplies correctness flags.
create or replace function public.tka_v1_1_submit_student_assessment(
  p_session_id uuid,
  p_student_id uuid,
  p_answers jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog
as $$
declare
  v_session public.tka_v1_1_student_assessment_sessions%rowtype;
  v_answer jsonb;
  v_item public.tka_v1_1_student_assessment_items%rowtype;
  v_item_id uuid;
  v_answer_payload jsonb;
  v_normalized_answer jsonb;
  v_option_count integer;
  v_answer_number numeric;
  v_correct boolean;
  v_now timestamptz := clock_timestamp();
  v_result jsonb;
  v_competencies jsonb;
  v_evidence integer := 0;
begin
  if p_session_id is null or p_student_id is null then
    raise exception using errcode = '22023', message = 'invalid_assessment_identity';
  end if;
  if p_answers is null then
    raise exception using errcode = '22023', message = 'invalid_answers_payload';
  end if;
  if jsonb_typeof(p_answers) is distinct from 'array' then
    raise exception using errcode = '22023', message = 'invalid_answers_payload';
  end if;
  if jsonb_array_length(p_answers) > 60 then
    raise exception using errcode = '22023', message = 'invalid_answers_payload';
  end if;

  select * into v_session
  from public.tka_v1_1_student_assessment_sessions
  where id = p_session_id and student_id = p_student_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'assessment_not_found';
  end if;

  if v_session.status = 'submitted' then
    select result_payload into v_result
    from public.tka_v1_1_diagnostic_results
    where session_id = p_session_id and student_id = p_student_id;
    if v_result is null then
      raise exception using errcode = '55000', message = 'submitted_result_missing';
    end if;
    return jsonb_build_object('alreadySubmitted', true, 'result', v_result);
  end if;

  if v_session.status <> 'in_progress' then
    raise exception using errcode = '55000', message = 'assessment_not_in_progress';
  end if;
  if v_session.expires_at <= v_now then
    update public.tka_v1_1_student_assessment_sessions
    set status = 'expired', updated_at = v_now
    where id = p_session_id;
    insert into public.tka_v1_1_diagnostic_events(session_id, student_id, event_type, event_payload)
    values (p_session_id, p_student_id, 'session_expired', '{}'::jsonb);
    return jsonb_build_object('alreadySubmitted', false, 'expired', true);
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_answers) as x(value)
    where jsonb_typeof(x.value) <> 'object'
       or coalesce(x.value->>'itemId', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or not (x.value ? 'answer')
  ) then
    raise exception using errcode = '22023', message = 'malformed_answer_item';
  end if;

  if (
    select count(*) <> count(distinct lower(x.value->>'itemId'))
    from jsonb_array_elements(p_answers) as x(value)
  ) then
    raise exception using errcode = '22023', message = 'duplicate_answer_item';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_answers) as x(value)
    left join public.tka_v1_1_student_assessment_items i
      on i.id = (x.value->>'itemId')::uuid and i.session_id = p_session_id
    where i.id is null
  ) then
    raise exception using errcode = '22023', message = 'answer_item_not_in_assessment';
  end if;

  for v_answer in select x.value from jsonb_array_elements(p_answers) as x(value)
  loop
    v_item_id := (v_answer->>'itemId')::uuid;
    v_answer_payload := v_answer->'answer';

    -- Clear any previous draft before validating the final answer.
    insert into public.tka_v1_1_student_responses
      (session_id, assessment_item_id, answer_payload, is_correct, answered_at, updated_at)
    values (p_session_id, v_item_id, null, null, v_now, v_now)
    on conflict (session_id, assessment_item_id) do update
      set answer_payload = null, is_correct = null, answered_at = excluded.answered_at, updated_at = excluded.updated_at;

    if v_answer_payload is null or v_answer_payload = 'null'::jsonb
       or (jsonb_typeof(v_answer_payload) = 'string' and btrim(v_answer_payload #>> '{}') = '') then
      continue;
    end if;

    if length(v_answer_payload::text) > 2000 then
      raise exception using errcode = '22023', message = 'answer_payload_too_large';
    end if;

    select * into v_item
    from public.tka_v1_1_student_assessment_items
    where id = v_item_id and session_id = p_session_id;

    if coalesce(jsonb_typeof(v_item.question_payload->'options'), '') <> 'array' then
      continue;
    end if;
    v_option_count := jsonb_array_length(v_item.question_payload->'options');
    if v_option_count < 2 or v_option_count > 12 then
      continue;
    end if;

    -- Validate the submitted JSON shape against the canonical answer-key type.
    -- Malformed or incomplete payloads are excluded, not scored as incorrect.
    if jsonb_typeof(v_item.answer_key) = 'number' then
      if jsonb_typeof(v_answer_payload) <> 'number' then
        continue;
      end if;
      v_answer_number := (v_answer_payload #>> '{}')::numeric;
      if v_answer_number <> trunc(v_answer_number)
         or v_answer_number < 0
         or v_answer_number >= v_option_count then
        continue;
      end if;
    elsif jsonb_typeof(v_item.answer_key) = 'array'
       and jsonb_typeof(v_item.answer_key->0) = 'number' then
      if jsonb_typeof(v_answer_payload) <> 'array' then
        continue;
      end if;
      if jsonb_array_length(v_answer_payload) = 0 then
        continue;
      end if;
      if exists (
        select 1 from jsonb_array_elements(v_answer_payload) as x(value)
        where case
          when jsonb_typeof(x.value) = 'number' then
            (x.value #>> '{}')::numeric <> trunc((x.value #>> '{}')::numeric)
            or (x.value #>> '{}')::numeric < 0
            or (x.value #>> '{}')::numeric >= v_option_count
          else true
        end
      ) then
        continue;
      end if;
      if (
        select count(*) <> count(distinct (x.value #>> '{}')::integer)
        from jsonb_array_elements(v_answer_payload) as x(value)
      ) then
        continue;
      end if;
      select jsonb_agg(to_jsonb(option_index) order by option_index)
      into v_normalized_answer
      from (
        select distinct (x.value #>> '{}')::integer as option_index
        from jsonb_array_elements(v_answer_payload) as x(value)
      ) normalized;
      v_answer_payload := v_normalized_answer;
    elsif jsonb_typeof(v_item.answer_key) = 'array'
       and jsonb_typeof(v_item.answer_key->0) = 'boolean' then
      if jsonb_typeof(v_answer_payload) <> 'array' then
        continue;
      end if;
      if jsonb_array_length(v_answer_payload) <> v_option_count then
        continue;
      end if;
      if exists (
        select 1 from jsonb_array_elements(v_answer_payload) as x(value)
        where jsonb_typeof(x.value) <> 'boolean'
      ) then
        continue;
      end if;
    else
      continue;
    end if;

    v_correct := (v_answer_payload = v_item.answer_key);

    insert into public.tka_v1_1_student_responses
      (session_id, assessment_item_id, answer_payload, is_correct, answered_at)
    values (p_session_id, v_item_id, v_answer_payload, v_correct, v_now)
    on conflict (session_id, assessment_item_id) do update
      set answer_payload = excluded.answer_payload, is_correct = excluded.is_correct,
          answered_at = excluded.answered_at, updated_at = v_now;
  end loop;

  with evidence as (
    select i.question_id, i.competency_node_id, i.question_payload->>'competencyLabel' as competency_label,
           r.is_correct
    from public.tka_v1_1_student_assessment_items i
    join public.tka_v1_1_student_responses r
      on r.session_id = i.session_id and r.assessment_item_id = i.id
    join public.tka_question_competency_mappings m
      on m.id = i.mapping_id and m.question_id = i.question_id
     and m.competency_node_id = i.competency_node_id
     and m.mapping_role = 'primary' and m.mapping_status = 'approved'
    join public.tka_v1_1_question_release_gate g
      on g.question_id = i.question_id and g.review_status = 'content_pass'
     and g.jenjang = v_session.jenjang and g.mapel = v_session.mapel
    join public.question_bank q
      on q.id = i.question_id and q.is_active is true
     and q.is_official_exam is true and q.school_id is null
     and q.jenjang = v_session.jenjang and q.mapel = v_session.mapel
    join public.tka_competency_nodes n
      on n.id = i.competency_node_id and n.node_type in ('subkompetensi','subelemen')
    join public.tka_framework_versions f
      on f.id = n.framework_version_id and f.status = 'verified'
     and f.id = v_session.framework_version_id
    where i.session_id = p_session_id and r.is_correct is not null
    group by i.question_id, i.competency_node_id, i.question_payload, r.is_correct
  ),
  grouped as (
    select competency_node_id,
           max(nullif(competency_label, '')) as competency_label,
           count(*)::integer as total,
           count(*) filter (where is_correct)::integer as correct
    from evidence
    group by competency_node_id
  ),
  classified as (
    select *,
      round(correct::numeric * 100 / nullif(total, 0))::integer as accuracy_pct,
      case when correct::numeric / nullif(total,0) >= 0.8 then 'likely_strength'
           when correct::numeric / nullif(total,0) >= 0.6 then 'likely_developing'
           else 'likely_support' end as tendency_status,
      case when total >= 5 then 'stronger' when total >= 3 then 'moderate'
           else 'low' end as confidence,
      (total < 3) as is_preliminary
    from grouped
  )
  select
    coalesce(sum(total),0)::integer,
    coalesce(jsonb_agg(jsonb_build_object(
      'competencyNodeId', competency_node_id,
      'competencyLabel', coalesce(competency_label, 'Kompetensi resmi'),
      'total', total,
      'correct', correct,
      'accuracyPct', accuracy_pct,
      'evidenceStatus', case when total < 3 then 'insufficient_evidence'
                             when correct::numeric / nullif(total,0) >= 0.8 then 'strength'
                             when correct::numeric / nullif(total,0) < 0.6 then 'needs_support'
                             else 'developing' end,
      'tendencyStatus', tendency_status,
      'tendencyLabel', case tendency_status
        when 'likely_strength' then 'Indikasi penguasaan'
        when 'likely_developing' then 'Indikasi mulai berkembang'
        else 'Indikasi perlu penguatan' end,
      'confidence', confidence,
      'confidenceLabel', case confidence when 'stronger' then 'Relatif lebih kuat'
                             when 'moderate' then 'Sedang' else 'Rendah' end,
      'isPreliminary', is_preliminary,
      'recommendation', case
        when tendency_status = 'likely_support' then 'Berikan latihan terarah pada kompetensi ini, lalu amati apakah hasilnya semakin konsisten.'
        when tendency_status = 'likely_developing' then 'Lanjutkan latihan penguatan bertahap untuk membangun konsistensi.'
        else 'Pertahankan kemampuan melalui latihan dengan variasi konteks dan tingkat tantangan.' end,
      'interpretationNote', case when is_preliminary
        then 'Ini indikasi awal, bukan kesimpulan penguasaan. Perbarui setelah lebih banyak jawaban terkumpul.'
        else 'Indikasi didasarkan pada jawaban yang tersedia dan dapat berubah ketika bukti belajar bertambah.' end
    ) order by accuracy_pct asc, competency_label asc), '[]'::jsonb)
  into v_evidence, v_competencies
  from classified;

  v_result := jsonb_build_object(
    'minimumEvidence', 3,
    'eligibleEvidence', v_evidence,
    'hasSufficientEvidence', (
      jsonb_array_length(v_competencies) > 0
      and not exists (
        select 1 from jsonb_array_elements(v_competencies) as x(value)
        where (x.value->>'isPreliminary')::boolean
      )
    ),
    'competencies', v_competencies
  );

  update public.tka_v1_1_student_assessment_sessions
  set status = 'submitted', submitted_at = v_now, updated_at = v_now
  where id = p_session_id and student_id = p_student_id and status = 'in_progress';

  insert into public.tka_v1_1_diagnostic_results
    (session_id, student_id, school_id, jenjang, mapel, eligible_evidence, is_preliminary, result_payload)
  values (
    p_session_id, p_student_id, v_session.school_id, v_session.jenjang, v_session.mapel,
    v_evidence,
    (v_evidence = 0 or exists (
      select 1 from jsonb_array_elements(v_competencies) as x(value)
      where (x.value->>'isPreliminary')::boolean
    )),
    v_result
  );

  insert into public.tka_v1_1_diagnostic_events(session_id, student_id, event_type, event_payload)
  values
    (p_session_id, p_student_id, 'session_submitted',
     jsonb_build_object('answeredCount', (select count(*) from public.tka_v1_1_student_responses where session_id = p_session_id and answer_payload is not null))),
    (p_session_id, p_student_id, 'result_created',
     jsonb_build_object('eligibleEvidence', v_evidence, 'competencyCount', jsonb_array_length(v_competencies)));

  return jsonb_build_object('alreadySubmitted', false, 'result', v_result);
end;
$$;

revoke all on function public.tka_v1_1_submit_student_assessment(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.tka_v1_1_submit_student_assessment(uuid, uuid, jsonb) to service_role;

-- All V1.1 student records are server-only. No browser role gets table access.
do $$
declare
  t text;
begin
  foreach t in array array[
    'tka_v1_1_student_assessment_sessions',
    'tka_v1_1_student_assessment_items',
    'tka_v1_1_student_responses',
    'tka_v1_1_diagnostic_results',
    'tka_v1_1_diagnostic_events'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update on table public.%I to service_role', t);
    execute format(
      'create policy %I on public.%I for all to service_role using (true) with check (true)',
      t || '_service_role_only', t
    );
  end loop;
end $$;

-- Audit events are append-only even for the server API role.
revoke update, delete on table public.tka_v1_1_diagnostic_events from service_role;
grant select, insert on table public.tka_v1_1_diagnostic_events to service_role;

commit;

       or coalesce(x.value->>'mapping_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12} A submitted test is scored only by the
-- transactional submit function below; draft rows always keep is_correct = NULL.
create or replace function public.tka_v1_1_save_student_assessment_responses(
  p_session_id uuid,
  p_student_id uuid,
  p_answers jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog
as $function$
declare
  v_session public.tka_v1_1_student_assessment_sessions%rowtype;
  v_answer jsonb;
  v_item_id uuid;
  v_answer_payload jsonb;
  v_now timestamptz := clock_timestamp();
  v_saved integer := 0;
  v_input_count integer := 0;
  v_unique_count integer := 0;
begin
  if p_session_id is null or p_student_id is null
     or p_answers is null or jsonb_typeof(p_answers) is distinct from 'array'
     or jsonb_array_length(p_answers) > 60 then
    raise exception using errcode = '22023', message = 'invalid_draft_payload';
  end if;
  select * into v_session
  from public.tka_v1_1_student_assessment_sessions
  where id = p_session_id and student_id = p_student_id
  for update;
  if not found then raise exception using errcode = 'P0002', message = 'assessment_not_found'; end if;
  if v_session.status <> 'in_progress' then raise exception using errcode = '55000', message = 'assessment_not_in_progress'; end if;
  if v_session.expires_at <= v_now then
    update public.tka_v1_1_student_assessment_sessions set status = 'expired', updated_at = v_now
    where id = p_session_id and student_id = p_student_id;
    insert into public.tka_v1_1_diagnostic_events(session_id, student_id, event_type, event_payload)
    values (p_session_id, p_student_id, 'session_expired', '{}'::jsonb);
    return jsonb_build_object('expired', true, 'savedCount', 0);
  end if;
  select count(*), count(distinct lower(x.value->>'itemId'))
  into v_input_count, v_unique_count
  from jsonb_array_elements(p_answers) x(value);
  if v_input_count <> v_unique_count then raise exception using errcode = '22023', message = 'duplicate_draft_item'; end if;
  for v_answer in select x.value from jsonb_array_elements(p_answers) x(value)
  loop
    if jsonb_typeof(v_answer) <> 'object' then raise exception using errcode = '22023', message = 'malformed_draft_item'; end if;
    if coalesce(v_answer->>'itemId', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception using errcode = '22023', message = 'malformed_draft_item';
    end if;
    if not (v_answer ? 'answer') then raise exception using errcode = '22023', message = 'malformed_draft_item'; end if;
    v_item_id := (v_answer->>'itemId')::uuid;
    if not exists (select 1 from public.tka_v1_1_student_assessment_items where id = v_item_id and session_id = p_session_id) then
      raise exception using errcode = '22023', message = 'draft_item_not_in_assessment';
    end if;
    v_answer_payload := v_answer->'answer';
    if length(coalesce(v_answer_payload::text, 'null')) > 2000 then raise exception using errcode = '22023', message = 'draft_answer_too_large'; end if;
    insert into public.tka_v1_1_student_responses
      (session_id, assessment_item_id, answer_payload, is_correct, answered_at, updated_at)
    values (p_session_id, v_item_id, nullif(v_answer_payload, 'null'::jsonb), null, v_now, v_now)
    on conflict (session_id, assessment_item_id) do update
      set answer_payload = excluded.answer_payload, is_correct = null,
          answered_at = excluded.answered_at, updated_at = excluded.updated_at;
    v_saved := v_saved + 1;
  end loop;
  return jsonb_build_object('expired', false, 'savedCount', v_saved);
end;
$function$;

revoke all on function public.tka_v1_1_save_student_assessment_responses(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.tka_v1_1_save_student_assessment_responses(uuid, uuid, jsonb) to service_role;

-- Transactional submit and server-side scoring.
-- SECURITY INVOKER: called only by the Edge Function using service_role.
-- The browser never receives the answer key and never supplies correctness flags.
create or replace function public.tka_v1_1_submit_student_assessment(
  p_session_id uuid,
  p_student_id uuid,
  p_answers jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog
as $$
declare
  v_session public.tka_v1_1_student_assessment_sessions%rowtype;
  v_answer jsonb;
  v_item public.tka_v1_1_student_assessment_items%rowtype;
  v_item_id uuid;
  v_answer_payload jsonb;
  v_normalized_answer jsonb;
  v_option_count integer;
  v_answer_number numeric;
  v_correct boolean;
  v_now timestamptz := clock_timestamp();
  v_result jsonb;
  v_competencies jsonb;
  v_evidence integer := 0;
begin
  if p_session_id is null or p_student_id is null then
    raise exception using errcode = '22023', message = 'invalid_assessment_identity';
  end if;
  if p_answers is null then
    raise exception using errcode = '22023', message = 'invalid_answers_payload';
  end if;
  if jsonb_typeof(p_answers) is distinct from 'array' then
    raise exception using errcode = '22023', message = 'invalid_answers_payload';
  end if;
  if jsonb_array_length(p_answers) > 60 then
    raise exception using errcode = '22023', message = 'invalid_answers_payload';
  end if;

  select * into v_session
  from public.tka_v1_1_student_assessment_sessions
  where id = p_session_id and student_id = p_student_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'assessment_not_found';
  end if;

  if v_session.status = 'submitted' then
    select result_payload into v_result
    from public.tka_v1_1_diagnostic_results
    where session_id = p_session_id and student_id = p_student_id;
    if v_result is null then
      raise exception using errcode = '55000', message = 'submitted_result_missing';
    end if;
    return jsonb_build_object('alreadySubmitted', true, 'result', v_result);
  end if;

  if v_session.status <> 'in_progress' then
    raise exception using errcode = '55000', message = 'assessment_not_in_progress';
  end if;
  if v_session.expires_at <= v_now then
    update public.tka_v1_1_student_assessment_sessions
    set status = 'expired', updated_at = v_now
    where id = p_session_id;
    insert into public.tka_v1_1_diagnostic_events(session_id, student_id, event_type, event_payload)
    values (p_session_id, p_student_id, 'session_expired', '{}'::jsonb);
    return jsonb_build_object('alreadySubmitted', false, 'expired', true);
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_answers) as x(value)
    where jsonb_typeof(x.value) <> 'object'
       or coalesce(x.value->>'itemId', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or not (x.value ? 'answer')
  ) then
    raise exception using errcode = '22023', message = 'malformed_answer_item';
  end if;

  if (
    select count(*) <> count(distinct lower(x.value->>'itemId'))
    from jsonb_array_elements(p_answers) as x(value)
  ) then
    raise exception using errcode = '22023', message = 'duplicate_answer_item';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_answers) as x(value)
    left join public.tka_v1_1_student_assessment_items i
      on i.id = (x.value->>'itemId')::uuid and i.session_id = p_session_id
    where i.id is null
  ) then
    raise exception using errcode = '22023', message = 'answer_item_not_in_assessment';
  end if;

  for v_answer in select x.value from jsonb_array_elements(p_answers) as x(value)
  loop
    v_item_id := (v_answer->>'itemId')::uuid;
    v_answer_payload := v_answer->'answer';

    -- Clear any previous draft before validating the final answer.
    insert into public.tka_v1_1_student_responses
      (session_id, assessment_item_id, answer_payload, is_correct, answered_at, updated_at)
    values (p_session_id, v_item_id, null, null, v_now, v_now)
    on conflict (session_id, assessment_item_id) do update
      set answer_payload = null, is_correct = null, answered_at = excluded.answered_at, updated_at = excluded.updated_at;

    if v_answer_payload is null or v_answer_payload = 'null'::jsonb
       or (jsonb_typeof(v_answer_payload) = 'string' and btrim(v_answer_payload #>> '{}') = '') then
      continue;
    end if;

    if length(v_answer_payload::text) > 2000 then
      raise exception using errcode = '22023', message = 'answer_payload_too_large';
    end if;

    select * into v_item
    from public.tka_v1_1_student_assessment_items
    where id = v_item_id and session_id = p_session_id;

    if coalesce(jsonb_typeof(v_item.question_payload->'options'), '') <> 'array' then
      continue;
    end if;
    v_option_count := jsonb_array_length(v_item.question_payload->'options');
    if v_option_count < 2 or v_option_count > 12 then
      continue;
    end if;

    -- Validate the submitted JSON shape against the canonical answer-key type.
    -- Malformed or incomplete payloads are excluded, not scored as incorrect.
    if jsonb_typeof(v_item.answer_key) = 'number' then
      if jsonb_typeof(v_answer_payload) <> 'number' then
        continue;
      end if;
      v_answer_number := (v_answer_payload #>> '{}')::numeric;
      if v_answer_number <> trunc(v_answer_number)
         or v_answer_number < 0
         or v_answer_number >= v_option_count then
        continue;
      end if;
    elsif jsonb_typeof(v_item.answer_key) = 'array'
       and jsonb_typeof(v_item.answer_key->0) = 'number' then
      if jsonb_typeof(v_answer_payload) <> 'array' then
        continue;
      end if;
      if jsonb_array_length(v_answer_payload) = 0 then
        continue;
      end if;
      if exists (
        select 1 from jsonb_array_elements(v_answer_payload) as x(value)
        where case
          when jsonb_typeof(x.value) = 'number' then
            (x.value #>> '{}')::numeric <> trunc((x.value #>> '{}')::numeric)
            or (x.value #>> '{}')::numeric < 0
            or (x.value #>> '{}')::numeric >= v_option_count
          else true
        end
      ) then
        continue;
      end if;
      if (
        select count(*) <> count(distinct (x.value #>> '{}')::integer)
        from jsonb_array_elements(v_answer_payload) as x(value)
      ) then
        continue;
      end if;
      select jsonb_agg(to_jsonb(option_index) order by option_index)
      into v_normalized_answer
      from (
        select distinct (x.value #>> '{}')::integer as option_index
        from jsonb_array_elements(v_answer_payload) as x(value)
      ) normalized;
      v_answer_payload := v_normalized_answer;
    elsif jsonb_typeof(v_item.answer_key) = 'array'
       and jsonb_typeof(v_item.answer_key->0) = 'boolean' then
      if jsonb_typeof(v_answer_payload) <> 'array' then
        continue;
      end if;
      if jsonb_array_length(v_answer_payload) <> v_option_count then
        continue;
      end if;
      if exists (
        select 1 from jsonb_array_elements(v_answer_payload) as x(value)
        where jsonb_typeof(x.value) <> 'boolean'
      ) then
        continue;
      end if;
    else
      continue;
    end if;

    v_correct := (v_answer_payload = v_item.answer_key);

    insert into public.tka_v1_1_student_responses
      (session_id, assessment_item_id, answer_payload, is_correct, answered_at)
    values (p_session_id, v_item_id, v_answer_payload, v_correct, v_now)
    on conflict (session_id, assessment_item_id) do update
      set answer_payload = excluded.answer_payload, is_correct = excluded.is_correct,
          answered_at = excluded.answered_at, updated_at = v_now;
  end loop;

  with evidence as (
    select i.question_id, i.competency_node_id, i.question_payload->>'competencyLabel' as competency_label,
           r.is_correct
    from public.tka_v1_1_student_assessment_items i
    join public.tka_v1_1_student_responses r
      on r.session_id = i.session_id and r.assessment_item_id = i.id
    join public.tka_question_competency_mappings m
      on m.id = i.mapping_id and m.question_id = i.question_id
     and m.competency_node_id = i.competency_node_id
     and m.mapping_role = 'primary' and m.mapping_status = 'approved'
    join public.tka_v1_1_question_release_gate g
      on g.question_id = i.question_id and g.review_status = 'content_pass'
     and g.jenjang = v_session.jenjang and g.mapel = v_session.mapel
    join public.question_bank q
      on q.id = i.question_id and q.is_active is true
     and q.is_official_exam is true and q.school_id is null
     and q.jenjang = v_session.jenjang and q.mapel = v_session.mapel
    join public.tka_competency_nodes n
      on n.id = i.competency_node_id and n.node_type in ('subkompetensi','subelemen')
    join public.tka_framework_versions f
      on f.id = n.framework_version_id and f.status = 'verified'
     and f.id = v_session.framework_version_id
    where i.session_id = p_session_id and r.is_correct is not null
    group by i.question_id, i.competency_node_id, i.question_payload, r.is_correct
  ),
  grouped as (
    select competency_node_id,
           max(nullif(competency_label, '')) as competency_label,
           count(*)::integer as total,
           count(*) filter (where is_correct)::integer as correct
    from evidence
    group by competency_node_id
  ),
  classified as (
    select *,
      round(correct::numeric * 100 / nullif(total, 0))::integer as accuracy_pct,
      case when correct::numeric / nullif(total,0) >= 0.8 then 'likely_strength'
           when correct::numeric / nullif(total,0) >= 0.6 then 'likely_developing'
           else 'likely_support' end as tendency_status,
      case when total >= 5 then 'stronger' when total >= 3 then 'moderate'
           else 'low' end as confidence,
      (total < 3) as is_preliminary
    from grouped
  )
  select
    coalesce(sum(total),0)::integer,
    coalesce(jsonb_agg(jsonb_build_object(
      'competencyNodeId', competency_node_id,
      'competencyLabel', coalesce(competency_label, 'Kompetensi resmi'),
      'total', total,
      'correct', correct,
      'accuracyPct', accuracy_pct,
      'evidenceStatus', case when total < 3 then 'insufficient_evidence'
                             when correct::numeric / nullif(total,0) >= 0.8 then 'strength'
                             when correct::numeric / nullif(total,0) < 0.6 then 'needs_support'
                             else 'developing' end,
      'tendencyStatus', tendency_status,
      'tendencyLabel', case tendency_status
        when 'likely_strength' then 'Indikasi penguasaan'
        when 'likely_developing' then 'Indikasi mulai berkembang'
        else 'Indikasi perlu penguatan' end,
      'confidence', confidence,
      'confidenceLabel', case confidence when 'stronger' then 'Relatif lebih kuat'
                             when 'moderate' then 'Sedang' else 'Rendah' end,
      'isPreliminary', is_preliminary,
      'recommendation', case
        when tendency_status = 'likely_support' then 'Berikan latihan terarah pada kompetensi ini, lalu amati apakah hasilnya semakin konsisten.'
        when tendency_status = 'likely_developing' then 'Lanjutkan latihan penguatan bertahap untuk membangun konsistensi.'
        else 'Pertahankan kemampuan melalui latihan dengan variasi konteks dan tingkat tantangan.' end,
      'interpretationNote', case when is_preliminary
        then 'Ini indikasi awal, bukan kesimpulan penguasaan. Perbarui setelah lebih banyak jawaban terkumpul.'
        else 'Indikasi didasarkan pada jawaban yang tersedia dan dapat berubah ketika bukti belajar bertambah.' end
    ) order by accuracy_pct asc, competency_label asc), '[]'::jsonb)
  into v_evidence, v_competencies
  from classified;

  v_result := jsonb_build_object(
    'minimumEvidence', 3,
    'eligibleEvidence', v_evidence,
    'hasSufficientEvidence', (
      jsonb_array_length(v_competencies) > 0
      and not exists (
        select 1 from jsonb_array_elements(v_competencies) as x(value)
        where (x.value->>'isPreliminary')::boolean
      )
    ),
    'competencies', v_competencies
  );

  update public.tka_v1_1_student_assessment_sessions
  set status = 'submitted', submitted_at = v_now, updated_at = v_now
  where id = p_session_id and student_id = p_student_id and status = 'in_progress';

  insert into public.tka_v1_1_diagnostic_results
    (session_id, student_id, school_id, jenjang, mapel, eligible_evidence, is_preliminary, result_payload)
  values (
    p_session_id, p_student_id, v_session.school_id, v_session.jenjang, v_session.mapel,
    v_evidence,
    (v_evidence = 0 or exists (
      select 1 from jsonb_array_elements(v_competencies) as x(value)
      where (x.value->>'isPreliminary')::boolean
    )),
    v_result
  );

  insert into public.tka_v1_1_diagnostic_events(session_id, student_id, event_type, event_payload)
  values
    (p_session_id, p_student_id, 'session_submitted',
     jsonb_build_object('answeredCount', (select count(*) from public.tka_v1_1_student_responses where session_id = p_session_id and answer_payload is not null))),
    (p_session_id, p_student_id, 'result_created',
     jsonb_build_object('eligibleEvidence', v_evidence, 'competencyCount', jsonb_array_length(v_competencies)));

  return jsonb_build_object('alreadySubmitted', false, 'result', v_result);
end;
$$;

revoke all on function public.tka_v1_1_submit_student_assessment(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.tka_v1_1_submit_student_assessment(uuid, uuid, jsonb) to service_role;

-- All V1.1 student records are server-only. No browser role gets table access.
do $$
declare
  t text;
begin
  foreach t in array array[
    'tka_v1_1_student_assessment_sessions',
    'tka_v1_1_student_assessment_items',
    'tka_v1_1_student_responses',
    'tka_v1_1_diagnostic_results',
    'tka_v1_1_diagnostic_events'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update on table public.%I to service_role', t);
    execute format(
      'create policy %I on public.%I for all to service_role using (true) with check (true)',
      t || '_service_role_only', t
    );
  end loop;
end $$;

-- Audit events are append-only even for the server API role.
revoke update, delete on table public.tka_v1_1_diagnostic_events from service_role;
grant select, insert on table public.tka_v1_1_diagnostic_events to service_role;

commit;

       or coalesce(x.value->>'competency_node_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12} A submitted test is scored only by the
-- transactional submit function below; draft rows always keep is_correct = NULL.
create or replace function public.tka_v1_1_save_student_assessment_responses(
  p_session_id uuid,
  p_student_id uuid,
  p_answers jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog
as $function$
declare
  v_session public.tka_v1_1_student_assessment_sessions%rowtype;
  v_answer jsonb;
  v_item_id uuid;
  v_answer_payload jsonb;
  v_now timestamptz := clock_timestamp();
  v_saved integer := 0;
  v_input_count integer := 0;
  v_unique_count integer := 0;
begin
  if p_session_id is null or p_student_id is null
     or p_answers is null or jsonb_typeof(p_answers) is distinct from 'array'
     or jsonb_array_length(p_answers) > 60 then
    raise exception using errcode = '22023', message = 'invalid_draft_payload';
  end if;
  select * into v_session
  from public.tka_v1_1_student_assessment_sessions
  where id = p_session_id and student_id = p_student_id
  for update;
  if not found then raise exception using errcode = 'P0002', message = 'assessment_not_found'; end if;
  if v_session.status <> 'in_progress' then raise exception using errcode = '55000', message = 'assessment_not_in_progress'; end if;
  if v_session.expires_at <= v_now then
    update public.tka_v1_1_student_assessment_sessions set status = 'expired', updated_at = v_now
    where id = p_session_id and student_id = p_student_id;
    insert into public.tka_v1_1_diagnostic_events(session_id, student_id, event_type, event_payload)
    values (p_session_id, p_student_id, 'session_expired', '{}'::jsonb);
    return jsonb_build_object('expired', true, 'savedCount', 0);
  end if;
  select count(*), count(distinct lower(x.value->>'itemId'))
  into v_input_count, v_unique_count
  from jsonb_array_elements(p_answers) x(value);
  if v_input_count <> v_unique_count then raise exception using errcode = '22023', message = 'duplicate_draft_item'; end if;
  for v_answer in select x.value from jsonb_array_elements(p_answers) x(value)
  loop
    if jsonb_typeof(v_answer) <> 'object' then raise exception using errcode = '22023', message = 'malformed_draft_item'; end if;
    if coalesce(v_answer->>'itemId', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception using errcode = '22023', message = 'malformed_draft_item';
    end if;
    if not (v_answer ? 'answer') then raise exception using errcode = '22023', message = 'malformed_draft_item'; end if;
    v_item_id := (v_answer->>'itemId')::uuid;
    if not exists (select 1 from public.tka_v1_1_student_assessment_items where id = v_item_id and session_id = p_session_id) then
      raise exception using errcode = '22023', message = 'draft_item_not_in_assessment';
    end if;
    v_answer_payload := v_answer->'answer';
    if length(coalesce(v_answer_payload::text, 'null')) > 2000 then raise exception using errcode = '22023', message = 'draft_answer_too_large'; end if;
    insert into public.tka_v1_1_student_responses
      (session_id, assessment_item_id, answer_payload, is_correct, answered_at, updated_at)
    values (p_session_id, v_item_id, nullif(v_answer_payload, 'null'::jsonb), null, v_now, v_now)
    on conflict (session_id, assessment_item_id) do update
      set answer_payload = excluded.answer_payload, is_correct = null,
          answered_at = excluded.answered_at, updated_at = excluded.updated_at;
    v_saved := v_saved + 1;
  end loop;
  return jsonb_build_object('expired', false, 'savedCount', v_saved);
end;
$function$;

revoke all on function public.tka_v1_1_save_student_assessment_responses(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.tka_v1_1_save_student_assessment_responses(uuid, uuid, jsonb) to service_role;

-- Transactional submit and server-side scoring.
-- SECURITY INVOKER: called only by the Edge Function using service_role.
-- The browser never receives the answer key and never supplies correctness flags.
create or replace function public.tka_v1_1_submit_student_assessment(
  p_session_id uuid,
  p_student_id uuid,
  p_answers jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog
as $$
declare
  v_session public.tka_v1_1_student_assessment_sessions%rowtype;
  v_answer jsonb;
  v_item public.tka_v1_1_student_assessment_items%rowtype;
  v_item_id uuid;
  v_answer_payload jsonb;
  v_normalized_answer jsonb;
  v_option_count integer;
  v_answer_number numeric;
  v_correct boolean;
  v_now timestamptz := clock_timestamp();
  v_result jsonb;
  v_competencies jsonb;
  v_evidence integer := 0;
begin
  if p_session_id is null or p_student_id is null then
    raise exception using errcode = '22023', message = 'invalid_assessment_identity';
  end if;
  if p_answers is null then
    raise exception using errcode = '22023', message = 'invalid_answers_payload';
  end if;
  if jsonb_typeof(p_answers) is distinct from 'array' then
    raise exception using errcode = '22023', message = 'invalid_answers_payload';
  end if;
  if jsonb_array_length(p_answers) > 60 then
    raise exception using errcode = '22023', message = 'invalid_answers_payload';
  end if;

  select * into v_session
  from public.tka_v1_1_student_assessment_sessions
  where id = p_session_id and student_id = p_student_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'assessment_not_found';
  end if;

  if v_session.status = 'submitted' then
    select result_payload into v_result
    from public.tka_v1_1_diagnostic_results
    where session_id = p_session_id and student_id = p_student_id;
    if v_result is null then
      raise exception using errcode = '55000', message = 'submitted_result_missing';
    end if;
    return jsonb_build_object('alreadySubmitted', true, 'result', v_result);
  end if;

  if v_session.status <> 'in_progress' then
    raise exception using errcode = '55000', message = 'assessment_not_in_progress';
  end if;
  if v_session.expires_at <= v_now then
    update public.tka_v1_1_student_assessment_sessions
    set status = 'expired', updated_at = v_now
    where id = p_session_id;
    insert into public.tka_v1_1_diagnostic_events(session_id, student_id, event_type, event_payload)
    values (p_session_id, p_student_id, 'session_expired', '{}'::jsonb);
    return jsonb_build_object('alreadySubmitted', false, 'expired', true);
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_answers) as x(value)
    where jsonb_typeof(x.value) <> 'object'
       or coalesce(x.value->>'itemId', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or not (x.value ? 'answer')
  ) then
    raise exception using errcode = '22023', message = 'malformed_answer_item';
  end if;

  if (
    select count(*) <> count(distinct lower(x.value->>'itemId'))
    from jsonb_array_elements(p_answers) as x(value)
  ) then
    raise exception using errcode = '22023', message = 'duplicate_answer_item';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_answers) as x(value)
    left join public.tka_v1_1_student_assessment_items i
      on i.id = (x.value->>'itemId')::uuid and i.session_id = p_session_id
    where i.id is null
  ) then
    raise exception using errcode = '22023', message = 'answer_item_not_in_assessment';
  end if;

  for v_answer in select x.value from jsonb_array_elements(p_answers) as x(value)
  loop
    v_item_id := (v_answer->>'itemId')::uuid;
    v_answer_payload := v_answer->'answer';

    -- Clear any previous draft before validating the final answer.
    insert into public.tka_v1_1_student_responses
      (session_id, assessment_item_id, answer_payload, is_correct, answered_at, updated_at)
    values (p_session_id, v_item_id, null, null, v_now, v_now)
    on conflict (session_id, assessment_item_id) do update
      set answer_payload = null, is_correct = null, answered_at = excluded.answered_at, updated_at = excluded.updated_at;

    if v_answer_payload is null or v_answer_payload = 'null'::jsonb
       or (jsonb_typeof(v_answer_payload) = 'string' and btrim(v_answer_payload #>> '{}') = '') then
      continue;
    end if;

    if length(v_answer_payload::text) > 2000 then
      raise exception using errcode = '22023', message = 'answer_payload_too_large';
    end if;

    select * into v_item
    from public.tka_v1_1_student_assessment_items
    where id = v_item_id and session_id = p_session_id;

    if coalesce(jsonb_typeof(v_item.question_payload->'options'), '') <> 'array' then
      continue;
    end if;
    v_option_count := jsonb_array_length(v_item.question_payload->'options');
    if v_option_count < 2 or v_option_count > 12 then
      continue;
    end if;

    -- Validate the submitted JSON shape against the canonical answer-key type.
    -- Malformed or incomplete payloads are excluded, not scored as incorrect.
    if jsonb_typeof(v_item.answer_key) = 'number' then
      if jsonb_typeof(v_answer_payload) <> 'number' then
        continue;
      end if;
      v_answer_number := (v_answer_payload #>> '{}')::numeric;
      if v_answer_number <> trunc(v_answer_number)
         or v_answer_number < 0
         or v_answer_number >= v_option_count then
        continue;
      end if;
    elsif jsonb_typeof(v_item.answer_key) = 'array'
       and jsonb_typeof(v_item.answer_key->0) = 'number' then
      if jsonb_typeof(v_answer_payload) <> 'array' then
        continue;
      end if;
      if jsonb_array_length(v_answer_payload) = 0 then
        continue;
      end if;
      if exists (
        select 1 from jsonb_array_elements(v_answer_payload) as x(value)
        where case
          when jsonb_typeof(x.value) = 'number' then
            (x.value #>> '{}')::numeric <> trunc((x.value #>> '{}')::numeric)
            or (x.value #>> '{}')::numeric < 0
            or (x.value #>> '{}')::numeric >= v_option_count
          else true
        end
      ) then
        continue;
      end if;
      if (
        select count(*) <> count(distinct (x.value #>> '{}')::integer)
        from jsonb_array_elements(v_answer_payload) as x(value)
      ) then
        continue;
      end if;
      select jsonb_agg(to_jsonb(option_index) order by option_index)
      into v_normalized_answer
      from (
        select distinct (x.value #>> '{}')::integer as option_index
        from jsonb_array_elements(v_answer_payload) as x(value)
      ) normalized;
      v_answer_payload := v_normalized_answer;
    elsif jsonb_typeof(v_item.answer_key) = 'array'
       and jsonb_typeof(v_item.answer_key->0) = 'boolean' then
      if jsonb_typeof(v_answer_payload) <> 'array' then
        continue;
      end if;
      if jsonb_array_length(v_answer_payload) <> v_option_count then
        continue;
      end if;
      if exists (
        select 1 from jsonb_array_elements(v_answer_payload) as x(value)
        where jsonb_typeof(x.value) <> 'boolean'
      ) then
        continue;
      end if;
    else
      continue;
    end if;

    v_correct := (v_answer_payload = v_item.answer_key);

    insert into public.tka_v1_1_student_responses
      (session_id, assessment_item_id, answer_payload, is_correct, answered_at)
    values (p_session_id, v_item_id, v_answer_payload, v_correct, v_now)
    on conflict (session_id, assessment_item_id) do update
      set answer_payload = excluded.answer_payload, is_correct = excluded.is_correct,
          answered_at = excluded.answered_at, updated_at = v_now;
  end loop;

  with evidence as (
    select i.question_id, i.competency_node_id, i.question_payload->>'competencyLabel' as competency_label,
           r.is_correct
    from public.tka_v1_1_student_assessment_items i
    join public.tka_v1_1_student_responses r
      on r.session_id = i.session_id and r.assessment_item_id = i.id
    join public.tka_question_competency_mappings m
      on m.id = i.mapping_id and m.question_id = i.question_id
     and m.competency_node_id = i.competency_node_id
     and m.mapping_role = 'primary' and m.mapping_status = 'approved'
    join public.tka_v1_1_question_release_gate g
      on g.question_id = i.question_id and g.review_status = 'content_pass'
     and g.jenjang = v_session.jenjang and g.mapel = v_session.mapel
    join public.question_bank q
      on q.id = i.question_id and q.is_active is true
     and q.is_official_exam is true and q.school_id is null
     and q.jenjang = v_session.jenjang and q.mapel = v_session.mapel
    join public.tka_competency_nodes n
      on n.id = i.competency_node_id and n.node_type in ('subkompetensi','subelemen')
    join public.tka_framework_versions f
      on f.id = n.framework_version_id and f.status = 'verified'
     and f.id = v_session.framework_version_id
    where i.session_id = p_session_id and r.is_correct is not null
    group by i.question_id, i.competency_node_id, i.question_payload, r.is_correct
  ),
  grouped as (
    select competency_node_id,
           max(nullif(competency_label, '')) as competency_label,
           count(*)::integer as total,
           count(*) filter (where is_correct)::integer as correct
    from evidence
    group by competency_node_id
  ),
  classified as (
    select *,
      round(correct::numeric * 100 / nullif(total, 0))::integer as accuracy_pct,
      case when correct::numeric / nullif(total,0) >= 0.8 then 'likely_strength'
           when correct::numeric / nullif(total,0) >= 0.6 then 'likely_developing'
           else 'likely_support' end as tendency_status,
      case when total >= 5 then 'stronger' when total >= 3 then 'moderate'
           else 'low' end as confidence,
      (total < 3) as is_preliminary
    from grouped
  )
  select
    coalesce(sum(total),0)::integer,
    coalesce(jsonb_agg(jsonb_build_object(
      'competencyNodeId', competency_node_id,
      'competencyLabel', coalesce(competency_label, 'Kompetensi resmi'),
      'total', total,
      'correct', correct,
      'accuracyPct', accuracy_pct,
      'evidenceStatus', case when total < 3 then 'insufficient_evidence'
                             when correct::numeric / nullif(total,0) >= 0.8 then 'strength'
                             when correct::numeric / nullif(total,0) < 0.6 then 'needs_support'
                             else 'developing' end,
      'tendencyStatus', tendency_status,
      'tendencyLabel', case tendency_status
        when 'likely_strength' then 'Indikasi penguasaan'
        when 'likely_developing' then 'Indikasi mulai berkembang'
        else 'Indikasi perlu penguatan' end,
      'confidence', confidence,
      'confidenceLabel', case confidence when 'stronger' then 'Relatif lebih kuat'
                             when 'moderate' then 'Sedang' else 'Rendah' end,
      'isPreliminary', is_preliminary,
      'recommendation', case
        when tendency_status = 'likely_support' then 'Berikan latihan terarah pada kompetensi ini, lalu amati apakah hasilnya semakin konsisten.'
        when tendency_status = 'likely_developing' then 'Lanjutkan latihan penguatan bertahap untuk membangun konsistensi.'
        else 'Pertahankan kemampuan melalui latihan dengan variasi konteks dan tingkat tantangan.' end,
      'interpretationNote', case when is_preliminary
        then 'Ini indikasi awal, bukan kesimpulan penguasaan. Perbarui setelah lebih banyak jawaban terkumpul.'
        else 'Indikasi didasarkan pada jawaban yang tersedia dan dapat berubah ketika bukti belajar bertambah.' end
    ) order by accuracy_pct asc, competency_label asc), '[]'::jsonb)
  into v_evidence, v_competencies
  from classified;

  v_result := jsonb_build_object(
    'minimumEvidence', 3,
    'eligibleEvidence', v_evidence,
    'hasSufficientEvidence', (
      jsonb_array_length(v_competencies) > 0
      and not exists (
        select 1 from jsonb_array_elements(v_competencies) as x(value)
        where (x.value->>'isPreliminary')::boolean
      )
    ),
    'competencies', v_competencies
  );

  update public.tka_v1_1_student_assessment_sessions
  set status = 'submitted', submitted_at = v_now, updated_at = v_now
  where id = p_session_id and student_id = p_student_id and status = 'in_progress';

  insert into public.tka_v1_1_diagnostic_results
    (session_id, student_id, school_id, jenjang, mapel, eligible_evidence, is_preliminary, result_payload)
  values (
    p_session_id, p_student_id, v_session.school_id, v_session.jenjang, v_session.mapel,
    v_evidence,
    (v_evidence = 0 or exists (
      select 1 from jsonb_array_elements(v_competencies) as x(value)
      where (x.value->>'isPreliminary')::boolean
    )),
    v_result
  );

  insert into public.tka_v1_1_diagnostic_events(session_id, student_id, event_type, event_payload)
  values
    (p_session_id, p_student_id, 'session_submitted',
     jsonb_build_object('answeredCount', (select count(*) from public.tka_v1_1_student_responses where session_id = p_session_id and answer_payload is not null))),
    (p_session_id, p_student_id, 'result_created',
     jsonb_build_object('eligibleEvidence', v_evidence, 'competencyCount', jsonb_array_length(v_competencies)));

  return jsonb_build_object('alreadySubmitted', false, 'result', v_result);
end;
$$;

revoke all on function public.tka_v1_1_submit_student_assessment(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.tka_v1_1_submit_student_assessment(uuid, uuid, jsonb) to service_role;

-- All V1.1 student records are server-only. No browser role gets table access.
do $$
declare
  t text;
begin
  foreach t in array array[
    'tka_v1_1_student_assessment_sessions',
    'tka_v1_1_student_assessment_items',
    'tka_v1_1_student_responses',
    'tka_v1_1_diagnostic_results',
    'tka_v1_1_diagnostic_events'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update on table public.%I to service_role', t);
    execute format(
      'create policy %I on public.%I for all to service_role using (true) with check (true)',
      t || '_service_role_only', t
    );
  end loop;
end $$;

-- Audit events are append-only even for the server API role.
revoke update, delete on table public.tka_v1_1_diagnostic_events from service_role;
grant select, insert on table public.tka_v1_1_diagnostic_events to service_role;

commit;

       or coalesce(x.value->>'position', '') !~ '^[1-9][0-9]* A submitted test is scored only by the
-- transactional submit function below; draft rows always keep is_correct = NULL.
create or replace function public.tka_v1_1_save_student_assessment_responses(
  p_session_id uuid,
  p_student_id uuid,
  p_answers jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog
as $function$
declare
  v_session public.tka_v1_1_student_assessment_sessions%rowtype;
  v_answer jsonb;
  v_item_id uuid;
  v_answer_payload jsonb;
  v_now timestamptz := clock_timestamp();
  v_saved integer := 0;
  v_input_count integer := 0;
  v_unique_count integer := 0;
begin
  if p_session_id is null or p_student_id is null
     or p_answers is null or jsonb_typeof(p_answers) is distinct from 'array'
     or jsonb_array_length(p_answers) > 60 then
    raise exception using errcode = '22023', message = 'invalid_draft_payload';
  end if;
  select * into v_session
  from public.tka_v1_1_student_assessment_sessions
  where id = p_session_id and student_id = p_student_id
  for update;
  if not found then raise exception using errcode = 'P0002', message = 'assessment_not_found'; end if;
  if v_session.status <> 'in_progress' then raise exception using errcode = '55000', message = 'assessment_not_in_progress'; end if;
  if v_session.expires_at <= v_now then
    update public.tka_v1_1_student_assessment_sessions set status = 'expired', updated_at = v_now
    where id = p_session_id and student_id = p_student_id;
    insert into public.tka_v1_1_diagnostic_events(session_id, student_id, event_type, event_payload)
    values (p_session_id, p_student_id, 'session_expired', '{}'::jsonb);
    return jsonb_build_object('expired', true, 'savedCount', 0);
  end if;
  select count(*), count(distinct lower(x.value->>'itemId'))
  into v_input_count, v_unique_count
  from jsonb_array_elements(p_answers) x(value);
  if v_input_count <> v_unique_count then raise exception using errcode = '22023', message = 'duplicate_draft_item'; end if;
  for v_answer in select x.value from jsonb_array_elements(p_answers) x(value)
  loop
    if jsonb_typeof(v_answer) <> 'object' then raise exception using errcode = '22023', message = 'malformed_draft_item'; end if;
    if coalesce(v_answer->>'itemId', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception using errcode = '22023', message = 'malformed_draft_item';
    end if;
    if not (v_answer ? 'answer') then raise exception using errcode = '22023', message = 'malformed_draft_item'; end if;
    v_item_id := (v_answer->>'itemId')::uuid;
    if not exists (select 1 from public.tka_v1_1_student_assessment_items where id = v_item_id and session_id = p_session_id) then
      raise exception using errcode = '22023', message = 'draft_item_not_in_assessment';
    end if;
    v_answer_payload := v_answer->'answer';
    if length(coalesce(v_answer_payload::text, 'null')) > 2000 then raise exception using errcode = '22023', message = 'draft_answer_too_large'; end if;
    insert into public.tka_v1_1_student_responses
      (session_id, assessment_item_id, answer_payload, is_correct, answered_at, updated_at)
    values (p_session_id, v_item_id, nullif(v_answer_payload, 'null'::jsonb), null, v_now, v_now)
    on conflict (session_id, assessment_item_id) do update
      set answer_payload = excluded.answer_payload, is_correct = null,
          answered_at = excluded.answered_at, updated_at = excluded.updated_at;
    v_saved := v_saved + 1;
  end loop;
  return jsonb_build_object('expired', false, 'savedCount', v_saved);
end;
$function$;

revoke all on function public.tka_v1_1_save_student_assessment_responses(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.tka_v1_1_save_student_assessment_responses(uuid, uuid, jsonb) to service_role;

-- Transactional submit and server-side scoring.
-- SECURITY INVOKER: called only by the Edge Function using service_role.
-- The browser never receives the answer key and never supplies correctness flags.
create or replace function public.tka_v1_1_submit_student_assessment(
  p_session_id uuid,
  p_student_id uuid,
  p_answers jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog
as $$
declare
  v_session public.tka_v1_1_student_assessment_sessions%rowtype;
  v_answer jsonb;
  v_item public.tka_v1_1_student_assessment_items%rowtype;
  v_item_id uuid;
  v_answer_payload jsonb;
  v_normalized_answer jsonb;
  v_option_count integer;
  v_answer_number numeric;
  v_correct boolean;
  v_now timestamptz := clock_timestamp();
  v_result jsonb;
  v_competencies jsonb;
  v_evidence integer := 0;
begin
  if p_session_id is null or p_student_id is null then
    raise exception using errcode = '22023', message = 'invalid_assessment_identity';
  end if;
  if p_answers is null then
    raise exception using errcode = '22023', message = 'invalid_answers_payload';
  end if;
  if jsonb_typeof(p_answers) is distinct from 'array' then
    raise exception using errcode = '22023', message = 'invalid_answers_payload';
  end if;
  if jsonb_array_length(p_answers) > 60 then
    raise exception using errcode = '22023', message = 'invalid_answers_payload';
  end if;

  select * into v_session
  from public.tka_v1_1_student_assessment_sessions
  where id = p_session_id and student_id = p_student_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'assessment_not_found';
  end if;

  if v_session.status = 'submitted' then
    select result_payload into v_result
    from public.tka_v1_1_diagnostic_results
    where session_id = p_session_id and student_id = p_student_id;
    if v_result is null then
      raise exception using errcode = '55000', message = 'submitted_result_missing';
    end if;
    return jsonb_build_object('alreadySubmitted', true, 'result', v_result);
  end if;

  if v_session.status <> 'in_progress' then
    raise exception using errcode = '55000', message = 'assessment_not_in_progress';
  end if;
  if v_session.expires_at <= v_now then
    update public.tka_v1_1_student_assessment_sessions
    set status = 'expired', updated_at = v_now
    where id = p_session_id;
    insert into public.tka_v1_1_diagnostic_events(session_id, student_id, event_type, event_payload)
    values (p_session_id, p_student_id, 'session_expired', '{}'::jsonb);
    return jsonb_build_object('alreadySubmitted', false, 'expired', true);
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_answers) as x(value)
    where jsonb_typeof(x.value) <> 'object'
       or coalesce(x.value->>'itemId', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or not (x.value ? 'answer')
  ) then
    raise exception using errcode = '22023', message = 'malformed_answer_item';
  end if;

  if (
    select count(*) <> count(distinct lower(x.value->>'itemId'))
    from jsonb_array_elements(p_answers) as x(value)
  ) then
    raise exception using errcode = '22023', message = 'duplicate_answer_item';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_answers) as x(value)
    left join public.tka_v1_1_student_assessment_items i
      on i.id = (x.value->>'itemId')::uuid and i.session_id = p_session_id
    where i.id is null
  ) then
    raise exception using errcode = '22023', message = 'answer_item_not_in_assessment';
  end if;

  for v_answer in select x.value from jsonb_array_elements(p_answers) as x(value)
  loop
    v_item_id := (v_answer->>'itemId')::uuid;
    v_answer_payload := v_answer->'answer';

    -- Clear any previous draft before validating the final answer.
    insert into public.tka_v1_1_student_responses
      (session_id, assessment_item_id, answer_payload, is_correct, answered_at, updated_at)
    values (p_session_id, v_item_id, null, null, v_now, v_now)
    on conflict (session_id, assessment_item_id) do update
      set answer_payload = null, is_correct = null, answered_at = excluded.answered_at, updated_at = excluded.updated_at;

    if v_answer_payload is null or v_answer_payload = 'null'::jsonb
       or (jsonb_typeof(v_answer_payload) = 'string' and btrim(v_answer_payload #>> '{}') = '') then
      continue;
    end if;

    if length(v_answer_payload::text) > 2000 then
      raise exception using errcode = '22023', message = 'answer_payload_too_large';
    end if;

    select * into v_item
    from public.tka_v1_1_student_assessment_items
    where id = v_item_id and session_id = p_session_id;

    if coalesce(jsonb_typeof(v_item.question_payload->'options'), '') <> 'array' then
      continue;
    end if;
    v_option_count := jsonb_array_length(v_item.question_payload->'options');
    if v_option_count < 2 or v_option_count > 12 then
      continue;
    end if;

    -- Validate the submitted JSON shape against the canonical answer-key type.
    -- Malformed or incomplete payloads are excluded, not scored as incorrect.
    if jsonb_typeof(v_item.answer_key) = 'number' then
      if jsonb_typeof(v_answer_payload) <> 'number' then
        continue;
      end if;
      v_answer_number := (v_answer_payload #>> '{}')::numeric;
      if v_answer_number <> trunc(v_answer_number)
         or v_answer_number < 0
         or v_answer_number >= v_option_count then
        continue;
      end if;
    elsif jsonb_typeof(v_item.answer_key) = 'array'
       and jsonb_typeof(v_item.answer_key->0) = 'number' then
      if jsonb_typeof(v_answer_payload) <> 'array' then
        continue;
      end if;
      if jsonb_array_length(v_answer_payload) = 0 then
        continue;
      end if;
      if exists (
        select 1 from jsonb_array_elements(v_answer_payload) as x(value)
        where case
          when jsonb_typeof(x.value) = 'number' then
            (x.value #>> '{}')::numeric <> trunc((x.value #>> '{}')::numeric)
            or (x.value #>> '{}')::numeric < 0
            or (x.value #>> '{}')::numeric >= v_option_count
          else true
        end
      ) then
        continue;
      end if;
      if (
        select count(*) <> count(distinct (x.value #>> '{}')::integer)
        from jsonb_array_elements(v_answer_payload) as x(value)
      ) then
        continue;
      end if;
      select jsonb_agg(to_jsonb(option_index) order by option_index)
      into v_normalized_answer
      from (
        select distinct (x.value #>> '{}')::integer as option_index
        from jsonb_array_elements(v_answer_payload) as x(value)
      ) normalized;
      v_answer_payload := v_normalized_answer;
    elsif jsonb_typeof(v_item.answer_key) = 'array'
       and jsonb_typeof(v_item.answer_key->0) = 'boolean' then
      if jsonb_typeof(v_answer_payload) <> 'array' then
        continue;
      end if;
      if jsonb_array_length(v_answer_payload) <> v_option_count then
        continue;
      end if;
      if exists (
        select 1 from jsonb_array_elements(v_answer_payload) as x(value)
        where jsonb_typeof(x.value) <> 'boolean'
      ) then
        continue;
      end if;
    else
      continue;
    end if;

    v_correct := (v_answer_payload = v_item.answer_key);

    insert into public.tka_v1_1_student_responses
      (session_id, assessment_item_id, answer_payload, is_correct, answered_at)
    values (p_session_id, v_item_id, v_answer_payload, v_correct, v_now)
    on conflict (session_id, assessment_item_id) do update
      set answer_payload = excluded.answer_payload, is_correct = excluded.is_correct,
          answered_at = excluded.answered_at, updated_at = v_now;
  end loop;

  with evidence as (
    select i.question_id, i.competency_node_id, i.question_payload->>'competencyLabel' as competency_label,
           r.is_correct
    from public.tka_v1_1_student_assessment_items i
    join public.tka_v1_1_student_responses r
      on r.session_id = i.session_id and r.assessment_item_id = i.id
    join public.tka_question_competency_mappings m
      on m.id = i.mapping_id and m.question_id = i.question_id
     and m.competency_node_id = i.competency_node_id
     and m.mapping_role = 'primary' and m.mapping_status = 'approved'
    join public.tka_v1_1_question_release_gate g
      on g.question_id = i.question_id and g.review_status = 'content_pass'
     and g.jenjang = v_session.jenjang and g.mapel = v_session.mapel
    join public.question_bank q
      on q.id = i.question_id and q.is_active is true
     and q.is_official_exam is true and q.school_id is null
     and q.jenjang = v_session.jenjang and q.mapel = v_session.mapel
    join public.tka_competency_nodes n
      on n.id = i.competency_node_id and n.node_type in ('subkompetensi','subelemen')
    join public.tka_framework_versions f
      on f.id = n.framework_version_id and f.status = 'verified'
     and f.id = v_session.framework_version_id
    where i.session_id = p_session_id and r.is_correct is not null
    group by i.question_id, i.competency_node_id, i.question_payload, r.is_correct
  ),
  grouped as (
    select competency_node_id,
           max(nullif(competency_label, '')) as competency_label,
           count(*)::integer as total,
           count(*) filter (where is_correct)::integer as correct
    from evidence
    group by competency_node_id
  ),
  classified as (
    select *,
      round(correct::numeric * 100 / nullif(total, 0))::integer as accuracy_pct,
      case when correct::numeric / nullif(total,0) >= 0.8 then 'likely_strength'
           when correct::numeric / nullif(total,0) >= 0.6 then 'likely_developing'
           else 'likely_support' end as tendency_status,
      case when total >= 5 then 'stronger' when total >= 3 then 'moderate'
           else 'low' end as confidence,
      (total < 3) as is_preliminary
    from grouped
  )
  select
    coalesce(sum(total),0)::integer,
    coalesce(jsonb_agg(jsonb_build_object(
      'competencyNodeId', competency_node_id,
      'competencyLabel', coalesce(competency_label, 'Kompetensi resmi'),
      'total', total,
      'correct', correct,
      'accuracyPct', accuracy_pct,
      'evidenceStatus', case when total < 3 then 'insufficient_evidence'
                             when correct::numeric / nullif(total,0) >= 0.8 then 'strength'
                             when correct::numeric / nullif(total,0) < 0.6 then 'needs_support'
                             else 'developing' end,
      'tendencyStatus', tendency_status,
      'tendencyLabel', case tendency_status
        when 'likely_strength' then 'Indikasi penguasaan'
        when 'likely_developing' then 'Indikasi mulai berkembang'
        else 'Indikasi perlu penguatan' end,
      'confidence', confidence,
      'confidenceLabel', case confidence when 'stronger' then 'Relatif lebih kuat'
                             when 'moderate' then 'Sedang' else 'Rendah' end,
      'isPreliminary', is_preliminary,
      'recommendation', case
        when tendency_status = 'likely_support' then 'Berikan latihan terarah pada kompetensi ini, lalu amati apakah hasilnya semakin konsisten.'
        when tendency_status = 'likely_developing' then 'Lanjutkan latihan penguatan bertahap untuk membangun konsistensi.'
        else 'Pertahankan kemampuan melalui latihan dengan variasi konteks dan tingkat tantangan.' end,
      'interpretationNote', case when is_preliminary
        then 'Ini indikasi awal, bukan kesimpulan penguasaan. Perbarui setelah lebih banyak jawaban terkumpul.'
        else 'Indikasi didasarkan pada jawaban yang tersedia dan dapat berubah ketika bukti belajar bertambah.' end
    ) order by accuracy_pct asc, competency_label asc), '[]'::jsonb)
  into v_evidence, v_competencies
  from classified;

  v_result := jsonb_build_object(
    'minimumEvidence', 3,
    'eligibleEvidence', v_evidence,
    'hasSufficientEvidence', (
      jsonb_array_length(v_competencies) > 0
      and not exists (
        select 1 from jsonb_array_elements(v_competencies) as x(value)
        where (x.value->>'isPreliminary')::boolean
      )
    ),
    'competencies', v_competencies
  );

  update public.tka_v1_1_student_assessment_sessions
  set status = 'submitted', submitted_at = v_now, updated_at = v_now
  where id = p_session_id and student_id = p_student_id and status = 'in_progress';

  insert into public.tka_v1_1_diagnostic_results
    (session_id, student_id, school_id, jenjang, mapel, eligible_evidence, is_preliminary, result_payload)
  values (
    p_session_id, p_student_id, v_session.school_id, v_session.jenjang, v_session.mapel,
    v_evidence,
    (v_evidence = 0 or exists (
      select 1 from jsonb_array_elements(v_competencies) as x(value)
      where (x.value->>'isPreliminary')::boolean
    )),
    v_result
  );

  insert into public.tka_v1_1_diagnostic_events(session_id, student_id, event_type, event_payload)
  values
    (p_session_id, p_student_id, 'session_submitted',
     jsonb_build_object('answeredCount', (select count(*) from public.tka_v1_1_student_responses where session_id = p_session_id and answer_payload is not null))),
    (p_session_id, p_student_id, 'result_created',
     jsonb_build_object('eligibleEvidence', v_evidence, 'competencyCount', jsonb_array_length(v_competencies)));

  return jsonb_build_object('alreadySubmitted', false, 'result', v_result);
end;
$$;

revoke all on function public.tka_v1_1_submit_student_assessment(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.tka_v1_1_submit_student_assessment(uuid, uuid, jsonb) to service_role;

-- All V1.1 student records are server-only. No browser role gets table access.
do $$
declare
  t text;
begin
  foreach t in array array[
    'tka_v1_1_student_assessment_sessions',
    'tka_v1_1_student_assessment_items',
    'tka_v1_1_student_responses',
    'tka_v1_1_diagnostic_results',
    'tka_v1_1_diagnostic_events'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update on table public.%I to service_role', t);
    execute format(
      'create policy %I on public.%I for all to service_role using (true) with check (true)',
      t || '_service_role_only', t
    );
  end loop;
end $$;

-- Audit events are append-only even for the server API role.
revoke update, delete on table public.tka_v1_1_diagnostic_events from service_role;
grant select, insert on table public.tka_v1_1_diagnostic_events to service_role;

commit;

       or jsonb_typeof(x.value->'question_payload') is distinct from 'object'
       or not (x.value ? 'answer_key')
  ) then
    raise exception using errcode = '22023', message = 'malformed_assessment_item';
  end if;

  insert into public.tka_v1_1_student_assessment_sessions (
    id, student_id, school_id, jenjang, mapel, framework_version_id,
    status, expires_at, exam_token_id, schedule_id, cycle_id, session_token_hash
  ) values (
    coalesce(nullif(p_session->>'id', '')::uuid, gen_random_uuid()),
    (p_session->>'student_id')::uuid,
    (p_session->>'school_id')::uuid,
    p_session->>'jenjang',
    p_session->>'mapel',
    (p_session->>'framework_version_id')::uuid,
    'in_progress',
    (p_session->>'expires_at')::timestamptz,
    nullif(p_session->>'exam_token_id', '')::uuid,
    nullif(p_session->>'schedule_id', '')::uuid,
    nullif(p_session->>'cycle_id', '')::uuid,
    nullif(p_session->>'session_token_hash', '')
  )
  returning * into v_session;

  insert into public.tka_v1_1_student_assessment_items (
    session_id, question_id, mapping_id, competency_node_id,
    position, question_payload, answer_key
  )
  select
    v_session.id, x.question_id, x.mapping_id, x.competency_node_id,
    x.position, x.question_payload, x.answer_key
  from jsonb_to_recordset(p_items) as x(
    question_id uuid,
    mapping_id uuid,
    competency_node_id uuid,
    position integer,
    question_payload jsonb,
    answer_key jsonb
  );

  get diagnostics v_inserted_count = row_count;
  if v_inserted_count <> v_item_count then
    raise exception using errcode = '22023', message = 'assessment_item_count_mismatch';
  end if;

  insert into public.tka_v1_1_diagnostic_events(
    session_id, student_id, event_type, event_payload
  ) values (
    v_session.id, v_session.student_id, 'session_started',
    jsonb_build_object('mapel', v_session.mapel, 'jenjang', v_session.jenjang,
                       'itemCount', v_inserted_count)
  );

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id, 'position', position, 'question_payload', question_payload
  ) order by position), '[]'::jsonb)
  into v_items
  from public.tka_v1_1_student_assessment_items
  where session_id = v_session.id;

  return jsonb_build_object(
    'session', jsonb_build_object(
      'id', v_session.id, 'started_at', v_session.started_at,
      'expires_at', v_session.expires_at
    ),
    'items', v_items
  );
end;
$function$;

revoke all on function public.tka_v1_1_create_student_assessment(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.tka_v1_1_create_student_assessment(jsonb, jsonb) to service_role;

-- Persist draft answers without scoring. A submitted test is scored only by the
-- transactional submit function below; draft rows always keep is_correct = NULL.
create or replace function public.tka_v1_1_save_student_assessment_responses(
  p_session_id uuid,
  p_student_id uuid,
  p_answers jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog
as $function$
declare
  v_session public.tka_v1_1_student_assessment_sessions%rowtype;
  v_answer jsonb;
  v_item_id uuid;
  v_answer_payload jsonb;
  v_now timestamptz := clock_timestamp();
  v_saved integer := 0;
  v_input_count integer := 0;
  v_unique_count integer := 0;
begin
  if p_session_id is null or p_student_id is null
     or p_answers is null or jsonb_typeof(p_answers) is distinct from 'array'
     or jsonb_array_length(p_answers) > 60 then
    raise exception using errcode = '22023', message = 'invalid_draft_payload';
  end if;
  select * into v_session
  from public.tka_v1_1_student_assessment_sessions
  where id = p_session_id and student_id = p_student_id
  for update;
  if not found then raise exception using errcode = 'P0002', message = 'assessment_not_found'; end if;
  if v_session.status <> 'in_progress' then raise exception using errcode = '55000', message = 'assessment_not_in_progress'; end if;
  if v_session.expires_at <= v_now then
    update public.tka_v1_1_student_assessment_sessions set status = 'expired', updated_at = v_now
    where id = p_session_id and student_id = p_student_id;
    insert into public.tka_v1_1_diagnostic_events(session_id, student_id, event_type, event_payload)
    values (p_session_id, p_student_id, 'session_expired', '{}'::jsonb);
    return jsonb_build_object('expired', true, 'savedCount', 0);
  end if;
  select count(*), count(distinct lower(x.value->>'itemId'))
  into v_input_count, v_unique_count
  from jsonb_array_elements(p_answers) x(value);
  if v_input_count <> v_unique_count then raise exception using errcode = '22023', message = 'duplicate_draft_item'; end if;
  for v_answer in select x.value from jsonb_array_elements(p_answers) x(value)
  loop
    if jsonb_typeof(v_answer) <> 'object' then raise exception using errcode = '22023', message = 'malformed_draft_item'; end if;
    if coalesce(v_answer->>'itemId', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception using errcode = '22023', message = 'malformed_draft_item';
    end if;
    if not (v_answer ? 'answer') then raise exception using errcode = '22023', message = 'malformed_draft_item'; end if;
    v_item_id := (v_answer->>'itemId')::uuid;
    if not exists (select 1 from public.tka_v1_1_student_assessment_items where id = v_item_id and session_id = p_session_id) then
      raise exception using errcode = '22023', message = 'draft_item_not_in_assessment';
    end if;
    v_answer_payload := v_answer->'answer';
    if length(coalesce(v_answer_payload::text, 'null')) > 2000 then raise exception using errcode = '22023', message = 'draft_answer_too_large'; end if;
    insert into public.tka_v1_1_student_responses
      (session_id, assessment_item_id, answer_payload, is_correct, answered_at, updated_at)
    values (p_session_id, v_item_id, nullif(v_answer_payload, 'null'::jsonb), null, v_now, v_now)
    on conflict (session_id, assessment_item_id) do update
      set answer_payload = excluded.answer_payload, is_correct = null,
          answered_at = excluded.answered_at, updated_at = excluded.updated_at;
    v_saved := v_saved + 1;
  end loop;
  return jsonb_build_object('expired', false, 'savedCount', v_saved);
end;
$function$;

revoke all on function public.tka_v1_1_save_student_assessment_responses(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.tka_v1_1_save_student_assessment_responses(uuid, uuid, jsonb) to service_role;

-- Transactional submit and server-side scoring.
-- SECURITY INVOKER: called only by the Edge Function using service_role.
-- The browser never receives the answer key and never supplies correctness flags.
create or replace function public.tka_v1_1_submit_student_assessment(
  p_session_id uuid,
  p_student_id uuid,
  p_answers jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog
as $$
declare
  v_session public.tka_v1_1_student_assessment_sessions%rowtype;
  v_answer jsonb;
  v_item public.tka_v1_1_student_assessment_items%rowtype;
  v_item_id uuid;
  v_answer_payload jsonb;
  v_normalized_answer jsonb;
  v_option_count integer;
  v_answer_number numeric;
  v_correct boolean;
  v_now timestamptz := clock_timestamp();
  v_result jsonb;
  v_competencies jsonb;
  v_evidence integer := 0;
begin
  if p_session_id is null or p_student_id is null then
    raise exception using errcode = '22023', message = 'invalid_assessment_identity';
  end if;
  if p_answers is null then
    raise exception using errcode = '22023', message = 'invalid_answers_payload';
  end if;
  if jsonb_typeof(p_answers) is distinct from 'array' then
    raise exception using errcode = '22023', message = 'invalid_answers_payload';
  end if;
  if jsonb_array_length(p_answers) > 60 then
    raise exception using errcode = '22023', message = 'invalid_answers_payload';
  end if;

  select * into v_session
  from public.tka_v1_1_student_assessment_sessions
  where id = p_session_id and student_id = p_student_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'assessment_not_found';
  end if;

  if v_session.status = 'submitted' then
    select result_payload into v_result
    from public.tka_v1_1_diagnostic_results
    where session_id = p_session_id and student_id = p_student_id;
    if v_result is null then
      raise exception using errcode = '55000', message = 'submitted_result_missing';
    end if;
    return jsonb_build_object('alreadySubmitted', true, 'result', v_result);
  end if;

  if v_session.status <> 'in_progress' then
    raise exception using errcode = '55000', message = 'assessment_not_in_progress';
  end if;
  if v_session.expires_at <= v_now then
    update public.tka_v1_1_student_assessment_sessions
    set status = 'expired', updated_at = v_now
    where id = p_session_id;
    insert into public.tka_v1_1_diagnostic_events(session_id, student_id, event_type, event_payload)
    values (p_session_id, p_student_id, 'session_expired', '{}'::jsonb);
    return jsonb_build_object('alreadySubmitted', false, 'expired', true);
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_answers) as x(value)
    where jsonb_typeof(x.value) <> 'object'
       or coalesce(x.value->>'itemId', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or not (x.value ? 'answer')
  ) then
    raise exception using errcode = '22023', message = 'malformed_answer_item';
  end if;

  if (
    select count(*) <> count(distinct lower(x.value->>'itemId'))
    from jsonb_array_elements(p_answers) as x(value)
  ) then
    raise exception using errcode = '22023', message = 'duplicate_answer_item';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_answers) as x(value)
    left join public.tka_v1_1_student_assessment_items i
      on i.id = (x.value->>'itemId')::uuid and i.session_id = p_session_id
    where i.id is null
  ) then
    raise exception using errcode = '22023', message = 'answer_item_not_in_assessment';
  end if;

  for v_answer in select x.value from jsonb_array_elements(p_answers) as x(value)
  loop
    v_item_id := (v_answer->>'itemId')::uuid;
    v_answer_payload := v_answer->'answer';

    -- Clear any previous draft before validating the final answer.
    insert into public.tka_v1_1_student_responses
      (session_id, assessment_item_id, answer_payload, is_correct, answered_at, updated_at)
    values (p_session_id, v_item_id, null, null, v_now, v_now)
    on conflict (session_id, assessment_item_id) do update
      set answer_payload = null, is_correct = null, answered_at = excluded.answered_at, updated_at = excluded.updated_at;

    if v_answer_payload is null or v_answer_payload = 'null'::jsonb
       or (jsonb_typeof(v_answer_payload) = 'string' and btrim(v_answer_payload #>> '{}') = '') then
      continue;
    end if;

    if length(v_answer_payload::text) > 2000 then
      raise exception using errcode = '22023', message = 'answer_payload_too_large';
    end if;

    select * into v_item
    from public.tka_v1_1_student_assessment_items
    where id = v_item_id and session_id = p_session_id;

    if coalesce(jsonb_typeof(v_item.question_payload->'options'), '') <> 'array' then
      continue;
    end if;
    v_option_count := jsonb_array_length(v_item.question_payload->'options');
    if v_option_count < 2 or v_option_count > 12 then
      continue;
    end if;

    -- Validate the submitted JSON shape against the canonical answer-key type.
    -- Malformed or incomplete payloads are excluded, not scored as incorrect.
    if jsonb_typeof(v_item.answer_key) = 'number' then
      if jsonb_typeof(v_answer_payload) <> 'number' then
        continue;
      end if;
      v_answer_number := (v_answer_payload #>> '{}')::numeric;
      if v_answer_number <> trunc(v_answer_number)
         or v_answer_number < 0
         or v_answer_number >= v_option_count then
        continue;
      end if;
    elsif jsonb_typeof(v_item.answer_key) = 'array'
       and jsonb_typeof(v_item.answer_key->0) = 'number' then
      if jsonb_typeof(v_answer_payload) <> 'array' then
        continue;
      end if;
      if jsonb_array_length(v_answer_payload) = 0 then
        continue;
      end if;
      if exists (
        select 1 from jsonb_array_elements(v_answer_payload) as x(value)
        where case
          when jsonb_typeof(x.value) = 'number' then
            (x.value #>> '{}')::numeric <> trunc((x.value #>> '{}')::numeric)
            or (x.value #>> '{}')::numeric < 0
            or (x.value #>> '{}')::numeric >= v_option_count
          else true
        end
      ) then
        continue;
      end if;
      if (
        select count(*) <> count(distinct (x.value #>> '{}')::integer)
        from jsonb_array_elements(v_answer_payload) as x(value)
      ) then
        continue;
      end if;
      select jsonb_agg(to_jsonb(option_index) order by option_index)
      into v_normalized_answer
      from (
        select distinct (x.value #>> '{}')::integer as option_index
        from jsonb_array_elements(v_answer_payload) as x(value)
      ) normalized;
      v_answer_payload := v_normalized_answer;
    elsif jsonb_typeof(v_item.answer_key) = 'array'
       and jsonb_typeof(v_item.answer_key->0) = 'boolean' then
      if jsonb_typeof(v_answer_payload) <> 'array' then
        continue;
      end if;
      if jsonb_array_length(v_answer_payload) <> v_option_count then
        continue;
      end if;
      if exists (
        select 1 from jsonb_array_elements(v_answer_payload) as x(value)
        where jsonb_typeof(x.value) <> 'boolean'
      ) then
        continue;
      end if;
    else
      continue;
    end if;

    v_correct := (v_answer_payload = v_item.answer_key);

    insert into public.tka_v1_1_student_responses
      (session_id, assessment_item_id, answer_payload, is_correct, answered_at)
    values (p_session_id, v_item_id, v_answer_payload, v_correct, v_now)
    on conflict (session_id, assessment_item_id) do update
      set answer_payload = excluded.answer_payload, is_correct = excluded.is_correct,
          answered_at = excluded.answered_at, updated_at = v_now;
  end loop;

  with evidence as (
    select i.question_id, i.competency_node_id, i.question_payload->>'competencyLabel' as competency_label,
           r.is_correct
    from public.tka_v1_1_student_assessment_items i
    join public.tka_v1_1_student_responses r
      on r.session_id = i.session_id and r.assessment_item_id = i.id
    join public.tka_question_competency_mappings m
      on m.id = i.mapping_id and m.question_id = i.question_id
     and m.competency_node_id = i.competency_node_id
     and m.mapping_role = 'primary' and m.mapping_status = 'approved'
    join public.tka_v1_1_question_release_gate g
      on g.question_id = i.question_id and g.review_status = 'content_pass'
     and g.jenjang = v_session.jenjang and g.mapel = v_session.mapel
    join public.question_bank q
      on q.id = i.question_id and q.is_active is true
     and q.is_official_exam is true and q.school_id is null
     and q.jenjang = v_session.jenjang and q.mapel = v_session.mapel
    join public.tka_competency_nodes n
      on n.id = i.competency_node_id and n.node_type in ('subkompetensi','subelemen')
    join public.tka_framework_versions f
      on f.id = n.framework_version_id and f.status = 'verified'
     and f.id = v_session.framework_version_id
    where i.session_id = p_session_id and r.is_correct is not null
    group by i.question_id, i.competency_node_id, i.question_payload, r.is_correct
  ),
  grouped as (
    select competency_node_id,
           max(nullif(competency_label, '')) as competency_label,
           count(*)::integer as total,
           count(*) filter (where is_correct)::integer as correct
    from evidence
    group by competency_node_id
  ),
  classified as (
    select *,
      round(correct::numeric * 100 / nullif(total, 0))::integer as accuracy_pct,
      case when correct::numeric / nullif(total,0) >= 0.8 then 'likely_strength'
           when correct::numeric / nullif(total,0) >= 0.6 then 'likely_developing'
           else 'likely_support' end as tendency_status,
      case when total >= 5 then 'stronger' when total >= 3 then 'moderate'
           else 'low' end as confidence,
      (total < 3) as is_preliminary
    from grouped
  )
  select
    coalesce(sum(total),0)::integer,
    coalesce(jsonb_agg(jsonb_build_object(
      'competencyNodeId', competency_node_id,
      'competencyLabel', coalesce(competency_label, 'Kompetensi resmi'),
      'total', total,
      'correct', correct,
      'accuracyPct', accuracy_pct,
      'evidenceStatus', case when total < 3 then 'insufficient_evidence'
                             when correct::numeric / nullif(total,0) >= 0.8 then 'strength'
                             when correct::numeric / nullif(total,0) < 0.6 then 'needs_support'
                             else 'developing' end,
      'tendencyStatus', tendency_status,
      'tendencyLabel', case tendency_status
        when 'likely_strength' then 'Indikasi penguasaan'
        when 'likely_developing' then 'Indikasi mulai berkembang'
        else 'Indikasi perlu penguatan' end,
      'confidence', confidence,
      'confidenceLabel', case confidence when 'stronger' then 'Relatif lebih kuat'
                             when 'moderate' then 'Sedang' else 'Rendah' end,
      'isPreliminary', is_preliminary,
      'recommendation', case
        when tendency_status = 'likely_support' then 'Berikan latihan terarah pada kompetensi ini, lalu amati apakah hasilnya semakin konsisten.'
        when tendency_status = 'likely_developing' then 'Lanjutkan latihan penguatan bertahap untuk membangun konsistensi.'
        else 'Pertahankan kemampuan melalui latihan dengan variasi konteks dan tingkat tantangan.' end,
      'interpretationNote', case when is_preliminary
        then 'Ini indikasi awal, bukan kesimpulan penguasaan. Perbarui setelah lebih banyak jawaban terkumpul.'
        else 'Indikasi didasarkan pada jawaban yang tersedia dan dapat berubah ketika bukti belajar bertambah.' end
    ) order by accuracy_pct asc, competency_label asc), '[]'::jsonb)
  into v_evidence, v_competencies
  from classified;

  v_result := jsonb_build_object(
    'minimumEvidence', 3,
    'eligibleEvidence', v_evidence,
    'hasSufficientEvidence', (
      jsonb_array_length(v_competencies) > 0
      and not exists (
        select 1 from jsonb_array_elements(v_competencies) as x(value)
        where (x.value->>'isPreliminary')::boolean
      )
    ),
    'competencies', v_competencies
  );

  update public.tka_v1_1_student_assessment_sessions
  set status = 'submitted', submitted_at = v_now, updated_at = v_now
  where id = p_session_id and student_id = p_student_id and status = 'in_progress';

  insert into public.tka_v1_1_diagnostic_results
    (session_id, student_id, school_id, jenjang, mapel, eligible_evidence, is_preliminary, result_payload)
  values (
    p_session_id, p_student_id, v_session.school_id, v_session.jenjang, v_session.mapel,
    v_evidence,
    (v_evidence = 0 or exists (
      select 1 from jsonb_array_elements(v_competencies) as x(value)
      where (x.value->>'isPreliminary')::boolean
    )),
    v_result
  );

  insert into public.tka_v1_1_diagnostic_events(session_id, student_id, event_type, event_payload)
  values
    (p_session_id, p_student_id, 'session_submitted',
     jsonb_build_object('answeredCount', (select count(*) from public.tka_v1_1_student_responses where session_id = p_session_id and answer_payload is not null))),
    (p_session_id, p_student_id, 'result_created',
     jsonb_build_object('eligibleEvidence', v_evidence, 'competencyCount', jsonb_array_length(v_competencies)));

  return jsonb_build_object('alreadySubmitted', false, 'result', v_result);
end;
$$;

revoke all on function public.tka_v1_1_submit_student_assessment(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.tka_v1_1_submit_student_assessment(uuid, uuid, jsonb) to service_role;

-- All V1.1 student records are server-only. No browser role gets table access.
do $$
declare
  t text;
begin
  foreach t in array array[
    'tka_v1_1_student_assessment_sessions',
    'tka_v1_1_student_assessment_items',
    'tka_v1_1_student_responses',
    'tka_v1_1_diagnostic_results',
    'tka_v1_1_diagnostic_events'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update on table public.%I to service_role', t);
    execute format(
      'create policy %I on public.%I for all to service_role using (true) with check (true)',
      t || '_service_role_only', t
    );
  end loop;
end $$;

-- Audit events are append-only even for the server API role.
revoke update, delete on table public.tka_v1_1_diagnostic_events from service_role;
grant select, insert on table public.tka_v1_1_diagnostic_events to service_role;

commit;

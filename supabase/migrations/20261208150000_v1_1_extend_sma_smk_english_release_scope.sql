-- Extend the isolated V1.1 release/assessment schema to cover the legacy SMA/SMK English bank.
-- All imported English items start pending_review. This migration does not approve mappings,
-- certify the draft SMA/SMK frameworks, enable the diagnostic endpoint, or deploy anything.

alter table public.tka_v1_1_question_release_gate
  drop constraint if exists tka_v1_1_question_release_gate_jenjang_check,
  drop constraint if exists tka_v1_1_question_release_gate_mapel_check;

alter table public.tka_v1_1_question_release_gate
  add constraint tka_v1_1_question_release_gate_jenjang_check
    check (jenjang in ('SD', 'SMP', 'SMA/SMK')),
  add constraint tka_v1_1_question_release_gate_mapel_check
    check (mapel in ('Bahasa Indonesia', 'Matematika', 'Bahasa Inggris'));

alter table public.tka_v1_1_student_assessment_sessions
  drop constraint if exists tka_v1_1_student_assessment_sessions_jenjang_check,
  drop constraint if exists tka_v1_1_student_assessment_sessions_mapel_check;

alter table public.tka_v1_1_student_assessment_sessions
  add constraint tka_v1_1_student_assessment_sessions_jenjang_check
    check (jenjang in ('SD', 'SMP', 'SMA', 'SMK')),
  add constraint tka_v1_1_student_assessment_sessions_mapel_check
    check (mapel in ('Bahasa Indonesia', 'Matematika', 'Bahasa Inggris'));

alter table public.tka_v1_1_diagnostic_results
  drop constraint if exists tka_v1_1_diagnostic_results_jenjang_check,
  drop constraint if exists tka_v1_1_diagnostic_results_mapel_check;

alter table public.tka_v1_1_diagnostic_results
  add constraint tka_v1_1_diagnostic_results_jenjang_check
    check (jenjang in ('SD', 'SMP', 'SMA', 'SMK')),
  add constraint tka_v1_1_diagnostic_results_mapel_check
    check (mapel in ('Bahasa Indonesia', 'Matematika', 'Bahasa Inggris'));

insert into public.tka_v1_1_question_release_gate
  (question_id, jenjang, mapel, review_status, review_note)
select q.id, q.jenjang, q.mapel, 'pending_review',
       'SMA/SMK English scope extension; item-level content audit and source-level attribution are still required.'
from public.question_bank q
where q.is_active is true
  and q.jenjang = 'SMA/SMK'
  and q.mapel = 'Bahasa Inggris'
on conflict (question_id) do nothing;

create or replace function public.tka_v1_1_question_is_releasable(p_question_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = pg_catalog
as $$
  select exists (
    select 1
    from public.question_bank q
    join public.tka_v1_1_question_release_gate g
      on g.question_id = q.id
    join public.tka_question_competency_mappings m
      on m.question_id = q.id
     and m.mapping_role = 'primary'
     and m.mapping_status = 'approved'
    join public.tka_competency_nodes n
      on n.id = m.competency_node_id
    join public.tka_framework_versions f
      on f.id = n.framework_version_id
     and f.status = 'verified'
    where q.id = p_question_id
      and q.is_active is true
      and (
        (q.jenjang in ('SD', 'SMP') and q.jenjang = f.jenjang
          and q.mapel in ('Bahasa Indonesia', 'Matematika') and q.mapel = f.mapel)
        or
        (q.jenjang = 'SMA/SMK' and q.mapel = 'Bahasa Inggris'
          and f.jenjang in ('SMA', 'SMK') and f.mapel = 'Bahasa Inggris')
      )
      and g.jenjang = q.jenjang
      and g.mapel = q.mapel
      and g.review_status = 'content_pass'
  );
$$;

comment on function public.tka_v1_1_question_is_releasable(uuid) is
  'Fail-closed V1.1 release predicate: active in-scope question, content_pass, verified matching framework and approved primary mapping. SMA/SMK English questions may only match an SMA or SMK English framework.';

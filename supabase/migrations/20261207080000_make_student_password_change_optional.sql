-- Student password changes are optional; keep the existing password valid.
begin;

alter table public.students
  alter column must_change_password set default false;

update public.students
set must_change_password = false
where must_change_password is distinct from false;

comment on column public.students.must_change_password is
  'Legacy compatibility field. Student password changes are optional; this flag must remain false.';

commit;

\set ON_ERROR_STOP on

DO $roles$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN BYPASSRLS; END IF;
END
$roles$;

CREATE TABLE public.staff_accounts (
  id uuid PRIMARY KEY,
  role text NOT NULL,
  is_active boolean NOT NULL
);
INSERT INTO public.staff_accounts(id,role,is_active) VALUES
 ('00000000-0000-4000-8000-000000000099','super_admin',true),
 ('00000000-0000-4000-8000-000000000098','teacher',true);
CREATE TABLE public.tka_competency_nodes (
  id uuid PRIMARY KEY
);
CREATE TABLE public.tka_question_competency_mappings (
  id uuid PRIMARY KEY,
  question_id uuid NOT NULL,
  competency_node_id uuid NOT NULL REFERENCES public.tka_competency_nodes(id),
  mapping_role text NOT NULL,
  mapping_status text NOT NULL,
  rationale text,
  evidence_note text,
  reviewer_ref text,
  review_note text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tka_question_competency_mappings_mapping_status_check
    CHECK (mapping_status = ANY (ARRAY['proposed'::text, 'in_review'::text, 'approved'::text, 'rejected'::text]))
);
CREATE TABLE public.tka_mapping_review_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mapping_id uuid NOT NULL REFERENCES public.tka_question_competency_mappings(id),
  previous_status text,
  new_status text NOT NULL,
  reviewer_ref text,
  review_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tka_mapping_review_events_new_status_check
    CHECK (new_status = ANY (ARRAY['proposed'::text, 'in_review'::text, 'approved'::text, 'rejected'::text])),
  CONSTRAINT tka_mapping_review_events_previous_status_check
    CHECK (previous_status IS NULL OR previous_status = ANY (ARRAY['proposed'::text, 'in_review'::text, 'approved'::text, 'rejected'::text]))
);

CREATE FUNCTION public.tka_prevent_review_event_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Review events are immutable.';
END;
$$;

CREATE FUNCTION public.tka_log_mapping_review_event()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.mapping_status IS DISTINCT FROM NEW.mapping_status THEN
    IF NULLIF(trim(coalesce(NEW.reviewer_ref, '')), '') IS NULL
       OR NULLIF(trim(coalesce(NEW.review_note, '')), '') IS NULL THEN
      RAISE EXCEPTION 'A reviewer reference and review note are required.';
    END IF;
    INSERT INTO public.tka_mapping_review_events
      (mapping_id, previous_status, new_status, reviewer_ref, review_note)
    VALUES (NEW.id, OLD.mapping_status, NEW.mapping_status, NEW.reviewer_ref, NEW.review_note);
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_tka_log_mapping_review_event
AFTER UPDATE OF mapping_status ON public.tka_question_competency_mappings
FOR EACH ROW EXECUTE FUNCTION public.tka_log_mapping_review_event();

\ir ../../supabase/migrations/20261208090000_v1_1_mapping_edit_withdrawal_audit.sql
\ir ../../supabase/migrations/20261209130000_v1_1_optional_mapping_notes.sql
\ir ../../supabase/migrations/20261209170000_v1_1_reopen_mapping_after_revision.sql

INSERT INTO public.tka_competency_nodes(id) VALUES
 ('00000000-0000-4000-8000-000000000001'),
 ('00000000-0000-4000-8000-000000000002');
INSERT INTO public.tka_question_competency_mappings(
  id, question_id, competency_node_id, mapping_role, mapping_status, rationale, evidence_note
) VALUES
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000021',
  '00000000-0000-4000-8000-000000000001','primary','proposed','Alasan awal','Bukti awal'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000022',
  '00000000-0000-4000-8000-000000000001','primary','proposed','Alasan awal','Bukti awal');

-- Editing a proposed mapping keeps it proposed and writes an immutable before/after audit record.
UPDATE public.tka_question_competency_mappings
SET competency_node_id='00000000-0000-4000-8000-000000000002',
    rationale='Alasan hasil telaah Admin',
    evidence_note='Bukti spesifik dari isi butir',
    reviewer_ref='admin:00000000-0000-4000-8000-000000000099',
    review_note='Perbaikan pemetaan berdasarkan bukti soal'
WHERE id='00000000-0000-4000-8000-000000000011';

DO $assert_edit$
DECLARE v_event public.tka_mapping_content_edit_events%ROWTYPE;
BEGIN
  SELECT * INTO v_event FROM public.tka_mapping_content_edit_events
  WHERE mapping_id='00000000-0000-4000-8000-000000000011';
  IF NOT FOUND OR v_event.previous_competency_node_id <> '00000000-0000-4000-8000-000000000001'
     OR v_event.new_competency_node_id <> '00000000-0000-4000-8000-000000000002'
     OR v_event.previous_rationale <> 'Alasan awal'
     OR v_event.new_rationale <> 'Alasan hasil telaah Admin'
     OR v_event.reviewer_ref <> 'admin:00000000-0000-4000-8000-000000000099' THEN
    RAISE EXCEPTION 'Content edit audit did not capture the before/after values.';
  END IF;
  IF (SELECT mapping_status FROM public.tka_question_competency_mappings
      WHERE id='00000000-0000-4000-8000-000000000011') <> 'proposed' THEN
    RAISE EXCEPTION 'Editing must not approve or otherwise change the mapping status.';
  END IF;
END
$assert_edit$;

-- A syntactically valid but non-Admin actor must also be rejected by the database trigger.
DO $assert_actor$
BEGIN
  BEGIN
    UPDATE public.tka_question_competency_mappings
    SET evidence_note='Bukti diubah oleh guru',
        reviewer_ref='admin:00000000-0000-4000-8000-000000000098',
        review_note='Catatan perubahan oleh non Admin'
    WHERE id='00000000-0000-4000-8000-000000000011';
    RAISE EXCEPTION 'Expected non-admin mapping edit to be rejected.';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'Expected non-admin mapping edit to be rejected.' THEN RAISE; END IF;
  END;
END
$assert_actor$;

-- Optional edit notes are accepted, but the Admin identity remains mandatory.
UPDATE public.tka_question_competency_mappings
SET evidence_note='Bukti diperbarui tanpa catatan tambahan',
    reviewer_ref='admin:00000000-0000-4000-8000-000000000099',
    review_note=NULL
WHERE id='00000000-0000-4000-8000-000000000011';

DO $assert_note$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.tka_mapping_content_edit_events
    WHERE mapping_id='00000000-0000-4000-8000-000000000011'
      AND edit_note=''
  ) THEN
    RAISE EXCEPTION 'An optional edit note should be recorded as an empty audit note.';
  END IF;
END
$assert_note$;

-- A missing Admin identity must still be rejected even when the edit note is optional.
DO $assert_actor_ref$
BEGIN
  BEGIN
    UPDATE public.tka_question_competency_mappings
    SET evidence_note='Bukti tanpa identitas Admin',
        reviewer_ref=NULL,
        review_note=NULL
    WHERE id='00000000-0000-4000-8000-000000000011';
    RAISE EXCEPTION 'Expected missing Admin identity to be rejected.';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'Expected missing Admin identity to be rejected.' THEN RAISE; END IF;
  END;
END
$assert_actor_ref$;

-- Revising an approved mapping revokes the prior decision and returns it to proposed.
UPDATE public.tka_question_competency_mappings
SET mapping_status='approved', reviewer_ref='admin:00000000-0000-4000-8000-000000000099',
    review_note='Persetujuan uji'
WHERE id='00000000-0000-4000-8000-000000000012';

UPDATE public.tka_question_competency_mappings
SET competency_node_id='00000000-0000-4000-8000-000000000002',
    rationale='Alasan revisi setelah approval',
    mapping_status='proposed',
    reviewer_ref='admin:00000000-0000-4000-8000-000000000099',
    review_note='Revisi mapping setelah persetujuan'
WHERE id='00000000-0000-4000-8000-000000000012';

DO $assert_reopened$
BEGIN
  IF (SELECT mapping_status FROM public.tka_question_competency_mappings
      WHERE id='00000000-0000-4000-8000-000000000012') <> 'proposed' THEN
    RAISE EXCEPTION 'Editing an approved mapping must revoke approval and return it to proposed.';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.tka_mapping_review_events
    WHERE mapping_id='00000000-0000-4000-8000-000000000012'
      AND previous_status='approved' AND new_status='proposed'
  ) THEN
    RAISE EXCEPTION 'The revoked approval must remain in the immutable status history.';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.tka_mapping_content_edit_events
    WHERE mapping_id='00000000-0000-4000-8000-000000000012'
      AND previous_competency_node_id='00000000-0000-4000-8000-000000000001'
      AND new_competency_node_id='00000000-0000-4000-8000-000000000002'
  ) THEN
    RAISE EXCEPTION 'The revised mapping must have an immutable before/after edit record.';
  END IF;
END
$assert_reopened$;

-- Withdrawal is a status decision, not a physical delete, and remains in the status audit log.
UPDATE public.tka_question_competency_mappings
SET mapping_status='withdrawn', reviewer_ref='admin:00000000-0000-4000-8000-000000000099',
    review_note='Usulan dibatalkan setelah pemeriksaan ulang'
WHERE id='00000000-0000-4000-8000-000000000011';

DO $assert_withdrawn$
BEGIN
  IF (SELECT mapping_status FROM public.tka_question_competency_mappings
      WHERE id='00000000-0000-4000-8000-000000000011') <> 'withdrawn' THEN
    RAISE EXCEPTION 'Withdrawal status did not persist.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.tka_mapping_review_events
      WHERE mapping_id='00000000-0000-4000-8000-000000000011'
        AND previous_status='proposed' AND new_status='withdrawn') THEN
    RAISE EXCEPTION 'Withdrawal was not appended to the status audit history.';
  END IF;
END
$assert_withdrawn$;

-- Audit history is append-only and not directly readable by browser roles.
DO $assert_security$
BEGIN
  IF has_table_privilege('anon','public.tka_mapping_content_edit_events','select')
     OR has_table_privilege('authenticated','public.tka_mapping_content_edit_events','select') THEN
    RAISE EXCEPTION 'Browser roles must not read mapping edit audit events.';
  END IF;
  IF has_table_privilege('anon','public.tka_mapping_content_edit_events','insert')
     OR has_table_privilege('authenticated','public.tka_mapping_content_edit_events','insert') THEN
    RAISE EXCEPTION 'Browser roles must not write mapping edit audit events.';
  END IF;
END
$assert_security$;

DO $assert_immutable$
BEGIN
  BEGIN
    UPDATE public.tka_mapping_content_edit_events
    SET edit_note='Riwayat diubah'
    WHERE mapping_id='00000000-0000-4000-8000-000000000011';
    RAISE EXCEPTION 'Expected audit event update to be rejected.';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'Expected audit event update to be rejected.' THEN RAISE; END IF;
  END;
END
$assert_immutable$;

SELECT 'v1_1_mapping_edit_withdrawal_test: PASS' AS result;

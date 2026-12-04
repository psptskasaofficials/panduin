-- Catch remaining inline source URLs and neutralize SMP Mathematics context package titles.

UPDATE public.question_bank
SET
  stimulus_content = CASE
    WHEN stimulus_content IS NULL OR jsonb_typeof(stimulus_content) <> 'object' THEN stimulus_content
    ELSE jsonb_set(
      stimulus_content,
      '{title}',
      to_jsonb(CASE
        WHEN stimulus_content->>'title' ~* '^Konteks Matematika SMP Paket [0-9]+$' THEN 'Konteks'
        ELSE regexp_replace(coalesce(stimulus_content->>'title',''), '[[:space:]]*\((Sumber|Source)[[:space:]]*:[^)]*\)[[:space:]]*:?[[:space:]]*$','','i')
      END),
      true
    )
  END,
  stimulus_data = CASE
    WHEN stimulus_data IS NULL OR jsonb_typeof(stimulus_data) <> 'object' THEN stimulus_data
    ELSE jsonb_set(
      stimulus_data,
      '{title}',
      to_jsonb(CASE
        WHEN stimulus_data->>'title' ~* '^Konteks Matematika SMP Paket [0-9]+$' THEN 'Konteks'
        ELSE regexp_replace(coalesce(stimulus_data->>'title',''), '[[:space:]]*\((Sumber|Source)[[:space:]]*:[^)]*\)[[:space:]]*:?[[:space:]]*$','','i')
      END),
      true
    )
  END,
  stimulus_payload = CASE
    WHEN stimulus_payload IS NULL OR jsonb_typeof(stimulus_payload) <> 'object' THEN stimulus_payload
    ELSE jsonb_set(
      stimulus_payload,
      '{title}',
      to_jsonb(CASE
        WHEN stimulus_payload->>'title' ~* '^Konteks Matematika SMP Paket [0-9]+$' THEN 'Konteks'
        ELSE regexp_replace(coalesce(stimulus_payload->>'title',''), '[[:space:]]*\((Sumber|Source)[[:space:]]*:[^)]*\)[[:space:]]*:?[[:space:]]*$','','i')
      END),
      true
    )
  END
WHERE jenjang IN ('SD','SMP')
  AND mapel IN ('Matematika','Bahasa Indonesia')
  AND (
    coalesce(stimulus_content->>'title','') ~* '^Konteks Matematika SMP Paket [0-9]+$'
    OR coalesce(stimulus_data->>'title','') ~* '^Konteks Matematika SMP Paket [0-9]+$'
    OR coalesce(stimulus_payload->>'title','') ~* '^Konteks Matematika SMP Paket [0-9]+$'
  );

-- Remove inline URLs from source/citation lines (for example, "Situs ... https://...").
UPDATE public.question_bank
SET
  stimulus_content = CASE
    WHEN jsonb_typeof(stimulus_content) = 'object' AND jsonb_typeof(stimulus_content->'body') = 'string'
      THEN jsonb_set(stimulus_content, '{body}', to_jsonb(btrim(regexp_replace(
        regexp_replace(stimulus_content->>'body', E'(?im)^.*(?:https?://|www\\.).*$', '', 'g'),
        E'\\n[[:space:]]*\\n[[:space:]]*\\n+', E'\n\n', 'g'
      ))), true)
    ELSE stimulus_content
  END,
  stimulus_data = CASE
    WHEN jsonb_typeof(stimulus_data) = 'object' AND jsonb_typeof(stimulus_data->'body') = 'string'
      THEN jsonb_set(stimulus_data, '{body}', to_jsonb(btrim(regexp_replace(
        regexp_replace(stimulus_data->>'body', E'(?im)^.*(?:https?://|www\\.).*$', '', 'g'),
        E'\\n[[:space:]]*\\n[[:space:]]*\\n+', E'\n\n', 'g'
      ))), true)
    ELSE stimulus_data
  END,
  stimulus_payload = CASE
    WHEN jsonb_typeof(stimulus_payload) = 'object' AND jsonb_typeof(stimulus_payload->'body') = 'string'
      THEN jsonb_set(stimulus_payload, '{body}', to_jsonb(btrim(regexp_replace(
        regexp_replace(stimulus_payload->>'body', E'(?im)^.*(?:https?://|www\\.).*$', '', 'g'),
        E'\\n[[:space:]]*\\n[[:space:]]*\\n+', E'\n\n', 'g'
      ))), true)
    ELSE stimulus_payload
  END
WHERE jenjang IN ('SD','SMP')
  AND mapel IN ('Matematika','Bahasa Indonesia')
  AND (
    coalesce(stimulus_content->>'body','') ~* '(https?://|www\\.)'
    OR coalesce(stimulus_data->>'body','') ~* '(https?://|www\\.)'
    OR coalesce(stimulus_payload->>'body','') ~* '(https?://|www\\.)'
  );

-- Apply the same source preamble cleanup to SMP Mathematics explanations.
UPDATE public.question_bank
SET explanation_text = regexp_replace(
  explanation_text,
  '^Kunci jawaban resmi simulasi TKA Pusmendik SMP Paket[[:space:]]+[0-9]+[[:space:]]+No\.?[[:space:]]*[0-9]+[[:space:]]*:[[:space:]]*',
  '',
  'i'
)
WHERE jenjang = 'SMP'
  AND mapel IN ('Matematika','Bahasa Indonesia')
  AND explanation_text ~* '^Kunci jawaban resmi simulasi TKA Pusmendik SMP Paket';

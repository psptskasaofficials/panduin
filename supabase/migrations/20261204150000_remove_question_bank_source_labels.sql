-- Remove imported source/provider/package identifiers from student-facing question-bank metadata.
-- Preserve the actual stimulus text, questions, answer keys, images, charts, and tables.

CREATE OR REPLACE FUNCTION public.qb_strip_source_metadata(p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v jsonb;
  s text;
BEGIN
  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN
    RETURN p_payload;
  END IF;

  v := p_payload;

  IF jsonb_typeof(p_payload->'title') = 'string' THEN
    s := p_payload->>'title';

    IF s ~* '^(Bacaan|Stimulus|Data|Ilustrasi)[[:space:]]+(Defantri|Bahasa Indonesia SMP|Matematika SMP)' THEN
      s := regexp_replace(s, '^(Bacaan|Stimulus|Data|Ilustrasi).*$','\1','i');
    ELSE
      s := regexp_replace(s, '[[:space:]]*\((Sumber|Source)[[:space:]]*:[^)]*\)[[:space:]]*:?[[:space:]]*$','','i');
      s := regexp_replace(s, '[[:space:]]*[•—–-][[:space:]]*No\.?[[:space:]]*[0-9]+[[:space:]]*$','','i');
    END IF;

    v := jsonb_set(v, '{title}', to_jsonb(btrim(s)), true);
  END IF;

  IF jsonb_typeof(p_payload->'body') = 'string' THEN
    s := p_payload->>'body';

    -- Remove source headings, raw citation URLs, and bibliography-only lines.
    -- Other stimulus paragraphs (including a question prompt following a citation) remain intact.
    s := regexp_replace(
      s,
      E'(?im)^\\s*(?:sumber(?:\\s+(?:bacaan|informasi))?|source(?:\\s+information)?)\\s*[:：].*$',
      '',
      'g'
    );
    s := regexp_replace(s, E'(?im)^\\s*(?:https?://|www\\.)\\S+.*$', '', 'g');
    s := regexp_replace(
      s,
      E'(?im)^\\s*(?:Rahmawati,\\s*L\\..*|Tim Abdi Guru\\..*|Diterjemahkan dengan perubahan, dari.*)$',
      '',
      'g'
    );
    s := regexp_replace(s, E'\\n[[:space:]]*\\n[[:space:]]*\\n+', E'\n\n', 'g');
    s := btrim(s);

    v := jsonb_set(v, '{body}', to_jsonb(s), true);
  END IF;

  RETURN v;
END;
$$;

UPDATE public.question_bank
SET
  stimulus_content = public.qb_strip_source_metadata(stimulus_content),
  stimulus_data = public.qb_strip_source_metadata(stimulus_data),
  stimulus_payload = public.qb_strip_source_metadata(stimulus_payload)
WHERE jenjang IN ('SD','SMP')
  AND mapel IN ('Matematika','Bahasa Indonesia');

-- Replace source/package names in the sub-element field with the actual educational category.
-- SD uses its already-classified element; SMP uses the skill family from the cleaned indicator.
UPDATE public.question_bank
SET
  competency_indicator = regexp_replace(
    competency_indicator,
    '[[:space:]]*\(Pusmendik[^)]*\)[[:space:]]*$',
    '',
    'i'
  ),
  sub_elemen = CASE
    WHEN jenjang = 'SD' THEN coalesce(nullif(btrim(elemen), ''), 'Kompetensi')
    WHEN jenjang = 'SMP' THEN coalesce(
      nullif(btrim(regexp_replace(
        regexp_replace(competency_indicator, '[[:space:]]*\(Pusmendik[^)]*\)[[:space:]]*$', '', 'i'),
        '[[:space:]]+TKA SMP.*$', '', 'i'
      )), ''),
      'Kompetensi'
    )
    ELSE sub_elemen
  END
WHERE jenjang IN ('SD','SMP')
  AND mapel IN ('Matematika','Bahasa Indonesia')
  AND (
    sub_elemen ~* '(Defantri|Pusmendik|Paket[[:space:]]+[0-9]+|Model[[:space:]]+[A-Z0-9]+)'
    OR competency_indicator ~* '\(Pusmendik'
  );

-- Keep the answer explanation, but remove the imported source/package/sequence preamble.
UPDATE public.question_bank
SET explanation_text = regexp_replace(
  explanation_text,
  '^Kunci jawaban resmi simulasi TKA Pusmendik SMP Paket[[:space:]]+[0-9]+[[:space:]]+No\.?[[:space:]]*[0-9]+[[:space:]]*:[[:space:]]*',
  '',
  'i'
)
WHERE jenjang = 'SMP'
  AND mapel = 'Bahasa Indonesia'
  AND explanation_text ~* '^Kunci jawaban resmi simulasi TKA Pusmendik SMP Paket';

DROP FUNCTION public.qb_strip_source_metadata(jsonb);

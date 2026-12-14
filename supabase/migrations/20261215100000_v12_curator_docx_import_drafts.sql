-- V1.2 Preview: secure DOCX import draft insertion for Studio Kurator.
-- Imported items are always pending curation and never enter the practice pool.
create or replace function public.curator_import_question_draft(
  p_session_token text,
  p_question jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_school public.schools%rowtype;
  v_question jsonb := coalesce(p_question, '{}'::jsonb);
  v_mapel text;
  v_question_text text;
  v_options jsonb;
  v_correct jsonb;
  v_type text;
  v_stimulus_type text;
  v_saved_id uuid;
begin
  select s.* into v_school
  from public.curator_auth_sessions cs
  join public.schools s on s.id = cs.school_id
  where cs.token_hash = encode(extensions.digest(convert_to(coalesce(p_session_token, ''), 'UTF8'), 'sha256'), 'hex')
    and cs.revoked_at is null
    and cs.expires_at > now()
    and s.is_active = true
    and s.curator_access_active = true
    and s.curator_password_changed_at is not null
    and public.school_has_active_premium(s.id)
  limit 1;

  if not found then
    return jsonb_build_object('success', false, 'message', 'Sesi kurator tidak valid atau akses Premium sekolah tidak aktif.');
  end if;

  v_mapel := nullif(trim(coalesce(v_question->>'mapel', '')), '');
  v_question_text := nullif(trim(coalesce(v_question->>'questionText', '')), '');
  v_options := case when jsonb_typeof(v_question->'options') = 'array' then v_question->'options' else '[]'::jsonb end;
  v_correct := coalesce(v_question->'correctAnswer', '0'::jsonb);
  v_type := coalesce(nullif(v_question->>'questionType', ''), 'pg_tunggal');
  v_stimulus_type := coalesce(nullif(v_question->>'stimulusType', ''), 'none');

  if v_mapel not in ('Bahasa Indonesia', 'Matematika', 'Bahasa Inggris') or v_question_text is null then
    return jsonb_build_object('success', false, 'message', 'Mata pelajaran atau teks pertanyaan belum valid.');
  end if;
  if v_type not in ('pg_tunggal', 'pgk_mcma', 'pgk_kategori') then
    return jsonb_build_object('success', false, 'message', 'Bentuk soal tidak didukung.');
  end if;
  if v_stimulus_type not in ('none', 'text', 'table', 'chart', 'gambar_url') then
    return jsonb_build_object('success', false, 'message', 'Jenis stimulus tidak didukung.');
  end if;
  if jsonb_array_length(v_options) < case when v_type = 'pgk_kategori' then 2 else 3 end then
    return jsonb_build_object('success', false, 'message', 'Opsi jawaban belum lengkap.');
  end if;
  if length(v_question_text) > 12000 or octet_length(v_options::text) > 20000
     or octet_length(coalesce(v_question->'stimulusData', '{}'::jsonb)::text) > 100000 then
    return jsonb_build_object('success', false, 'message', 'Konten soal melebihi batas ukuran.');
  end if;

  if v_type = 'pg_tunggal' then
    if jsonb_typeof(v_correct) <> 'number'
       or (v_correct #>> '{}') !~ '^[0-9]+$'
       or (v_correct #>> '{}')::int >= jsonb_array_length(v_options) then
      return jsonb_build_object('success', false, 'message', 'Kunci pilihan ganda tidak valid.');
    end if;
  elsif v_type = 'pgk_mcma' then
    if jsonb_typeof(v_correct) <> 'array' or jsonb_array_length(v_correct) < 1 then
      return jsonb_build_object('success', false, 'message', 'Kunci PG kompleks tidak valid.');
    end if;
  elsif v_type = 'pgk_kategori' then
    if jsonb_typeof(v_correct) <> 'array' or jsonb_array_length(v_correct) <> jsonb_array_length(v_options) then
      return jsonb_build_object('success', false, 'message', 'Kunci kategori tidak sesuai jumlah opsi.');
    end if;
  end if;

  insert into public.curator_question_drafts (
    school_id, npsn, author_name, author_role, mapel, jenjang,
    elemen, sub_elemen, target_level, suggested_level, question_type,
    competency_indicator, stimulus_type, stimulus_data, question_text,
    options_json, correct_answer, hint_text, explanation_text,
    rubric_scores_json, rubric_total_score, curation_status,
    ai_feedback_json, is_in_practice_bank, is_active, ks_review_status
  ) values (
    v_school.id, v_school.npsn, 'Impor DOCX', 'import',
    v_mapel, upper(coalesce(v_school.jenjang, 'SD')),
    nullif(trim(coalesce(v_question->>'elemen', '')), ''),
    nullif(trim(coalesce(v_question->>'subElemen', '')), ''),
    'level_0', 'level_0', v_type,
    left(coalesce(v_question->>'competencyIndicator', ''), 1000),
    v_stimulus_type, coalesce(v_question->'stimulusData', '{}'::jsonb),
    v_question_text, v_options, v_correct,
    nullif(trim(coalesce(v_question->>'hintText', '')), ''),
    nullif(trim(coalesce(v_question->>'explanationText', '')), ''),
    '{}'::jsonb, 0, 'PERLU REVISI',
    jsonb_build_object('source', 'docx_import', 'review_required', true),
    false, true, 'pending'
  ) returning id into v_saved_id;

  return jsonb_build_object(
    'success', true,
    'draft_id', v_saved_id,
    'curation_status', 'PERLU REVISI',
    'is_in_practice_bank', false,
    'message', 'Soal tersimpan sebagai draf impor dan menunggu pemeriksaan kurator.'
  );
end;
$function$;

revoke all on function public.curator_import_question_draft(text, jsonb) from public;
grant execute on function public.curator_import_question_draft(text, jsonb) to anon, authenticated;

       or (v_correct #>> '{}')::int >= jsonb_array_length(v_options) then
      return jsonb_build_object('success', false, 'message', 'Kunci pilihan ganda tidak valid.');
    end if;
  elsif v_type = 'pgk_mcma' then
    if jsonb_typeof(v_correct) <> 'array' or jsonb_array_length(v_correct) < 1 then
      return jsonb_build_object('success', false, 'message', 'Kunci PG kompleks tidak valid.');
    end if;
  elsif v_type = 'pgk_kategori' then
    if jsonb_typeof(v_correct) <> 'array' or jsonb_array_length(v_correct) <> jsonb_array_length(v_options) then
      return jsonb_build_object('success', false, 'message', 'Kunci kategori tidak sesuai jumlah opsi.');
    end if;
  end if;

  insert into public.curator_question_drafts (
    school_id, npsn, author_name, author_role, mapel, jenjang,
    elemen, sub_elemen, target_level, suggested_level, question_type,
    competency_indicator, stimulus_type, stimulus_data, question_text,
    options_json, correct_answer, hint_text, explanation_text,
    rubric_scores_json, rubric_total_score, curation_status,
    ai_feedback_json, is_in_practice_bank, is_active, ks_review_status
  ) values (
    v_school.id, v_school.npsn, 'Impor DOCX', 'import',
    v_mapel, upper(coalesce(v_school.jenjang, 'SD')),
    nullif(trim(coalesce(v_question->>'elemen', '')), ''),
    nullif(trim(coalesce(v_question->>'subElemen', '')), ''),
    'level_0', 'level_0', v_type,
    left(coalesce(v_question->>'competencyIndicator', ''), 1000),
    v_stimulus_type, coalesce(v_question->'stimulusData', '{}'::jsonb),
    v_question_text, v_options, v_correct,
    nullif(trim(coalesce(v_question->>'hintText', '')), ''),
    nullif(trim(coalesce(v_question->>'explanationText', '')), ''),
    '{}'::jsonb, 0, 'PERLU REVISI',
    jsonb_build_object('source', 'docx_import', 'review_required', true),
    false, true, 'pending'
  ) returning id into v_saved_id;

  return jsonb_build_object(
    'success', true,
    'draft_id', v_saved_id,
    'curation_status', 'PERLU REVISI',
    'is_in_practice_bank', false,
    'message', 'Soal tersimpan sebagai draf impor dan menunggu pemeriksaan kurator.'
  );
end;
$function$;

revoke all on function public.curator_import_question_draft(text, jsonb) from public;
grant execute on function public.curator_import_question_draft(text, jsonb) to anon, authenticated;

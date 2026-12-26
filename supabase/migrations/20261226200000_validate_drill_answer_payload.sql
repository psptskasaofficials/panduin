-- Validate empty/malformed drill answers before scoring or inserting logs.
-- This keeps SQL constraint/type errors out of the student-facing response.
CREATE OR REPLACE FUNCTION public.student_submit_drill_attempt_secure(p_student_session_token text, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_user_answer jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_student_id uuid;
  v_school_jenjang varchar;
  v_question record;
  v_correct boolean := false;
  v_stars integer := 0;
  v_expected jsonb;
  v_actual jsonb;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi murid tidak valid atau telah berakhir.');
  end if;

  select coalesce(sc.jenjang,'SD') into v_school_jenjang
  from public.students st
  left join public.schools sc on sc.id=st.school_id
  where st.id=v_student_id;

  select
    q.id,
    q.mapel,
    q.jenjang,
    q.level_code,
    q.question_type,
    q.correct_answer,
    q.is_active,
    q.is_drill_available
  into v_question
  from public.question_bank q
  where q.id=p_question_id
    and lower(trim(q.mapel))=lower(trim(p_mapel))
    and q.is_active=true
    and coalesce(q.is_drill_available,true)=true
    and upper(trim(coalesce(q.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(v_school_jenjang)))
  limit 1;

  if not found then
    return jsonb_build_object('success',false,'message','Soal tidak valid untuk sesi latihan ini.');
  end if;

  if p_user_answer is null or jsonb_typeof(p_user_answer)='null' then
    return jsonb_build_object('success',false,'code','ANSWER_REQUIRED','message','Pilih jawaban terlebih dahulu sebelum mengirim.');
  end if;

  if v_question.question_type::text='pg_tunggal' then
    if jsonb_typeof(p_user_answer) is distinct from 'number' then
      return jsonb_build_object('success',false,'code','ANSWER_INVALID','message','Format jawaban pilihan ganda tidak valid.');
    end if;
  elsif v_question.question_type::text='pgk_mcma' then
    if jsonb_typeof(p_user_answer) is distinct from 'array' then
      return jsonb_build_object('success',false,'code','ANSWER_INVALID','message','Format jawaban pilihan ganda kompleks tidak valid.');
    end if;
    if jsonb_array_length(p_user_answer)=0
       or exists(select 1 from jsonb_array_elements(p_user_answer) e where jsonb_typeof(e.value)<>'number') then
      return jsonb_build_object('success',false,'code','ANSWER_INCOMPLETE','message','Pilih minimal satu opsi jawaban yang sesuai.');
    end if;
  elsif v_question.question_type::text='pgk_kategori' then
    if jsonb_typeof(v_question.correct_answer) is distinct from 'array' then
      return jsonb_build_object('success',false,'code','QUESTION_INVALID','message','Konfigurasi kunci jawaban soal tidak valid.');
    end if;
    if jsonb_array_length(v_question.correct_answer)=0 then
      return jsonb_build_object('success',false,'code','QUESTION_INVALID','message','Konfigurasi kunci jawaban soal tidak valid.');
    end if;
    if jsonb_typeof(p_user_answer) not in ('array','object') then
      return jsonb_build_object('success',false,'code','ANSWER_INVALID','message','Format jawaban pernyataan tidak valid.');
    end if;
    if jsonb_typeof(p_user_answer)='array' then
      if jsonb_array_length(p_user_answer)<>jsonb_array_length(v_question.correct_answer)
         or exists(select 1 from jsonb_array_elements(p_user_answer) e where jsonb_typeof(e.value)<>'boolean') then
        return jsonb_build_object('success',false,'code','ANSWER_INCOMPLETE','message','Tentukan jawaban untuk setiap pernyataan terlebih dahulu.');
      end if;
    else
      if (select count(*) from jsonb_object_keys(p_user_answer))<>jsonb_array_length(v_question.correct_answer)
         or exists(
           select 1 from generate_series(0,jsonb_array_length(v_question.correct_answer)-1) k
           where not (p_user_answer ? k::text)
              or jsonb_typeof(p_user_answer->k::text)<>'boolean'
         ) then
        return jsonb_build_object('success',false,'code','ANSWER_INCOMPLETE','message','Tentukan jawaban untuk setiap pernyataan terlebih dahulu.');
      end if;
    end if;
  end if;

  if v_question.question_type::text='pg_tunggal' then
    v_correct := jsonb_typeof(p_user_answer)='number' and p_user_answer=v_question.correct_answer;
  elsif v_question.question_type::text='pgk_mcma' then
    if jsonb_typeof(p_user_answer)='array' and jsonb_typeof(v_question.correct_answer)='array' then
      select coalesce(jsonb_agg(to_jsonb(x::integer) order by x::integer),'[]'::jsonb)
      into v_expected from jsonb_array_elements_text(v_question.correct_answer) e(x);
      select coalesce(jsonb_agg(to_jsonb(x::integer) order by x::integer),'[]'::jsonb)
      into v_actual from jsonb_array_elements_text(p_user_answer) e(x);
      v_correct := v_expected=v_actual and jsonb_array_length(v_expected)>0;
    end if;
  elsif v_question.question_type::text='pgk_kategori' then
    if jsonb_typeof(v_question.correct_answer)='array'
       and jsonb_typeof(p_user_answer) in ('array','object') then
      select coalesce(bool_and(
        case
          when jsonb_typeof(p_user_answer)='array'
            then coalesce((p_user_answer -> ((e.ordinality-1)::integer)) = e.value,false)
          else coalesce((p_user_answer ->> (e.ordinality-1)::text)::boolean = (e.value #>> '{}')::boolean,false)
        end
      ),false)
      into v_correct
      from jsonb_array_elements(v_question.correct_answer) with ordinality e(value,ordinality);
      if jsonb_typeof(p_user_answer)='array' then
        v_correct := v_correct and jsonb_array_length(p_user_answer)=jsonb_array_length(v_question.correct_answer);
      else
        v_correct := v_correct and (select count(*) from jsonb_object_keys(p_user_answer))=jsonb_array_length(v_question.correct_answer);
      end if;
    end if;
  end if;

  v_correct := coalesce(v_correct,false);
  v_stars := case when v_correct then 2 else 0 end;

  insert into public.student_drill_logs(
    student_id,question_id,mapel,level_code,is_correct,stars_earned
  )
  values(
    v_student_id,p_question_id,v_question.mapel,v_question.level_code,v_correct,v_stars
  );

  return jsonb_build_object(
    'success',true,
    'is_correct',v_correct,
    'stars_earned',v_stars,
    'level_code',v_question.level_code
  );
end;
$function$
;

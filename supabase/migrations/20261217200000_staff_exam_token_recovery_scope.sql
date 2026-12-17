-- Role-scoped cross-school recovery for Admin and Korwil.
CREATE OR REPLACE FUNCTION public.staff_search_exam_recovery_secure(
 p_session_token text,p_query text,p_supervisor_id uuid DEFAULT NULL,p_school_id uuid DEFAULT NULL,p_limit integer DEFAULT 30
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_id uuid; v_staff public.staff_accounts%rowtype; v_rows jsonb;
BEGIN
 v_id:=public.staff_require_any_role_session(p_session_token,ARRAY['super_admin','supervisor']::text[]);
 SELECT * INTO v_staff FROM public.staff_accounts WHERE id=v_id AND is_active=true;
 IF NOT FOUND THEN RETURN jsonb_build_object('success',false,'message','Sesi tidak valid.'); END IF;
 IF length(trim(coalesce(p_query,'')))<3 THEN RETURN jsonb_build_object('success',false,'code','QUERY_TOO_SHORT','message','Masukkan minimal 3 karakter.'); END IF;
 IF v_staff.role='supervisor' AND p_supervisor_id IS NOT NULL AND p_supervisor_id<>v_staff.id THEN
  RETURN jsonb_build_object('success',false,'code','SCOPE_DENIED','message','Di luar wilayah binaan Anda.');
 END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(q) ORDER BY q.nama_sekolah,q.nama_siswa,q.exam_date DESC),'[]'::jsonb) INTO v_rows
 FROM (
  SELECT st.id student_id,st.nama_siswa,st.nisn,st.kelas,sc.id school_id,sc.nama_sekolah,sc.npsn,sc.supervisor_id,
   t.id token_id,t.token_code,t.token_label,t.mapel_scope mapel,t.schedule_id,sch.session_label,sch.exam_date,
   sess.session_id,sess.session_created_at,sess.progress_updated_at,coalesce(sess.answered_count,0) answered_count,
   CASE WHEN EXISTS(SELECT 1 FROM public.assessment_sessions a WHERE a.student_id=st.id AND lower(trim(a.mapel))=lower(trim(t.mapel_scope)) AND coalesce(a.token_code,'')<>'' AND (upper(trim(a.token_code))=upper(trim(t.token_code)) OR (t.cycle_id IS NOT NULL AND a.cycle_id=t.cycle_id)))
     OR EXISTS(SELECT 1 FROM public.exam_token_usages u LEFT JOIN public.exam_tokens ut ON ut.id=u.token_id WHERE u.student_id=st.id AND lower(trim(u.mapel))=lower(trim(t.mapel_scope)) AND (u.token_id=t.id OR (t.cycle_id IS NOT NULL AND ut.cycle_id=t.cycle_id))) THEN 'submitted'
    WHEN sess.session_id IS NULL THEN 'not_started' WHEN sess.session_state='in_progress' THEN 'in_progress' ELSE 'interrupted' END work_status
  FROM public.students st JOIN public.schools sc ON sc.id=st.school_id JOIN public.exam_tokens t ON t.school_id=st.school_id
  LEFT JOIN public.school_exam_schedules sch ON sch.id=t.schedule_id
  LEFT JOIN LATERAL (
   SELECT s.id session_id,s.created_at session_created_at,p.updated_at progress_updated_at,
    CASE WHEN s.revoked_at IS NULL AND s.expires_at>now() THEN 'in_progress' ELSE 'interrupted' END session_state,
    CASE WHEN p.answers IS NULL THEN 0 ELSE (SELECT count(*) FROM jsonb_each(p.answers) e WHERE e.value IS NOT NULL AND e.value<>'null'::jsonb) END answered_count
   FROM public.student_exam_monitoring_sessions s LEFT JOIN public.student_exam_progress p ON p.session_id=s.id
   WHERE s.student_id=st.id AND s.token_id=t.id AND lower(trim(s.mapel))=lower(trim(t.mapel_scope))
   ORDER BY s.created_at DESC LIMIT 1
  ) sess ON true
  WHERE (v_staff.role='super_admin' OR sc.supervisor_id=v_staff.id)
   AND (p_supervisor_id IS NULL OR sc.supervisor_id=p_supervisor_id)
   AND (p_school_id IS NULL OR sc.id=p_school_id)
   AND (st.nama_siswa ILIKE '%'||trim(p_query)||'%' OR st.nisn ILIKE '%'||trim(p_query)||'%')
  ORDER BY sc.nama_sekolah,st.nama_siswa,sch.exam_date DESC LIMIT greatest(1,least(coalesce(p_limit,30),50))
 ) q;
 RETURN jsonb_build_object('success',true,'results',v_rows);
END $$;

CREATE OR REPLACE FUNCTION public.staff_reset_exam_session_secure(
 p_session_token text,p_student_id uuid,p_token_id uuid,p_reason text DEFAULT 'Pemulihan sesi oleh Admin/Pengawas'
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_id uuid; v_staff public.staff_accounts%rowtype; v_school uuid; v_token public.exam_tokens%rowtype; n integer;
BEGIN
 v_id:=public.staff_require_any_role_session(p_session_token,ARRAY['super_admin','supervisor']::text[]);
 SELECT * INTO v_staff FROM public.staff_accounts WHERE id=v_id AND is_active=true;
 SELECT school_id INTO v_school FROM public.students WHERE id=p_student_id;
 IF NOT FOUND THEN RETURN jsonb_build_object('success',false,'code','STUDENT_NOT_FOUND','message','Murid tidak ditemukan.'); END IF;
 IF v_staff.role='supervisor' AND NOT EXISTS(SELECT 1 FROM public.schools WHERE id=v_school AND supervisor_id=v_staff.id) THEN
  RETURN jsonb_build_object('success',false,'code','SCOPE_DENIED','message','Murid bukan dari sekolah binaan Anda.');
 END IF;
 SELECT * INTO v_token FROM public.exam_tokens WHERE id=p_token_id AND school_id=v_school FOR UPDATE;
 IF NOT FOUND THEN RETURN jsonb_build_object('success',false,'code','TOKEN_NOT_FOUND','message','Token tidak ditemukan.'); END IF;
 IF EXISTS(SELECT 1 FROM public.assessment_sessions a WHERE a.student_id=p_student_id AND lower(trim(a.mapel))=lower(trim(v_token.mapel_scope)) AND coalesce(a.token_code,'')<>'' AND (upper(trim(a.token_code))=upper(trim(v_token.token_code)) OR (v_token.cycle_id IS NOT NULL AND a.cycle_id=v_token.cycle_id)))
 OR EXISTS(SELECT 1 FROM public.exam_token_usages u LEFT JOIN public.exam_tokens ut ON ut.id=u.token_id WHERE u.student_id=p_student_id AND lower(trim(u.mapel))=lower(trim(v_token.mapel_scope)) AND (u.token_id=v_token.id OR (v_token.cycle_id IS NOT NULL AND ut.cycle_id=v_token.cycle_id))) THEN
  RETURN jsonb_build_object('success',false,'code','SESSION_FINALIZED','message','Hasil ujian sudah final. Reset ditolak.');
 END IF;
 UPDATE public.student_exam_monitoring_sessions SET revoked_at=coalesce(revoked_at,now())
 WHERE student_id=p_student_id AND token_id=p_token_id AND lower(trim(mapel))=lower(trim(v_token.mapel_scope)) AND revoked_at IS NULL;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n=0 THEN RETURN jsonb_build_object('success',false,'code','SESSION_ALREADY_RESET','message','Tidak ada sesi aktif yang perlu direset.'); END IF;
 INSERT INTO public.teacher_exam_recovery_events(teacher_id,student_id,token_id,mapel,action,reason)
 VALUES(v_id,p_student_id,p_token_id,v_token.mapel_scope,'session_reset',left(coalesce(nullif(trim(p_reason),''),'Pemulihan sesi oleh Admin/Pengawas'),250));
 RETURN jsonb_build_object('success',true,'message','Sesi dinonaktifkan. Progres tersimpan tetap dipertahankan.');
END $$;
REVOKE ALL ON FUNCTION public.staff_search_exam_recovery_secure(text,text,uuid,uuid,integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.staff_reset_exam_session_secure(text,uuid,uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.staff_search_exam_recovery_secure(text,text,uuid,uuid,integer) TO anon,authenticated;
GRANT EXECUTE ON FUNCTION public.staff_reset_exam_session_secure(text,uuid,uuid,text) TO anon,authenticated;

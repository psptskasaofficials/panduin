        const { data: result, error: reviewError } = await admin.rpc("admin_review_v1_1_question_content", {
          p_question_id: questionId,
          p_decision: decision,
          p_review_note: reviewNote,
          p_reviewer_staff_id: adminStaffId,
        });
        if (reviewError || !result?.success) {
          return response({ success: false, message: "Keputusan pemeriksaan gagal disimpan. Pastikan migrasi audit V1.1 sudah diterapkan dan antrean belum diproses Admin lain." }, 409);
        }
        return response({
          success: true, review: result,
          message: decision === "content_pass"
            ? "Soal lulus pemeriksaan konten. Tahap persetujuan mapping tetap diperlukan."
            : "Status pemeriksaan konten diperbarui dan keputusan tercatat dalam audit.",
        });
      }

      if (action === "admin_list_v1_1_unmapped_questions") {
        const [questionsResult, mappingsResult, gatesResult] = await Promise.all([
          admin.from("question_bank")
            .select("id,jenjang,mapel,elemen,sub_elemen,competency_indicator,question_text,pertanyaan,question_type,options_json,opsi_kunci_json,correct_answer,explanation_text,stimulus_type,stimulus_data,stimulus_payload,stimulus_content,is_active,is_official_exam")
            .eq("is_active", true).eq("is_official_exam", true).is("school_id", null)
            .in("jenjang", ["SD", "SMP"]).in("mapel", ["Bahasa Indonesia", "Matematika"])
            .order("jenjang", { ascending: true }).order("mapel", { ascending: true }).limit(500),
          admin.from("tka_question_competency_mappings")
            .select("question_id").eq("mapping_role", "primary"),
          admin.from("tka_v1_1_question_release_gate")
            .select("question_id,review_status"),
        ]);
        if (questionsResult.error || mappingsResult.error || gatesResult.error) {
          return response({ success: false, message: "Antrean soal tanpa mapping belum dapat diverifikasi." }, 503);
        }
        const mappedIds = new Set((mappingsResult.data || []).map((row: any) => row.question_id));
        const questions = (questionsResult.data || []).filter((question: any) => !mappedIds.has(question.id));
        const frameworksResult = await admin.from("tka_framework_versions")
          .select("id,jenjang,mapel,version_label,source_name,source_url")
          .eq("status", "verified").in("jenjang", ["SD", "SMP"])
          .in("mapel", ["Bahasa Indonesia", "Matematika"]);
        if (frameworksResult.error) return response({ success: false, message: "Kerangka resmi gagal diverifikasi." }, 503);
        const frameworkIds = (frameworksResult.data || []).map((row: any) => row.id);
        const nodesResult = frameworkIds.length
          ? await admin.from("tka_competency_nodes")
              .select("id,code,label,node_type,framework_version_id")
              .in("framework_version_id", frameworkIds)
              .in("node_type", ["subkompetensi", "subelemen"])
              .order("sort_order", { ascending: true }).limit(500)
          : { data: [], error: null };
        if (nodesResult.error) return response({ success: false, message: "Pilihan kompetensi resmi gagal dimuat." }, 503);
        const gateById = new Map((gatesResult.data || []).map((row: any) => [row.question_id, row.review_status]));
        const frameworkByKey = new Map((frameworksResult.data || []).map((row: any) => [row.jenjang + "|" + row.mapel, row]));
        const nodesByFramework = new Map<string, any[]>();
        for (const node of nodesResult.data || []) {
          const list = nodesByFramework.get(node.framework_version_id) || [];
          list.push(node);
          nodesByFramework.set(node.framework_version_id, list);
        }
        return response({ success: true, items: questions.map((question: any) => {
          const framework = frameworkByKey.get(String(question.jenjang).toUpperCase() + "|" + question.mapel);
          return {
            question,
            contentGateStatus: gateById.get(question.id) || "missing",
            framework: framework ? { version_label: framework.version_label, source_name: framework.source_name, source_url: framework.source_url } : null,
            options: framework ? nodesByFramework.get(framework.id) || [] : [],
          };
        }) });
      }

      if (action === "admin_create_v1_1_mapping") {
        const questionId = str(body?.questionId, 64);
        const competencyNodeId = str(body?.competencyNodeId, 64);
        const rationale = str(body?.rationale, 3000);
        const evidenceNote = str(body?.evidenceNote, 3000);
        const reviewNote = str(body?.reviewNote, 2000);
        if (!uuidPattern.test(questionId) || !uuidPattern.test(competencyNodeId) ||
            rationale.length < 12 || evidenceNote.length < 8 || reviewNote.length < 8) {
          return response({ success: false, message: "Soal, kompetensi, alasan, bukti, dan catatan audit wajib diisi." }, 400);
        }
        const { data: question, error: questionError } = await admin.from("question_bank")
          .select("id,jenjang,mapel,is_active,is_official_exam,school_id")
          .eq("id", questionId).maybeSingle();
        if (questionError || !question || question.is_active !== true || question.is_official_exam !== true ||
            question.school_id !== null || !["SD", "SMP"].includes(String(question.jenjang).toUpperCase()) ||
            !["Bahasa Indonesia", "Matematika"].includes(question.mapel)) {
          return response({ success: false, message: "Soal tidak termasuk cakupan resmi aktif V1.1 SD/SMP." }, 409);
        }
        const { data: node, error: nodeError } = await admin.from("tka_competency_nodes")
          .select("id,framework_version_id,node_type").eq("id", competencyNodeId).maybeSingle();
        if (nodeError || !node || !["subkompetensi", "subelemen"].includes(node.node_type)) {
          return response({ success: false, message: "Pilih subkompetensi/subelemen dari kerangka resmi." }, 409);
        }
        const { data: framework, error: frameworkError } = await admin.from("tka_framework_versions")
          .select("id,status,jenjang,mapel,version_label,source_name,source_url")
          .eq("id", node.framework_version_id).eq("status", "verified").maybeSingle();
        if (frameworkError || !framework || framework.jenjang !== String(question.jenjang).toUpperCase() ||
            framework.mapel !== question.mapel) {
          return response({ success: false, message: "Kompetensi harus berasal dari kerangka resmi terverifikasi yang cocok." }, 409);
        }
        const { data: existing, error: existingError } = await admin.from("tka_question_competency_mappings")
          .select("id").eq("question_id", questionId).eq("mapping_role", "primary").limit(1);
        if (existingError) return response({ success: false, message: "Status mapping soal gagal diverifikasi." }, 503);
        if (existing?.length) return response({ success: false, message: "Soal sudah memiliki mapping utama. Muat ulang antrean." }, 409);
        const { data: inserted, error: insertError } = await admin.from("tka_question_competency_mappings")
          .insert({
            question_id: questionId, competency_node_id: competencyNodeId, mapping_role: "primary",
            mapping_status: "proposed", confidence: null, rationale, evidence_note: evidenceNote,
            reviewer_ref: "admin:" + adminStaffId, review_note: reviewNote,
          })
          .select("id,question_id,competency_node_id,mapping_status,confidence,rationale,evidence_note,review_note,updated_at")
          .single();
        if (insertError || !inserted) {
          return response({ success: false, message: "Usulan mapping gagal dibuat. Periksa kembali antrean; soal mungkin telah dipetakan." }, 409);
        }
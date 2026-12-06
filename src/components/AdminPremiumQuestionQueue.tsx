import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, RefreshCw, ShieldAlert, XCircle } from "lucide-react";
import { supabase } from "../lib/supabase";

interface Props { adminSessionToken: string; }
export const AdminPremiumQuestionQueue: React.FC<Props> = ({ adminSessionToken }) => {
  const [items,setItems] = useState<any[]>([]);
  const [schools,setSchools] = useState<any[]>([]);
  const [selectedNpsn,setSelectedNpsn] = useState("");
  const [endsAt,setEndsAt] = useState("");
  const [entitlementBusy,setEntitlementBusy] = useState(false);
  const [notes,setNotes] = useState<Record<string,string>>({});
  const [loading,setLoading] = useState(false);
  const [busyId,setBusyId] = useState<string|null>(null);
  const [error,setError] = useState<string|null>(null);
  const [message,setMessage] = useState<string|null>(null);
  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [queueResult, schoolResult] = await Promise.all([
        supabase.functions.invoke("panduin-api",{body:{action:"admin_list_school_premium_questions",adminSessionToken}}),
        supabase.functions.invoke("panduin-api",{body:{action:"admin_list_school_premium_subscriptions",adminSessionToken}})
      ]);
      if(queueResult.error) throw queueResult.error;
      if(!queueResult.data?.success) throw new Error(queueResult.data?.message||"Antrean Premium gagal dimuat.");
      if(schoolResult.error) throw schoolResult.error;
      if(!schoolResult.data?.success) throw new Error(schoolResult.data?.message||"Daftar langganan Premium gagal dimuat.");
      setItems(queueResult.data.items||[]);
      setSchools(schoolResult.data.schools||[]);
      if(!selectedNpsn && schoolResult.data.schools?.length) setSelectedNpsn(schoolResult.data.schools[0].npsn);
    } catch(e:any) { setError(e.message||"Gagal memuat antrean."); }
    finally { setLoading(false); }
  },[adminSessionToken,selectedNpsn]);
  useEffect(()=>{void load();},[load]);
  const setEntitlement=async(status:"active"|"cancelled")=>{
    if(!selectedNpsn){setError("Pilih sekolah terlebih dahulu.");return;}
    if(status==="active"&&!endsAt){setError("Tentukan tanggal akhir langganan.");return;}
    setEntitlementBusy(true);setError(null);setMessage(null);
    try{
      const {data,error:invokeError}=await supabase.functions.invoke("panduin-api",{body:{
        action:"admin_set_school_premium_subscription",adminSessionToken,npsn:selectedNpsn,status,
        endsAt:status==="active"?new Date(endsAt+"T23:59:59+07:00").toISOString():null,
        internalNote:"Aktivasi/penonaktifan manual oleh Admin Dinas."
      }});
      if(invokeError) throw invokeError;
      if(!data?.success) throw new Error(data?.message||"Perubahan langganan gagal.");
      setMessage(data.message||"Status langganan diperbarui."); await load();
    }catch(e:any){setError(e.message||"Perubahan langganan gagal.");}
    finally{setEntitlementBusy(false);}
  };
  const decide=async(item:any,decision:"approved_for_shared_curation"|"rejected")=>{
    const note=(notes[item.id]||"").trim();
    if(note.length<8){setError("Catatan Admin minimal 8 karakter.");return;}
    setBusyId(item.id);setError(null);setMessage(null);
    try{
      const {data,error:invokeError}=await supabase.functions.invoke("panduin-api",{body:{action:"admin_review_school_premium_question",adminSessionToken,questionId:item.id,decision,reviewNote:note}});
      if(invokeError) throw invokeError;
      if(!data?.success) throw new Error(data?.message||"Keputusan Admin gagal.");
      setMessage(data.message||"Keputusan tersimpan."); await load();
    }catch(e:any){setError(e.message||"Keputusan Admin gagal.");}
    finally{setBusyId(null);}
  };
  return <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
    <header className="flex justify-between items-start gap-3"><div><h3 className="font-bold text-sm">Antrean Soal Premium Sekolah</h3><p className="text-xs text-slate-500 mt-1">Persetujuan Admin hanya meneruskan soal ke kurasi bank bersama; tidak memublikasikannya otomatis.</p></div>
      <button onClick={()=>void load()} disabled={loading} className="inline-flex items-center gap-2 border rounded-lg px-3 py-2 text-xs font-bold"><RefreshCw className={`w-3.5 h-3.5 ${loading?"animate-spin":""}`}/>Muat ulang</button></header>
    <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-3">
      <div><h4 className="font-bold text-sm">Aktivasi Paket Premium Sekolah</h4><p className="text-xs text-slate-500 mt-1">Aktifkan hanya setelah pembayaran diverifikasi. Fitur Premium dikunci otomatis setelah tanggal akhir.</p></div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        <select value={selectedNpsn} onChange={e=>setSelectedNpsn(e.target.value)} className="border rounded-lg p-2 text-xs bg-white">
          {schools.map((school:any)=><option key={school.id} value={school.npsn}>{school.nama_sekolah} • {school.npsn}</option>)}
        </select>
        <input type="date" value={endsAt} onChange={e=>setEndsAt(e.target.value)} className="border rounded-lg p-2 text-xs bg-white"/>
        <div className="flex gap-2">
          <button disabled={entitlementBusy||!selectedNpsn||!endsAt} onClick={()=>void setEntitlement("active")} className="rounded-lg bg-indigo-600 text-white px-3 py-2 text-xs font-bold disabled:opacity-40">Aktifkan Premium</button>
          <button disabled={entitlementBusy||!selectedNpsn} onClick={()=>void setEntitlement("cancelled")} className="rounded-lg border border-rose-200 text-rose-700 px-3 py-2 text-xs font-bold disabled:opacity-40">Nonaktifkan</button>
        </div>
      </div>
      {schools.find((school:any)=>school.npsn===selectedNpsn)?.premium_subscription&&<p className="text-xs text-slate-600">Status tercatat: <strong>{schools.find((school:any)=>school.npsn===selectedNpsn).premium_subscription.status}</strong> • Berakhir: {schools.find((school:any)=>school.npsn===selectedNpsn).premium_subscription.ends_at?new Date(schools.find((school:any)=>school.npsn===selectedNpsn).premium_subscription.ends_at).toLocaleDateString("id-ID"):"—"}</p>}
    </div>
    {error&&<div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex gap-2"><ShieldAlert className="w-4 h-4"/>{error}</div>}
    {message&&<div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">{message}</div>}
    <p className="text-xs text-slate-500">{items.length} soal dalam antrean pusat</p>
    {items.map(item=>{
      const q=item.question_payload||{},ev=item.ai_evaluation||{};
      return <article key={item.id} className="border rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap gap-2 text-[11px] font-semibold"><span>{item.school?.nama_sekolah||"Sekolah tidak ditemukan"}</span><span>• NPSN {item.npsn}</span><span>• {item.jenjang} {item.mapel}</span>
          <span className="rounded-full bg-slate-100 px-2 py-1">{item.school_status==="school_approved"?"Disetujui sekolah":item.school_status==="school_rejected"?"Ditolak sekolah":"Menunggu keputusan sekolah"}</span></div>
        <p className="text-sm font-semibold whitespace-pre-wrap">{q.questionText||"Teks soal tidak tersedia."}</p>
        <ol className="list-[upper-alpha] pl-5 text-xs space-y-1">{(q.options||[]).map((x:string,i:number)=><li key={i}>{x}</li>)}</ol>
        <div className="rounded-lg bg-slate-50 p-3 text-xs"><strong>Review AI: {ev.status||item.ai_status} • {ev.totalScore??"—"}/20</strong><p>{ev.summaryHeadline||"Tidak ada ringkasan AI."}</p><p className="mt-1">Catatan sekolah: {item.school_review_note||"Belum ada keputusan."}</p></div>
        <textarea rows={2} value={notes[item.id]||""} onChange={e=>setNotes(prev=>({...prev,[item.id]:e.target.value}))} placeholder="Catatan Admin (minimal 8 karakter)" className="w-full border rounded-lg p-2 text-xs"/>
        <div className="flex justify-end gap-2">
          <button disabled={busyId===item.id} onClick={()=>void decide(item,"rejected")} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 text-rose-700 px-3 py-2 text-xs font-bold"><XCircle className="w-4 h-4"/>Tolak</button>
          <button disabled={busyId===item.id||item.school_status!=="school_approved"} onClick={()=>void decide(item,"approved_for_shared_curation")} title={item.school_status!=="school_approved"?"Menunggu persetujuan sekolah pemilik":""} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white px-3 py-2 text-xs font-bold disabled:opacity-40"><CheckCircle2 className="w-4 h-4"/>Teruskan ke kurasi bersama</button>
        </div>
      </article>;
    })}
    {!loading&&items.length===0&&<div className="rounded-lg border p-5 text-center text-xs text-slate-500">Belum ada soal Premium dalam antrean.</div>}
  </section>;
};

import { useEffect, useState, type FormEvent } from 'react';
import { Send, ShieldCheck, Clock3, CheckCircle2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { toUserFacingError } from '../lib/userFacingErrors';

type Props = { staffSession: any };
type Application = {
  id: string;
  status: string;
  starts_at?: string | null;
  ends_at?: string | null;
  activation_source?: string;
  application_details?: { applicant_name?: string; applicant_whatsapp?: string; reason?: string; notes?: string | null };
  created_at?: string;
};
const dateLabel = (value?: string | null) => value
  ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(value))
  : 'Belum ditetapkan';

export function PremiumApplicationPanel({ staffSession }: Props) {
  const [school, setSchool] = useState<{ npsn: string; nama_sekolah: string; jenjang?: string } | null>(null);
  const [application, setApplication] = useState<Application | null>(null);
  const [applicantName, setApplicantName] = useState(staffSession?.staff?.nama_lengkap || '');
  const [whatsapp, setWhatsapp] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function refresh() {
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('school_submit_premium_application', {
        p_session_token: staffSession?.session_token,
        p_action: 'status',
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.message || 'Status pengajuan tidak dapat dimuat.');
      setSchool(data.school || null);
      setApplication(data.application || null);
      const details = data.application?.application_details;
      if (details?.applicant_name) setApplicantName(details.applicant_name);
      if (details?.applicant_whatsapp) setWhatsapp(details.applicant_whatsapp);
      if (details?.reason) setReason(details.reason);
      if (details?.notes) setNotes(details.notes);
    } catch (error) {
      setMessage({ ok: false, text: toUserFacingError(error, 'Gagal memuat status pengajuan Premium.') });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, [staffSession?.session_token]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      const { data, error } = await supabase.rpc('school_submit_premium_application', {
        p_session_token: staffSession?.session_token,
        p_action: 'submit',
        p_applicant_name: applicantName,
        p_applicant_whatsapp: whatsapp,
        p_reason: reason,
        p_notes: notes,
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.message || 'Pengajuan belum dapat dikirim.');
      setMessage({ ok: true, text: data.message || 'Pengajuan berhasil dikirim.' });
      await refresh();
    } catch (error) {
      setMessage({ ok: false, text: toUserFacingError(error, 'Pengajuan Premium gagal dikirim.') });
    } finally {
      setSubmitting(false);
    }
  }

  const isPending = application?.status === 'pending';
  const isActive = application?.status === 'active' && !!application.starts_at && !!application.ends_at
    && Date.parse(application.starts_at) <= Date.now() && Date.parse(application.ends_at) > Date.now();

  return (
    <section className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 sm:p-5 space-y-4">
      <div className="flex items-start gap-3">
        <span className="rounded-xl bg-indigo-100 p-2 text-indigo-700"><ShieldCheck size={21} /></span>
        <div>
          <h3 className="font-extrabold text-sm text-slate-900">Pengajuan Premium Sekolah</h3>
          <p className="mt-1 text-xs text-slate-600">Formulir ini hanya tersedia untuk akun Kepala Sekolah. Pengajuan tidak langsung mengaktifkan Premium.</p>
        </div>
      </div>
      {school && <div className="rounded-xl border border-indigo-100 bg-white p-3 text-xs">
        <p className="font-bold text-slate-900">{school.nama_sekolah}</p>
        <p className="mt-1 text-slate-600">NPSN {school.npsn} · {school.jenjang || 'Jenjang tidak tercatat'}</p>
      </div>}
      {loading ? <p className="text-xs text-slate-500">Memeriksa status pengajuan...</p> : null}
      {application && <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
        <div className="flex items-center gap-2 font-bold text-slate-800">
          {isPending ? <Clock3 size={16} className="text-amber-600" /> : <CheckCircle2 size={16} className="text-emerald-600" />}
          Status terakhir: {isPending ? 'Menunggu verifikasi' : isActive ? 'Premium aktif' : application.status === 'cancelled' && application.activation_source === 'school_application' ? 'Pengajuan ditolak' : application.status === 'cancelled' ? 'Dibatalkan' : 'Belum aktif'}
        </div>
        <p className="mt-1 text-slate-500">Dikirim: {dateLabel(application.created_at)}</p>
        {application.starts_at || application.ends_at ? <p className="mt-1 text-slate-500">Periode: {dateLabel(application.starts_at)} – {dateLabel(application.ends_at)}</p> : null}
        {isPending && <p className="mt-2 text-amber-700">Pengajuan sekolah sedang diproses oleh pengelola KITAPANDU.</p>}
      </div>}
      {message && <p role="status" className={`rounded-lg p-3 text-xs font-semibold ${message.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-700'}`}>{message.text}</p>}
      {!isPending && !isActive && (
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-semibold text-slate-700">Nama pengaju
            <input required minLength={3} maxLength={120} value={applicantName} onChange={e => setApplicantName(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5" />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-slate-700">Nomor WhatsApp aktif
            <input required inputMode="tel" value={whatsapp} onChange={e => setWhatsapp(e.target.value)} placeholder="Contoh: 081234567890" className="rounded-lg border border-slate-300 bg-white px-3 py-2.5" />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2">Kebutuhan Premium sekolah
            <textarea required minLength={10} maxLength={1000} rows={3} value={reason} onChange={e => setReason(e.target.value)} placeholder="Jelaskan kebutuhan sekolah terhadap Studio Kurator dan Tes Mandiri..." className="rounded-lg border border-slate-300 bg-white px-3 py-2.5" />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2">Catatan tambahan (opsional)
            <textarea maxLength={1000} rows={2} value={notes} onChange={e => setNotes(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5" />
          </label>
          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
            <p className="max-w-xl text-[11px] text-slate-500">Data sekolah diambil dari akun KS. Pengajuan tersimpan sebagai status pending pada data langganan Premium.</p>
            <button type="submit" disabled={submitting || loading || !school} className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-800 disabled:opacity-50">
              <Send size={15} /> {submitting ? 'Mengirim...' : 'Kirim Pengajuan'}
            </button>
          </div>
        </form>
      )}
      {isActive && <p className="text-xs font-semibold text-emerald-700">Sekolah sudah memiliki masa aktif Premium. Pengajuan baru tidak diperlukan saat ini.</p>}
    </section>
  );
}

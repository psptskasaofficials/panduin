import React from 'react';
import { BarChart3, BookOpen, FileText, School, Users, ClipboardCheck } from 'lucide-react';

type Props = {
  supervisorsCount: number;
  schoolsCount: number;
  reportsCount: number;
  pendingReportsCount: number;
  onOpenKorwil: () => void;
  onOpenSchools: () => void;
  onOpenMonitoring: () => void;
  onOpenReports: () => void;
  onOpenQuestionReview: () => void;
  onOpenMapping: () => void;
};

export const AdminHomeDashboard: React.FC<Props> = ({
  supervisorsCount, schoolsCount, reportsCount, pendingReportsCount,
  onOpenKorwil, onOpenSchools, onOpenMonitoring, onOpenReports,
  onOpenQuestionReview, onOpenMapping,
}) => {
  const stats = [
    { label: 'Korwil', value: supervisorsCount, icon: Users, action: onOpenKorwil },
    { label: 'Sekolah', value: schoolsCount, icon: School, action: onOpenSchools },
    { label: 'Laporan', value: reportsCount, icon: FileText, action: onOpenReports },
    { label: 'Perlu ditinjau', value: pendingReportsCount, icon: ClipboardCheck, action: onOpenReports },
  ];
  const links = [
    { title: 'Data Korwil', description: 'Kelola akun dan wilayah Korwil.', icon: Users, action: onOpenKorwil },
    { title: 'Data Sekolah', description: 'Kelola satuan pendidikan dan NPSN.', icon: School, action: onOpenSchools },
    { title: 'Monitoring', description: 'Pantau pelaksanaan dan progres TKA.', icon: BarChart3, action: onOpenMonitoring },
    { title: 'Laporan Korwil', description: 'Periksa laporan dan tindak lanjut.', icon: FileText, action: onOpenReports },
    { title: 'Review Konten', description: 'Tinjau soal yang masuk ke admin.', icon: BookOpen, action: onOpenQuestionReview },
    { title: 'Approve Mapping', description: 'Periksa dan setujui pemetaan soal.', icon: ClipboardCheck, action: onOpenMapping },
  ];
  return (
    <section className="space-y-5">
      <header className="rounded-2xl bg-gradient-to-r from-blue-700 to-indigo-700 p-5 text-white shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wider text-blue-100">Ringkasan Pengelolaan</p>
        <h2 className="mt-1 text-xl font-extrabold">Dashboard Admin PANDU TKA</h2>
        <p className="mt-1 text-sm text-blue-100">Pantau data wilayah, sekolah, laporan, dan proses kurasi dari satu halaman.</p>
      </header>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {stats.map(({ label, value, icon: Icon, action }) => (
          <button key={label} type="button" onClick={action} className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-2xs hover:border-blue-300 hover:bg-blue-50/40 transition">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">{label}</span>
              <Icon className="h-4 w-4 text-blue-600" />
            </div>
            <strong className="mt-2 block text-2xl font-extrabold text-slate-900">{value}</strong>
          </button>
        ))}
      </div>
      <div>
        <h3 className="mb-3 text-sm font-extrabold text-slate-900">Akses Cepat</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {links.map(({ title, description, icon: Icon, action }) => (
            <button key={title} type="button" onClick={action} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-2xs hover:border-blue-300 hover:bg-blue-50/40 transition">
              <span className="rounded-xl bg-blue-50 p-2 text-blue-700"><Icon className="h-5 w-5" /></span>
              <span><strong className="block text-sm text-slate-900">{title}</strong><span className="mt-1 block text-xs leading-relaxed text-slate-500">{description}</span></span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

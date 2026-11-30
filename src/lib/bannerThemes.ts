/**
 * Uniform color palette definitions for Hero Announcement Banners,
 * shared between the Homepage carousel (App.tsx) and Admin Banner Manager (StaffHierarchyDashboard.tsx).
 */

export interface BannerThemeConfig {
  key: string;
  label: string;
  cardCls: string;
  badgeCls: string;
  subtitleCls: string;
  ctaCls: string;
  previewPillCls: string;
}

export const BANNER_THEMES: BannerThemeConfig[] = [
  {
    key: 'light_blue',
    label: 'Biru Muda (Langit)',
    cardCls: 'bg-[#CCE4FF] text-[#0A2540] border-blue-200/80',
    badgeCls: 'bg-white/80 text-[#1868DB]',
    subtitleCls: 'text-slate-700',
    ctaCls: 'bg-[#1868DB] hover:bg-blue-700 text-white',
    previewPillCls: 'bg-[#CCE4FF] text-[#0A2540]',
  },
  {
    key: 'deep_blue',
    label: 'Biru Tua (Ruang GTK)',
    cardCls: 'bg-gradient-to-br from-[#1565C0] to-[#0D47A1] text-white border-blue-700',
    badgeCls: 'bg-white/15 text-blue-100',
    subtitleCls: 'text-blue-100',
    ctaCls: 'bg-amber-400 hover:bg-amber-300 text-slate-900',
    previewPillCls: 'bg-[#1565C0] text-white',
  },
  {
    key: 'emerald_soft',
    label: 'Hijau Mint Lembut',
    cardCls: 'bg-[#D1FAE5] text-[#064E3B] border-emerald-200',
    badgeCls: 'bg-white/85 text-emerald-800',
    subtitleCls: 'text-emerald-900/85',
    ctaCls: 'bg-emerald-700 hover:bg-emerald-800 text-white',
    previewPillCls: 'bg-[#D1FAE5] text-[#064E3B]',
  },
  {
    key: 'teal_deep',
    label: 'Teal Profesional',
    cardCls: 'bg-gradient-to-br from-[#0F766E] to-[#115E59] text-white border-teal-700',
    badgeCls: 'bg-white/15 text-teal-100',
    subtitleCls: 'text-teal-100',
    ctaCls: 'bg-amber-400 hover:bg-amber-300 text-slate-900',
    previewPillCls: 'bg-[#0F766E] text-white',
  },
  {
    key: 'amber_soft',
    label: 'Kuning Hangat',
    cardCls: 'bg-[#FEF3C7] text-[#78350F] border-amber-200',
    badgeCls: 'bg-white/85 text-amber-800',
    subtitleCls: 'text-amber-900/90',
    ctaCls: 'bg-[#1868DB] hover:bg-blue-700 text-white',
    previewPillCls: 'bg-[#FEF3C7] text-[#78350F]',
  },
  {
    key: 'indigo_deep',
    label: 'Indigo Modern',
    cardCls: 'bg-gradient-to-br from-[#3730A3] to-[#1E1B4B] text-white border-indigo-700',
    badgeCls: 'bg-white/15 text-indigo-100',
    subtitleCls: 'text-indigo-100',
    ctaCls: 'bg-amber-400 hover:bg-amber-300 text-slate-900',
    previewPillCls: 'bg-[#3730A3] text-white',
  },
];

export function getBannerTheme(key?: string | null): BannerThemeConfig {
  return BANNER_THEMES.find((t) => t.key === key) || BANNER_THEMES[0];
}

import React, { useEffect, useState } from 'react';
import { Menu, ChevronDown, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface RoleSidebarItem {
  key: string;
  label: string;
  icon: LucideIcon;
  badge?: string | number;
}

export interface RoleSidebarGroup {
  title?: string;
  icon?: LucideIcon;
  items: RoleSidebarItem[];
}

interface RoleSidebarProps {
  roleTitle: string;
  userName?: string;
  activeKey: string;
  groups: RoleSidebarGroup[];
  onNavigate: (key: string) => void;
  children: React.ReactNode;
  hidden?: boolean;
  hideMobileTrigger?: boolean;
}

export const RoleSidebar: React.FC<RoleSidebarProps> = ({
  roleTitle,
  userName,
  activeKey,
  groups,
  onNavigate,
  children,
  hidden = false,
  hideMobileTrigger = false,
}) => {
  const storageKey = `pandu_tka_sidebar_collapsed_${roleTitle.toLowerCase().replace(/\s+/g, '_')}`;
  const studentTheme = roleTitle === 'Murid';
  const sidebarBg = studentTheme ? 'bg-slate-900' : 'bg-[#1d2327]';
  const sidebarBorder = studentTheme ? 'border-slate-700/70' : 'border-white/10';
  const sidebarHover = studentTheme ? 'hover:bg-slate-700' : 'hover:bg-[#2c3338]';
  const sidebarActive = studentTheme ? 'bg-blue-600' : 'bg-[#2271b1]';
  const sidebarBadge = studentTheme ? 'bg-slate-700' : 'bg-[#2c3338]';
  const [collapsed, setCollapsed] = useState(() => {
    try { return window.localStorage.getItem(storageKey) === 'true'; } catch { return false; }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setMobileOpen(false); };
    window.addEventListener('keydown', handleKeyDown);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', handleKeyDown); };
  }, [mobileOpen]);
  const activeGroupIndex = groups.findIndex((group) => group.items.some((item) => item.key === activeKey));
  const [openGroup, setOpenGroup] = useState<number | null>(activeGroupIndex >= 0 ? activeGroupIndex : null);

  useEffect(() => {
    const index = groups.findIndex((group) => group.items.some((item) => item.key === activeKey));
    if (index >= 0) setOpenGroup(index);
  }, [activeKey, groups]);

  const toggleCollapsed = () => {
    setCollapsed((current) => {
      const next = !current;
      try { window.localStorage.setItem(storageKey, String(next)); } catch { /* storage unavailable */ }
      return next;
    });
  };

  const renderNavigation = (compact: boolean) => (
    <div className="flex h-full min-h-0 flex-col">
      <div className={`flex min-h-16 items-center border-b ${sidebarBorder} ${compact ? 'justify-center px-2' : 'justify-between px-4'}`}>
        {!compact && (
          <div className="min-w-0">
            <div className="text-sm font-extrabold tracking-wide text-white">PANDU TKA</div>
            <div className="mt-0.5 truncate text-[11px] text-slate-400">{roleTitle}</div>
          </div>
        )}
        <button type="button" onClick={toggleCollapsed} aria-label={collapsed ? 'Perlebar sidebar' : 'Perkecil sidebar'} className={`hidden min-h-10 min-w-10 items-center justify-center rounded-lg text-slate-300 ${sidebarHover} hover:text-white md:inline-flex`}>
          {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
        </button>
        {compact && <span className="sr-only">PANDU TKA</span>}
      </div>
      {!compact && userName && <div className={`border-b ${sidebarBorder} px-4 py-3 text-xs text-slate-300`}><span className="block text-[10px] uppercase tracking-wider text-slate-500">Masuk sebagai</span><span className="mt-1 block truncate font-semibold text-white">{userName}</span></div>}
      <nav aria-label={`Navigasi ${roleTitle}`} className="min-h-0 flex-1 overflow-y-auto px-2 py-3">
        {groups.map((group, index) => {
          const direct = !group.title && group.items.length === 1;
          const isOpen = openGroup === index;
          if (direct) {
            const item = group.items[0];
            const Icon = item.icon;
            return <button key={item.key} type="button" title={compact ? item.label : undefined} aria-current={activeKey === item.key ? 'page' : undefined} onClick={() => { onNavigate(item.key); setMobileOpen(false); }} className={`mb-1 flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-semibold transition ${activeKey === item.key ? sidebarActive + ' text-white shadow-sm' : 'text-slate-300 ' + sidebarHover + ' hover:text-white'} ${compact ? 'justify-center px-0' : ''}`}><Icon className="h-5 w-5 shrink-0" />{!compact && <span className="min-w-0 flex-1 truncate">{item.label}</span>}{!compact && item.badge !== undefined && <span className={`rounded-full ${sidebarBadge} px-2 py-0.5 text-[10px]`}>{item.badge}</span>}</button>;
          }
          const GroupIcon = group.icon;
          return <section key={group.title || index} className="mb-2">
            {group.title && <button type="button" title={compact ? group.title : undefined} aria-expanded={isOpen} onClick={() => setOpenGroup(isOpen ? null : index)} className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-xs font-bold uppercase tracking-wide text-slate-400 ${sidebarHover} hover:text-white ${compact ? 'justify-center px-0' : ''}`}>{GroupIcon && <GroupIcon className="h-5 w-5 shrink-0" />}{!compact && <><span className="min-w-0 flex-1">{group.title}</span><ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} /></>}</button>}
            {(isOpen || compact) && <div className={`mt-1 space-y-1 ${compact ? '' : 'pl-3'}`}>{group.items.map((item) => { const Icon = item.icon; return <button key={item.key} type="button" title={compact ? item.label : undefined} aria-current={activeKey === item.key ? 'page' : undefined} onClick={() => { onNavigate(item.key); setMobileOpen(false); }} className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium transition ${activeKey === item.key ? sidebarActive + ' text-white shadow-sm' : 'text-slate-300 ' + sidebarHover + ' hover:text-white'} ${compact ? 'justify-center px-0' : ''}`}><Icon className="h-5 w-5 shrink-0" />{!compact && <span className="min-w-0 flex-1 truncate">{item.label}</span>}{!compact && item.badge !== undefined && <span className={`rounded-full ${sidebarBadge} px-2 py-0.5 text-[10px]`}>{item.badge}</span>}</button>; })}</div>}
          </section>;
        })}
      </nav>
      {!compact && <div className={`border-t ${sidebarBorder} px-4 py-3 text-[10px] text-slate-500`}>PANDU TKA • Ruang Pemetaan & Pendampingan</div>}
    </div>
  );

  if (hidden) return <>{children}</>;

  return (
    <div className="relative min-w-0">
      <aside className={`fixed bottom-0 left-0 top-16 z-40 hidden border-r ${sidebarBorder} ${sidebarBg} shadow-xl transition-[width] duration-200 md:block ${collapsed ? 'w-20' : 'w-64'}`}>
        {renderNavigation(collapsed)}
      </aside>
      {mobileOpen && <button type="button" aria-label="Tutup menu" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-40 bg-slate-950/50 md:hidden" />}
      <aside className={`fixed bottom-0 left-0 top-0 z-50 w-[min(18rem,86vw)] border-r ${sidebarBorder} ${sidebarBg} shadow-2xl transition-transform duration-200 md:hidden ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="absolute right-2 top-3 z-10"><button type="button" aria-label="Tutup menu" onClick={() => setMobileOpen(false)} className={`flex min-h-10 min-w-10 items-center justify-center rounded-lg text-slate-300 ${sidebarHover}`}><X className="h-5 w-5" /></button></div>
        {renderNavigation(false)}
      </aside>
      <div className={`min-w-0 transition-[margin] duration-200 ${collapsed ? 'md:ml-20' : 'md:ml-64'}`}>
        <div className={`${hideMobileTrigger ? "hidden" : "flex"} sticky top-14 z-30 -mx-1 mb-3 items-center justify-between rounded-xl border border-slate-200 bg-white/95 px-3 py-2 shadow-sm backdrop-blur md:hidden`}>
          <button type="button" onClick={() => setMobileOpen(true)} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-bold text-slate-700 hover:bg-slate-100"><Menu className="h-5 w-5" /> Menu</button>
          <span className="max-w-[65%] truncate text-xs font-semibold text-slate-500">{roleTitle}</span>
        </div>
        {children}
      </div>
    </div>
  );
};

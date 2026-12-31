'use client';

import React from 'react';
import { Lang, Profile, TabKey } from '@/lib/types';
import { canAccessTab } from '@/lib/helpers';

interface SidebarProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  lang: Lang;
  profile: Profile | null;
  onLogout: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const MENU_ITEMS: { key: TabKey; label_vi: string; label_en: string; icon: string }[] = [
  { key: 'overview', label_vi: 'Tổng quan', label_en: 'Overview', icon: '📊' },
  { key: 'operations', label_vi: 'Hoạt động KD', label_en: 'Operations', icon: '💼' },
  { key: 'plan', label_vi: 'Kế hoạch & TC', label_en: 'Plan & Finance', icon: '🗂️' },
  { key: 'stats', label_vi: 'Thống kê', label_en: 'Statistics', icon: '📈' },
  { key: 'admin', label_vi: 'Quản trị & PQ', label_en: 'Admin & Roles', icon: '⚙️' },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  lang,
  profile,
  onLogout,
  mobileOpen = false,
  onCloseMobile,
}: SidebarProps) {
  const visibleItems = MENU_ITEMS.filter((item) => canAccessTab(profile, item.key));

  return (
    <>
      {/* Nền mờ trên di động */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 md:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-slate-200 bg-white transition-transform md:static md:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-900 bg-slate-900 text-xs font-bold text-white">
              AR
            </div>
            <div>
              <div className="text-sm font-bold leading-none text-slate-900">
                AR-BIZ
              </div>
              <div className="mt-0.5 text-[10px] font-medium text-slate-500">
                Modular ERP
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md border border-slate-200 px-1.5 py-0.5 text-xs text-slate-500 md:hidden"
          >
            ✕
          </button>
        </div>

        {/* Menu điều hướng phẳng có viền mảnh */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto p-3">
          {visibleItems.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  onSelectTab(item.key);
                  onCloseMobile?.();
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-sm font-medium transition ${
                  isActive
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="text-base leading-none">{item.icon}</span>
                <span>{lang === 'VI' ? item.label_vi : item.label_en}</span>
              </button>
            );
          })}
        </nav>

        {/* Thông tin người dùng ở góc dưới */}
        <div className="border-t border-slate-200 p-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
            <div className="truncate text-xs font-semibold text-slate-900">
              {profile?.full_name || profile?.email || 'Người dùng'}
            </div>
            <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-500">
              <span>{String(profile?.role || 'PARTNER').toUpperCase()}</span>
              <span>{profile?.brand_scope || 'ALL'}</span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="mt-2.5 w-full rounded-md border border-slate-300 bg-white py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
            >
              {lang === 'VI' ? 'Đăng xuất' : 'Sign out'}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
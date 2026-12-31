'use client';

import React from 'react';
import { Brand, Lang, TabKey } from '@/lib/types';
import ThemeSwitcher from '@/components/ThemeSwitcher';

interface HeaderProps {
  activeTab: TabKey;
  lang: Lang;
  onToggleLang: () => void;
  brands: Brand[];
  selectedBrand: string;
  onSelectBrand: (code: string) => void;
  usdRate: number;
  onRefresh: () => void;
  refreshing?: boolean;
  onOpenMobileMenu?: () => void;
}

const TAB_TITLES: Record<TabKey, { vi: string; en: string }> = {
  overview: { vi: 'Tổng quan điều hành', en: 'Executive Overview' },
  operations: { vi: 'Hoạt động kinh doanh', en: 'Business Operations' },
  plan: { vi: 'Kế hoạch & Tài chính', en: 'Plan & Finance' },
  stats: { vi: 'Thống kê & Báo cáo', en: 'Statistics & Reports' },
  admin: { vi: 'Quản trị & Phân quyền', en: 'Admin & Permissions' },
};

export default function Header({
  activeTab,
  lang,
  onToggleLang,
  brands,
  selectedBrand,
  onSelectBrand,
  usdRate,
  onRefresh,
  refreshing = false,
  onOpenMobileMenu,
}: HeaderProps) {
  const title = lang === 'VI' ? TAB_TITLES[activeTab].vi : TAB_TITLES[activeTab].en;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 md:hidden"
          aria-label="Mở menu"
        >
          ☰
        </button>
        <h2
          className="truncate text-base font-bold transition-colors"
          style={{ color: 'var(--brand-primary, #0f3a60)' }}
        >
          {title}
        </h2>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {/* Lọc Thương hiệu */}
        <select
          value={selectedBrand}
          onChange={(e) => onSelectBrand(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-slate-900"
        >
          <option value="ALL">
            {lang === 'VI' ? 'Tất cả thương hiệu' : 'All Brands'}
          </option>
          {brands.map((b) => (
            <option key={b.id} value={b.code}>
              {b.name || b.code}
            </option>
          ))}
        </select>

        {/* Tỷ giá USD */}
        <div className="hidden sm:flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">
          USD: <span className="ml-1 font-semibold text-slate-900">{usdRate.toLocaleString('vi-VN')}</span>
        </div>

        {/* Nút Đổi 12 màu giao diện */}
        <ThemeSwitcher />

        {/* Nút VI | EN */}
        <button
          type="button"
          onClick={onToggleLang}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          {lang === 'VI' ? 'VI | EN' : 'EN | VI'}
        </button>

        {/* Nút Làm mới */}
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {refreshing ? '...' : lang === 'VI' ? '↻ Làm mới' : '↻ Refresh'}
        </button>
      </div>
    </header>
  );
}
'use client';

import React, { useState } from 'react';
import { Lang, SysDropdown } from '@/lib/types';

interface DropdownManagerProps {
  dropdowns: SysDropdown[];
  lang: Lang;
  onSaveDropdown: (payload: { list_key: string; list_name: string; options: string[] }) => Promise<void>;
}

export default function DropdownManager({
  dropdowns,
  lang,
  onSaveDropdown,
}: DropdownManagerProps) {
  const [listKey, setListKey] = useState('');
  const [listName, setListName] = useState('');
  const [optionsText, setOptionsText] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listKey.trim() || !listName.trim()) return;
    const options = optionsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      await onSaveDropdown({
        list_key: listKey.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_'),
        list_name: listName.trim(),
        options,
      });
      setListKey('');
      setListName('');
      setOptionsText('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <h4 className="text-sm font-semibold text-slate-900">
        {lang === 'vi' ? 'Danh mục chọn nhanh (sys_dropdowns)' : 'Dropdown Lists Manager'}
      </h4>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {dropdowns.length === 0 ? (
          <div className="col-span-full rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-400">
            {lang === 'vi' ? 'Chưa có danh mục chọn nhanh nào.' : 'No dropdown lists yet.'}
          </div>
        ) : (
          dropdowns.map((d) => (
            <div key={d.id} className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">{d.list_name}</span>
                <span className="font-mono text-[10px] text-slate-500">{d.list_key}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(d.options || []).map((opt) => (
                  <span
                    key={opt}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700"
                  >
                    {opt}
                  </span>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
      >
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input
            type="text"
            placeholder="Mã danh mục (vd: trang_thai_du_an)"
            value={listKey}
            onChange={(e) => setListKey(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-slate-900"
            required
          />
          <input
            type="text"
            placeholder="Tên hiển thị (vd: Trạng thái dự án)"
            value={listName}
            onChange={(e) => setListName(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-slate-900"
            required
          />
        </div>
        <input
          type="text"
          placeholder="Các lựa chọn cách nhau bằng dấu phẩy (vd: Mới tạo, Đang báo giá, Đã chốt, Hủy)"
          value={optionsText}
          onChange={(e) => setOptionsText(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-slate-900"
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg border border-slate-900 bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {saving ? '...' : lang === 'vi' ? 'Lưu danh mục' : 'Save List'}
        </button>
      </form>
    </div>
  );
}
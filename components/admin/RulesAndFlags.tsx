'use client';

import React, { useEffect, useState } from 'react';
import { Lang, SysSettings } from '@/lib/types';

interface RulesAndFlagsProps {
  settings: SysSettings;
  lang: Lang;
  onSaveSettings: (next: SysSettings) => Promise<void>;
}

const FLAG_LABELS: { key: string; vi: string; en: string }[] = [
  { key: 'crm', vi: 'CRM / Kinh doanh', en: 'CRM / Sales' },
  { key: 'mes', vi: 'MES / Sản xuất', en: 'MES / Manufacturing' },
  { key: 'wms', vi: 'WMS / Kho bãi', en: 'WMS / Warehouse' },
  { key: 'hrm', vi: 'HRM / Nhân sự', en: 'HRM / Human Resources' },
  { key: 'ai_copilot', vi: 'AI Trợ lý điều hành', en: 'AI Copilot' },
];

export default function RulesAndFlags({
  settings,
  lang,
  onSaveSettings,
}: RulesAndFlagsProps) {
  const [draft, setDraft] = useState<SysSettings>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings(draft);
    } finally {
      setSaving(false);
    }
  };

  const toggleFlag = (key: string) => {
    setDraft((prev) => ({
      ...prev,
      feature_flags: {
        ...prev.feature_flags,
        [key]: !prev.feature_flags?.[key],
      },
    }));
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <h4 className="text-sm font-semibold text-slate-900">
        {lang === 'VI' ? 'Cảnh báo, Webhook & Bật/Tắt Module' : 'Rules, Webhook & Feature Flags'}
      </h4>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            {lang === 'VI' ? 'Cảnh báo trước hạn (ngày)' : 'Overdue warning (days)'}
          </label>
          <input
            type="number"
            min={1}
            value={draft.overdue_warning_days}
            onChange={(e) =>
              setDraft((p) => ({ ...p, overdue_warning_days: Number(e.target.value) || 0 }))
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-slate-900"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            {lang === 'VI' ? 'Ngưỡng duyệt giá trị (VND)' : 'Approval threshold (VND)'}
          </label>
          <input
            type="number"
            min={0}
            value={draft.approval_threshold_vnd}
            onChange={(e) =>
              setDraft((p) => ({ ...p, approval_threshold_vnd: Number(e.target.value) || 0 }))
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-slate-900"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Webhook URL ({lang === 'VI' ? 'tùy chọn' : 'optional'})
          </label>
          <input
            type="url"
            placeholder="https://..."
            value={draft.webhook_url || ''}
            onChange={(e) => setDraft((p) => ({ ...p, webhook_url: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-slate-900"
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-2.5 text-xs font-semibold text-slate-800">
          {lang === 'VI' ? 'Bật / Tắt phân hệ (Feature Flags)' : 'Module Feature Flags'}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {FLAG_LABELS.map((item) => {
            const active = Boolean(draft.feature_flags?.[item.key]);
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleFlag(item.key)}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span>{lang === 'VI' ? item.vi : item.en}</span>
                <span>{active ? 'ON' : 'OFF'}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg border border-slate-900 bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {saving ? '...' : lang === 'VI' ? 'Lưu cấu hình' : 'Save Settings'}
        </button>
      </div>
    </form>
  );
}
'use client';

import React, { useMemo } from 'react';
import { ArRecord, DynamicSchema, Lang } from '@/lib/types';

interface BackupAndTrashProps {
  records: ArRecord[];
  schemas: DynamicSchema[];
  lang: Lang;
  onRestore: (record: ArRecord) => Promise<void>;
  onHardDelete: (record: ArRecord) => Promise<void>;
}

export default function BackupAndTrash({
  records,
  schemas,
  lang,
  onRestore,
  onHardDelete,
}: BackupAndTrashProps) {
  const trashRecords = useMemo(() => records.filter((r) => r.is_deleted), [records]);

  const handleExportJson = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      schemas,
      records,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ar-biz-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-slate-900">
          {lang === 'vi' ? 'Sao lưu JSON & Thùng rác' : 'Backup JSON & Trash'}
        </h4>
        <button
          type="button"
          onClick={handleExportJson}
          className="rounded-lg border border-slate-900 bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
        >
          ↓ {lang === 'vi' ? 'Tải Backup JSON' : 'Export Backup JSON'}
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {trashRecords.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            {lang === 'vi' ? 'Thùng rác đang trống.' : 'Trash is empty.'}
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">{lang === 'vi' ? 'Bảng' : 'Schema'}</th>
                <th className="px-3 py-2">{lang === 'vi' ? 'TH' : 'Brand'}</th>
                <th className="px-3 py-2">{lang === 'vi' ? 'Dữ liệu tóm tắt' : 'Preview'}</th>
                <th className="px-3 py-2 text-right">{lang === 'vi' ? 'Thao tác' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {trashRecords.map((rec) => {
                const preview = Object.values(rec.data || {})
                  .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
                  .slice(0, 3)
                  .join(' • ');
                return (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-600">{rec.schema_key}</td>
                    <td className="px-3 py-2 text-slate-700">{rec.brand_code || '—'}</td>
                    <td className="max-w-[260px] truncate px-3 py-2 text-slate-600">{preview || rec.id}</td>
                    <td className="px-3 py-2 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => onRestore(rec)}
                          className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                        >
                          {lang === 'vi' ? 'Khôi phục' : 'Restore'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onHardDelete(rec)}
                          className="rounded border border-red-200 bg-white px-2 py-0.5 text-[11px] font-medium text-red-600 hover:bg-red-50"
                        >
                          {lang === 'vi' ? 'Xóa hẳn' : 'Purge'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
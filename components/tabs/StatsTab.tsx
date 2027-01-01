'use client';

import React, { useMemo } from 'react';
import { ArRecord, DynamicSchema, Lang } from '@/lib/types';

interface StatsTabProps {
  schemas: DynamicSchema[];
  records: ArRecord[];
  lang: Lang;
}

export default function StatsTab({ schemas, records, lang }: StatsTabProps) {
  const summaryRows = useMemo(() => {
    return schemas.map((sc) => {
      const scRecords = records.filter((r) => r.schema_key === sc.schema_key);
      const activeCount = scRecords.filter((r) => !r.is_deleted).length;
      const deletedCount = scRecords.filter((r) => r.is_deleted).length;
      return {
        key: sc.schema_key,
        group: sc.group_code || 'KHÁC',
        title: lang === 'vi' ? sc.title_vi : sc.title_en || sc.title_vi,
        activeCount,
        deletedCount,
      };
    });
  }, [schemas, records, lang]);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-4 py-3">
        <h3 className="text-sm font-semibold text-slate-900">
          {lang === 'vi' ? 'Thống kê số lượng bản ghi theo bảng' : 'Record Counts by Schema'}
        </h3>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-2.5">{lang === 'vi' ? 'Mã bảng' : 'Schema Key'}</th>
              <th className="px-4 py-2.5">{lang === 'vi' ? 'Nhóm' : 'Group'}</th>
              <th className="px-4 py-2.5">{lang === 'vi' ? 'Tên bảng' : 'Title'}</th>
              <th className="px-4 py-2.5 text-right">{lang === 'vi' ? 'Đang hoạt động' : 'Active'}</th>
              <th className="px-4 py-2.5 text-right">{lang === 'vi' ? 'Thùng rác' : 'Trash'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {summaryRows.map((row) => (
              <tr key={row.key} className="hover:bg-slate-50/70">
                <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600">{row.key}</td>
                <td className="px-4 py-2.5">
                  <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                    {row.group}
                  </span>
                </td>
                <td className="px-4 py-2.5 font-medium text-slate-800">{row.title}</td>
                <td className="px-4 py-2.5 text-right font-semibold text-slate-900">{row.activeCount}</td>
                <td className="px-4 py-2.5 text-right text-slate-500">{row.deletedCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
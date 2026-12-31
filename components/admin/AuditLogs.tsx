'use client';

import React from 'react';
import { Lang, SysLog } from '@/lib/types';

interface AuditLogsProps {
  logs: SysLog[];
  lang: Lang;
}

export default function AuditLogs({ logs, lang }: AuditLogsProps) {
  return (
    <div className="space-y-3">
      <h4 className="text-sm font-semibold text-slate-900">
        {lang === 'VI' ? 'Nhật ký thao tác (sys_logs — chỉ ghi thêm)' : 'Audit Logs (Append-Only)'}
      </h4>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {logs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            {lang === 'VI' ? 'Chưa có nhật ký thao tác nào.' : 'No audit logs yet.'}
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">{lang === 'VI' ? 'Thời gian' : 'Time'}</th>
                <th className="px-3 py-2">{lang === 'VI' ? 'Người thực hiện' : 'Actor'}</th>
                <th className="px-3 py-2">{lang === 'VI' ? 'Hành động' : 'Action'}</th>
                <th className="px-3 py-2">{lang === 'VI' ? 'Bảng' : 'Table'}</th>
                <th className="px-3 py-2">{lang === 'VI' ? 'Mã đối tượng' : 'Target ID'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2 text-[11px] text-slate-500 whitespace-nowrap">
                    {log.created_at ? new Date(log.created_at).toLocaleString('vi-VN') : '—'}
                  </td>
                  <td className="px-3 py-2 font-medium text-slate-800">{log.user_name || '—'}</td>
                  <td className="px-3 py-2">
                    <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-[11px] text-slate-600">{log.target_table}</td>
                  <td className="max-w-[140px] truncate px-3 py-2 font-mono text-[11px] text-slate-500">
                    {log.target_id || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
'use client';

import { Lang, SCHEMAS } from '@/lib/schemas';
import { ArRecord, Profile } from '@/lib/arbiz-utils';

interface DataAccordionProps {
  keys?: string[];
  schema?: any;
  lang: Lang;
  t?: Record<string, any>;
  records: ArRecord[];
  brandFilter?: string;
  profile?: Profile | null;
  openKey?: string;
  setOpenKey?: (k: string) => void;
  searchMap?: Record<string, string>;
  setSearchMap?: (next: Record<string, string>) => void;
  getHeaders?: (key: string) => Array<{ idx: number; label: string; active: boolean }>;
  onAddOrEdit?: (key: string, rec?: ArRecord) => void;
  onAdd?: (schema: any) => void;
  onEdit?: (schema: any, record: any) => void;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  defaultOpen?: boolean;
  onView: (key: string, data: string[]) => void;
  onDelete: (rec: any) => void;
}

export default function DataAccordion({
  keys = [],
  lang,
  t = {},
  records,
  brandFilter,
  profile,
  openKey,
  setOpenKey = () => {},
  searchMap = {},
  setSearchMap = () => {},
  getHeaders = () => [],
  onAddOrEdit = () => {},
  onView,
  onDelete,
}: DataAccordionProps) {
  return (
    <div className="space-y-3">
      {keys.map((key) => {
        const sc = SCHEMAS[key];
        const hdrs = getHeaders(key).filter((h) => h.active);
        const isOpen = openKey === key;
        const q = (searchMap[key] || '').toLowerCase().trim();
        const rows = records.filter(
          (r) =>
            r.schema_key === key &&
            (brandFilter === 'ALL' || sc.brandCol < 0 || r.brand_name === brandFilter) &&
            (!q || r.data.join(' ').toLowerCase().includes(q))
        );

        return (
          <div key={key} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setOpenKey(isOpen ? '' : key)}
                className="flex items-center gap-2 font-bold text-sm text-brand"
              >
                <span>{isOpen ? '▾' : '▸'}</span>
                <span>{sc.title[lang]}</span>
                <span className="px-2 py-0.5 text-[10px] rounded-full bg-brand/10">{rows.length}</span>
              </button>
              <div className="flex items-center gap-2">
                <input
                  value={searchMap[key] || ''}
                  onChange={(e) => setSearchMap({ ...searchMap, [key]: e.target.value })}
                  placeholder={t.search}
                  className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white w-36"
                />
                {profile?.can_create && (
                  <button
                    onClick={() => onAddOrEdit(key)}
                    className="px-2.5 py-1 text-xs font-semibold bg-brand text-white rounded-lg"
                  >
                    {t.addRow}
                  </button>
                )}
              </div>
            </div>

            {isOpen && (
              <div className="overflow-x-auto border-t border-slate-200">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600">
                      {hdrs.map((h) => (
                        <th key={h.idx} className="p-2 border border-slate-200 whitespace-nowrap">
                          {h.label}
                        </th>
                      ))}
                      <th className="p-2 border border-slate-200 text-center whitespace-nowrap">
                        {t.actions}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={hdrs.length + 1} className="p-4 text-center text-slate-400">
                          {t.empty}
                        </td>
                      </tr>
                    ) : (
                      rows.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50">
                          {hdrs.map((h) => (
                            <td
                              key={h.idx}
                              className="p-2 border border-slate-200 whitespace-nowrap max-w-[180px] truncate"
                            >
                              {r.data[h.idx] || ''}
                            </td>
                          ))}
                          <td className="p-2 border border-slate-200 text-center whitespace-nowrap space-x-1">
                            <button
                              onClick={() => onView(key, r.data)}
                              className="px-2 py-0.5 text-[10px] bg-slate-100 border rounded"
                            >
                              {t.view}
                            </button>
                            {profile?.can_edit && (
                              <button
                                onClick={() => onAddOrEdit(key, r)}
                                className="px-2 py-0.5 text-[10px] bg-blue-50 text-brand border border-blue-200 rounded"
                              >
                                {t.edit}
                              </button>
                            )}
                            {profile?.can_delete && (
                              <button
                                onClick={() => onDelete(r)}
                                className="px-2 py-0.5 text-[10px] bg-red-50 text-red-600 border border-red-200 rounded"
                              >
                                {t.del}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
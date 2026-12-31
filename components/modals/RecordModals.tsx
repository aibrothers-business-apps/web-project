'use client';

import { Lang, SCHEMAS } from '@/lib/schemas';

interface RecordModalsProps {
  lang: Lang;
  t: Record<string, any>;
  getHeaders: (key: string) => Array<{ idx: number; label: string; active: boolean }>;
  brandCodes: string[];
  // Modal Thêm / Sửa
  modalOpen: boolean;
  setModalOpen: (v: boolean) => void;
  modalKey: string;
  formVals: string[];
  onUpdateField: (idx: number, val: string) => void;
  onSaveRecord: (e: React.FormEvent) => void;
  // Modal Xem chi tiết
  viewRec: { key: string; data: string[] } | null;
  setViewRec: (v: { key: string; data: string[] } | null) => void;
  // Modal Thêm thương hiệu
  brandModalOpen: boolean;
  setBrandModalOpen: (v: boolean) => void;
  newBrandCode: string;
  setNewBrandCode: (v: string) => void;
  newBrandName: string;
  setNewBrandName: (v: string) => void;
  newBrandKpi: string;
  setNewBrandKpi: (v: string) => void;
  onAddBrand: (e: React.FormEvent) => void;
}

export default function RecordModals({
  lang,
  t,
  getHeaders,
  brandCodes,
  modalOpen,
  setModalOpen,
  modalKey,
  formVals,
  onUpdateField,
  onSaveRecord,
  viewRec,
  setViewRec,
  brandModalOpen,
  setBrandModalOpen,
  newBrandCode,
  setNewBrandCode,
  newBrandName,
  setNewBrandName,
  newBrandKpi,
  setNewBrandKpi,
  onAddBrand,
}: RecordModalsProps) {
  return (
    <>
      {/* Modal Thêm / Sửa dòng */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={onSaveRecord}
            className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl"
          >
            <div className="px-5 py-3.5 bg-[var(--brand-primary)] text-white flex justify-between items-center">
              <h3 className="font-bold text-sm">{SCHEMAS[modalKey].title[lang]}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-lg">
                ×
              </button>
            </div>
            <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
              {getHeaders(modalKey)
                .filter((h) => h.active)
                .map((h) => (
                  <div key={h.idx}>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      {h.label}
                    </label>
                    {h.idx === SCHEMAS[modalKey].brandCol ? (
                      <select
                        value={formVals[h.idx] || ''}
                        onChange={(e) => onUpdateField(h.idx, e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-emerald-300 bg-emerald-50"
                      >
                        {brandCodes.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={formVals[h.idx] || ''}
                        onChange={(e) => onUpdateField(h.idx, e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-emerald-300 bg-emerald-50"
                      />
                    )}
                  </div>
                ))}
            </div>
            <div className="px-5 py-3 border-t flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-xs bg-slate-100 rounded-lg font-semibold"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs bg-[var(--brand-primary)] text-white rounded-lg font-semibold"
              >
                {t.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Xem chi tiết */}
      {viewRec && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-5 py-3.5 bg-[var(--brand-primary)] text-white flex justify-between items-center">
              <h3 className="font-bold text-sm">{SCHEMAS[viewRec.key].title[lang]}</h3>
              <button onClick={() => setViewRec(null)} className="text-lg">
                ×
              </button>
            </div>
            <div className="p-4 overflow-y-auto divide-y divide-slate-100 text-xs">
              {getHeaders(viewRec.key)
                .filter((h) => h.active)
                .map((h) => (
                  <div key={h.idx} className="py-2 flex justify-between gap-3">
                    <span className="text-slate-500 font-semibold">{h.label}</span>
                    <span className="font-medium text-right">{viewRec.data[h.idx] || '—'}</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal Thêm thương hiệu */}
      {brandModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={onAddBrand}
            className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-xl"
          >
            <div className="px-5 py-3.5 bg-[var(--brand-primary)] text-white flex justify-between items-center">
              <h3 className="font-bold text-sm">{t.addBrand}</h3>
              <button type="button" onClick={() => setBrandModalOpen(false)} className="text-lg">
                ×
              </button>
            </div>
            <div className="p-5 space-y-3">
              <input
                required
                placeholder="AD-TECHNO, TUONG-LAI..."
                value={newBrandCode}
                onChange={(e) => setNewBrandCode(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-emerald-50 font-bold uppercase"
              />
              <input
                placeholder={t.brandName}
                value={newBrandName}
                onChange={(e) => setNewBrandName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-emerald-50"
              />
              <input
                type="number"
                placeholder={t.kpiMonth}
                value={newBrandKpi}
                onChange={(e) => setNewBrandKpi(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-emerald-50"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBrandModalOpen(false)}
                  className="px-4 py-2 text-xs bg-slate-100 rounded-lg"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs bg-emerald-600 text-white rounded-lg font-bold"
                >
                  {t.save}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
'use client';

import React, { useState } from 'react';
import { DynamicField, DynamicSchema, Lang } from '@/lib/types';

interface SchemaBuilderProps {
  schemas: DynamicSchema[];
  lang: Lang;
  onSaveSchema: (schema: DynamicSchema) => Promise<void>;
}

export default function SchemaBuilder({
  schemas,
  lang,
  onSaveSchema,
}: SchemaBuilderProps) {
  const [selectedKey, setSelectedKey] = useState(schemas[0]?.schema_key || '');
  const [newField, setNewField] = useState<DynamicField>({
    key: '',
    label_vi: '',
    label_en: '',
    type: 'text',
    required: false,
  });
  const [saving, setSaving] = useState(false);

  const activeSchema = schemas.find((s) => s.schema_key === selectedKey) || schemas[0];

  const handleAddField = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchema || !newField.key.trim() || !newField.label_vi.trim()) return;

    const cleanKey = newField.key.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    const updated: DynamicSchema = {
      ...activeSchema,
      fields: [
        ...(activeSchema.fields || []),
        {
          ...newField,
          key: cleanKey,
          label_en: newField.label_en.trim() || newField.label_vi.trim(),
        },
      ],
    };

    setSaving(true);
    try {
      await onSaveSchema(updated);
      setNewField({ key: '', label_vi: '', label_en: '', type: 'text', required: false });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleHidden = async (fieldKey: string) => {
    if (!activeSchema) return;
    const updated: DynamicSchema = {
      ...activeSchema,
      fields: (activeSchema.fields || []).map((f) =>
        f.key === fieldKey ? { ...f, hidden: !f.hidden } : f
      ),
    };
    setSaving(true);
    try {
      await onSaveSchema(updated);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-slate-900">
          {lang === 'vi' ? 'Cấu trúc cột động (sys_schemas)' : 'Dynamic Schema Builder'}
        </h4>
        <select
          value={activeSchema?.schema_key || ''}
          onChange={(e) => setSelectedKey(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium outline-none focus:border-slate-900"
        >
          {schemas.map((s) => (
            <option key={s.schema_key} value={s.schema_key}>
              {s.schema_key} — {lang === 'vi' ? s.title_vi : s.title_en || s.title_vi}
            </option>
          ))}
        </select>
      </div>

      {/* Danh sách cột hiện tại */}
      {activeSchema && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Key</th>
                <th className="px-3 py-2">{lang === 'vi' ? 'Tên VI' : 'Label VI'}</th>
                <th className="px-3 py-2">{lang === 'vi' ? 'Kiểu' : 'Type'}</th>
                <th className="px-3 py-2">{lang === 'vi' ? 'Bắt buộc' : 'Required'}</th>
                <th className="px-3 py-2 text-right">{lang === 'vi' ? 'Hiển thị' : 'Visible'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(activeSchema.fields || []).map((f) => (
                <tr key={f.key} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2 font-mono text-[11px] text-slate-600">{f.key}</td>
                  <td className="px-3 py-2 font-medium text-slate-800">{f.label_vi}</td>
                  <td className="px-3 py-2 text-slate-600">{f.type}</td>
                  <td className="px-3 py-2">{f.required ? 'Có' : 'Không'}</td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleToggleHidden(f.key)}
                      className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                        f.hidden
                          ? 'border-slate-200 bg-slate-100 text-slate-500'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {f.hidden ? (lang === 'vi' ? 'Đang ẩn' : 'Hidden') : lang === 'vi' ? 'Đang hiện' : 'Shown'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Thêm cột mới */}
      <form
        onSubmit={handleAddField}
        className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-5"
      >
        <input
          type="text"
          placeholder="Mã cột (vd: ghi_chu)"
          value={newField.key}
          onChange={(e) => setNewField((p) => ({ ...p, key: e.target.value }))}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-slate-900"
          required
        />
        <input
          type="text"
          placeholder="Tên tiếng Việt"
          value={newField.label_vi}
          onChange={(e) => setNewField((p) => ({ ...p, label_vi: e.target.value }))}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-slate-900"
          required
        />
        <input
          type="text"
          placeholder="Tên tiếng Anh"
          value={newField.label_en}
          onChange={(e) => setNewField((p) => ({ ...p, label_en: e.target.value }))}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-slate-900"
        />
        <select
          value={newField.type}
          onChange={(e) =>
            setNewField((p) => ({ ...p, type: e.target.value as DynamicField['type'] }))
          }
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-slate-900"
        >
          <option value="text">Chữ (text)</option>
          <option value="number">Số (number)</option>
          <option value="currency">Tiền tệ (currency)</option>
          <option value="date">Ngày (date)</option>
          <option value="select">Chọn (select)</option>
          <option value="textarea">Đoạn văn (textarea)</option>
        </select>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg border border-slate-900 bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          + {lang === 'vi' ? 'Thêm cột' : 'Add Field'}
        </button>
      </form>
    </div>
  );
}
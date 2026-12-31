'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Lang, SCHEMAS } from '@/lib/schemas';

export type DynamicField = {
  label: string;
  type: 'text' | 'number' | 'date' | 'select';
  active: boolean;
  options?: string[];
};

export type DynamicSchema = {
  schema_key: string;
  group_code: string;
  title_vi: string;
  title_en: string;
  brand_col: number;
  fields: DynamicField[];
  is_active: boolean;
  sort_order: number;
};

type Props = {
  lang: Lang;
  companyId: string | null;
  schemas: DynamicSchema[];
  profiles: any[];
  onRefresh: () => void;
};

export default function AdminBuilder({ lang, companyId, schemas, profiles, onRefresh }: Props) {
  const [subTab, setSubTab] = useState<'schema' | 'dropdowns' | 'users' | 'rules' | 'backup'>('schema');
  const [selectedKey, setSelectedKey] = useState<string>(schemas[0]?.schema_key || 'OEM_A');
  const [newColLabel, setNewColLabel] = useState('');
  const [newColType, setNewColType] = useState<'text' | 'number' | 'date' | 'select'>('text');
  const [newColOptions, setNewColOptions] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  // Dropdown master lists
  const [ddKey, setDdKey] = useState('');
  const [ddName, setDdName] = useState('');
  const [ddOpts, setDdOpts] = useState('');
  const [dropdowns, setDropdowns] = useState<any[]>([]);

  // Rules & Feature Flags
  const [warnDays, setWarnDays] = useState(7);
  const [approveLimit, setApproveLimit] = useState(100000000);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [flags, setFlags] = useState({ crm: true, mes: false, wms: false, hrm: false, ai_copilot: false });

  // Trash (Soft-deleted records)
  const [trash, setTrash] = useState<any[]>([]);

  const currentSchema = schemas.find((s) => s.schema_key === selectedKey);

  async function loadDropdowns() {
    if (!companyId) return;
    const { data } = await supabase.from('sys_dropdowns').select('*').eq('company_id', companyId).order('list_name');
    setDropdowns(data || []);
  }

  async function loadTrash() {
    if (!companyId) return;
    const { data } = await supabase
      .from('ar_records')
      .select('*')
      .eq('company_id', companyId)
      .eq('is_deleted', true)
      .order('deleted_at', { ascending: false })
      .limit(50);
    setTrash(data || []);
  }

  async function seedAllSchemas() {
    setSaving(true);
    setMsg('');
    const rows = Object.entries(SCHEMAS).map(([key, sc], idx) => ({
      schema_key: key,
      group_code: key.startsWith('OEM_') ? 'OEM' : key.startsWith('PT_') ? 'PT' : 'KH',
      title_vi: sc.title.vi,
      title_en: sc.title.en,
      brand_col: sc.brandCol,
      fields: sc.headers.map((h) => ({ label: h, type: 'text', active: true })),
      is_active: true,
      sort_order: idx + 1,
    }));
    const { error } = await supabase.from('sys_schemas').upsert(rows);
    setSaving(false);
    if (error) setMsg(error.message);
    else {
      setMsg(lang === 'vi' ? 'Đã đồng bộ 22 bảng chuẩn lên Supabase!' : 'Synced 22 schemas to Supabase!');
      onRefresh();
    }
  }

  async function snapshotSchema(schema: DynamicSchema, note: string) {
    await supabase.from('sys_schema_versions').insert({
      schema_key: schema.schema_key,
      version_note: note,
      fields: schema.fields,
    });
  }

  async function addField() {
    if (!currentSchema || !newColLabel.trim()) return;
    setSaving(true);
    await snapshotSchema(currentSchema, `Before adding: ${newColLabel.trim()}`);
    const updatedFields: DynamicField[] = [
      ...currentSchema.fields,
      {
        label: newColLabel.trim(),
        type: newColType,
        active: true,
        options: newColType === 'select' ? newColOptions.split(',').map((s) => s.trim()).filter(Boolean) : [],
      },
    ];
    await supabase
      .from('sys_schemas')
      .update({ fields: updatedFields, updated_at: new Date().toISOString() })
      .eq('schema_key', currentSchema.schema_key);
    setNewColLabel('');
    setNewColOptions('');
    setSaving(false);
    setMsg(lang === 'vi' ? 'Đã thêm cột mới và lưu phiên bản cũ!' : 'Added column & saved version snapshot!');
    onRefresh();
  }

  async function toggleFieldActive(idx: number) {
    if (!currentSchema) return;
    await snapshotSchema(currentSchema, `Before toggling field #${idx + 1}`);
    const updated = currentSchema.fields.map((f, i) => (i === idx ? { ...f, active: !f.active } : f));
    await supabase
      .from('sys_schemas')
      .update({ fields: updated, updated_at: new Date().toISOString() })
      .eq('schema_key', currentSchema.schema_key);
    onRefresh();
  }

  async function renameField(idx: number, nextLabel: string) {
    if (!currentSchema || !nextLabel.trim()) return;
    const updated = currentSchema.fields.map((f, i) => (i === idx ? { ...f, label: nextLabel.trim() } : f));
    await supabase
      .from('sys_schemas')
      .update({ fields: updated, updated_at: new Date().toISOString() })
      .eq('schema_key', currentSchema.schema_key);
    onRefresh();
  }

  async function saveDropdown() {
    if (!companyId || !ddKey.trim() || !ddName.trim()) return;
    setSaving(true);
    const opts = ddOpts.split(',').map((s) => s.trim()).filter(Boolean);
    await supabase.from('sys_dropdowns').insert({
      company_id: companyId,
      list_key: ddKey.trim().toUpperCase(),
      list_name: ddName.trim(),
      options: opts,
    });
    setDdKey('');
    setDdName('');
    setDdOpts('');
    setSaving(false);
    setMsg(lang === 'vi' ? 'Đã lưu danh mục Dropdown!' : 'Saved dropdown list!');
    loadDropdowns();
  }

  async function updateUserPerm(userId: string, patch: Record<string, any>) {
    await supabase.from('profiles').update(patch).eq('id', userId);
    onRefresh();
  }

  async function saveSettings() {
    if (!companyId) return;
    setSaving(true);
    await supabase.from('sys_settings').upsert({
      company_id: companyId,
      overdue_warning_days: warnDays,
      approval_threshold_vnd: approveLimit,
      webhook_url: webhookUrl.trim(),
      feature_flags: flags,
      updated_at: new Date().toISOString(),
    });
    setSaving(false);
    setMsg(lang === 'vi' ? 'Đã lưu cấu hình hệ thống!' : 'Saved system settings!');
  }

  async function exportBackupJson() {
    if (!companyId) return;
    setSaving(true);
    const [recRes, brandRes, schemaRes] = await Promise.all([
      supabase.from('ar_records').select('*').eq('company_id', companyId),
      supabase.from('sys_brands').select('*').eq('company_id', companyId),
      supabase.from('sys_schemas').select('*'),
    ]);
    const payload = {
      exported_at: new Date().toISOString(),
      schemas: schemaRes.data || [],
      brands: brandRes.data || [],
      records: recRes.data || [],
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ar-biz-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSaving(false);
    setMsg(lang === 'vi' ? 'Đã tải file sao lưu JSON!' : 'Downloaded JSON backup!');
  }

  async function restoreRecord(id: string) {
    await supabase.from('ar_records').update({ is_deleted: false, deleted_at: null }).eq('id', id);
    loadTrash();
    onRefresh();
  }

  const pillBtn = (active: boolean) =>
    `px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
      active
        ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]'
        : 'bg-white text-slate-700 border-slate-300 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]'
    }`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3.5 rounded-xl border border-slate-200">
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setSubTab('schema')} className={pillBtn(subTab === 'schema')}>
            {lang === 'vi' ? 'Cấu trúc cột động' : 'Schema Builder'}
          </button>
          <button
            onClick={() => {
              setSubTab('dropdowns');
              loadDropdowns();
            }}
            className={pillBtn(subTab === 'dropdowns')}
          >
            {lang === 'vi' ? 'Danh mục Dropdown' : 'Dropdowns'}
          </button>
          <button onClick={() => setSubTab('users')} className={pillBtn(subTab === 'users')}>
            {lang === 'vi' ? 'Phân quyền' : 'Users & Roles'}
          </button>
          <button onClick={() => setSubTab('rules')} className={pillBtn(subTab === 'rules')}>
            {lang === 'vi' ? 'Cảnh báo & Module' : 'Rules & Flags'}
          </button>
          <button
            onClick={() => {
              setSubTab('backup');
              loadTrash();
            }}
            className={pillBtn(subTab === 'backup')}
          >
            {lang === 'vi' ? 'Sao lưu & Thùng rác' : 'Backup & Trash'}
          </button>
        </div>
        {schemas.length === 0 && (
          <button
            onClick={seedAllSchemas}
            disabled={saving}
            className="px-3 py-1.5 text-xs font-bold bg-emerald-600 text-white rounded-lg"
          >
            {lang === 'vi' ? 'Nạp 22 bảng gốc lên Supabase' : 'Seed 22 Schemas'}
          </button>
        )}
      </div>

      {msg && (
        <div className="px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
          {msg}
        </div>
      )}

      {/* 1. SCHEMA BUILDER */}
      {subTab === 'schema' && (
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-bold text-[var(--brand-primary)]">
              {lang === 'vi' ? 'Chọn bảng:' : 'Table:'}
            </label>
            <select
              value={selectedKey}
              onChange={(e) => setSelectedKey(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-semibold"
            >
              {schemas.map((s) => (
                <option key={s.schema_key} value={s.schema_key}>
                  {s.schema_key} — {lang === 'vi' ? s.title_vi : s.title_en}
                </option>
              ))}
            </select>
          </div>

          {currentSchema ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-emerald-50/70 p-3 rounded-xl border border-emerald-200">
                <input
                  value={newColLabel}
                  onChange={(e) => setNewColLabel(e.target.value)}
                  placeholder={lang === 'vi' ? 'Tên cột mới...' : 'New column label...'}
                  className="px-2.5 py-1.5 text-xs border border-emerald-300 rounded-lg bg-white"
                />
                <select
                  value={newColType}
                  onChange={(e) => setNewColType(e.target.value as any)}
                  className="px-2.5 py-1.5 text-xs border border-emerald-300 rounded-lg bg-white"
                >
                  <option value="text">Text / Chữ</option>
                  <option value="number">Number / Số</option>
                  <option value="date">Date / Ngày</option>
                  <option value="select">Dropdown / Chọn nhanh</option>
                </select>
                <input
                  value={newColOptions}
                  onChange={(e) => setNewColOptions(e.target.value)}
                  disabled={newColType !== 'select'}
                  placeholder="Tùy chọn cách bởi dấu phẩy (,)"
                  className="px-2.5 py-1.5 text-xs border border-emerald-300 rounded-lg bg-white disabled:bg-slate-100"
                />
                <button
                  onClick={addField}
                  disabled={saving}
                  className="px-3 py-1.5 text-xs font-bold bg-[var(--brand-primary)] text-white rounded-lg"
                >
                  {lang === 'vi' ? '+ Thêm cột' : '+ Add Column'}
                </button>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-600">
                    <tr>
                      <th className="p-2">#</th>
                      <th className="p-2">{lang === 'vi' ? 'Tên cột' : 'Column Label'}</th>
                      <th className="p-2">{lang === 'vi' ? 'Kiểu' : 'Type'}</th>
                      <th className="p-2 text-center">{lang === 'vi' ? 'Hiển thị' : 'Visible'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentSchema.fields.map((f, idx) => (
                      <tr key={idx} className={`border-t border-slate-100 ${!f.active ? 'opacity-50 bg-slate-50' : ''}`}>
                        <td className="p-2 text-slate-400">{idx + 1}</td>
                        <td className="p-2">
                          <input
                            defaultValue={f.label}
                            onBlur={(e) => {
                              if (e.target.value !== f.label) renameField(idx, e.target.value);
                            }}
                            className="w-full px-2 py-1 border border-transparent hover:border-slate-300 focus:border-[var(--brand-primary)] rounded bg-transparent font-medium"
                          />
                        </td>
                        <td className="p-2 uppercase text-[10px] font-bold text-slate-500">{f.type}</td>
                        <td className="p-2 text-center">
                          <button
                            onClick={() => toggleFieldActive(idx)}
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              f.active
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border-slate-300'
                            }`}
                          >
                            {f.active ? (lang === 'vi' ? 'Đang hiện' : 'Shown') : (lang === 'vi' ? 'Đã ẩn' : 'Hidden')}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="p-6 text-center text-xs text-slate-500">
              {lang === 'vi'
                ? 'Chưa có dữ liệu trong sys_schemas. Bấm "Nạp 22 bảng gốc lên Supabase" ở trên.'
                : 'No schemas yet. Click "Seed 22 Schemas" above.'}
            </div>
          )}
        </div>
      )}

      {/* 2. MASTER DROPDOWNS */}
      {subTab === 'dropdowns' && (
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <input value={ddKey} onChange={(e) => setDdKey(e.target.value)} placeholder="Mã (VD: MATERIAL)" className="px-2.5 py-1.5 border rounded-lg bg-white uppercase font-semibold" />
            <input value={ddName} onChange={(e) => setDdName(e.target.value)} placeholder="Tên danh mục" className="px-2.5 py-1.5 border rounded-lg bg-white" />
            <input value={ddOpts} onChange={(e) => setDdOpts(e.target.value)} placeholder="Giá trị cách bởi dấu phẩy (,)" className="px-2.5 py-1.5 border rounded-lg bg-white" />
            <button onClick={saveDropdown} disabled={saving} className="px-3 py-1.5 font-bold bg-[var(--brand-primary)] text-white rounded-lg">
              {lang === 'vi' ? '+ Thêm danh mục' : '+ Add List'}
            </button>
          </div>
          <div className="space-y-2">
            {dropdowns.length === 0 ? (
              <div className="text-slate-400 p-4 text-center">{lang === 'vi' ? 'Chưa có danh mục nào.' : 'No dropdown lists yet.'}</div>
            ) : (
              dropdowns.map((d) => (
                <div key={d.id} className="p-3 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-[var(--brand-primary)]">{d.list_key}</span> — {d.list_name}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(d.options || []).map((o: string) => (
                      <span key={o} className="px-2 py-0.5 bg-slate-100 rounded border border-slate-200 text-[11px]">{o}</span>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 3. USERS & ROLES */}
      {subTab === 'users' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="p-2.5">{lang === 'vi' ? 'Tên' : 'Name'}</th>
                <th className="p-2.5">{lang === 'vi' ? 'Vai trò' : 'Role'}</th>
                <th className="p-2.5 text-center">{lang === 'vi' ? 'Nhập' : 'Create'}</th>
                <th className="p-2.5 text-center">{lang === 'vi' ? 'Sửa' : 'Edit'}</th>
                <th className="p-2.5 text-center">{lang === 'vi' ? 'Xóa' : 'Delete'}</th>
                <th className="p-2.5">{lang === 'vi' ? 'Phạm vi TH' : 'Brand Scope'}</th>
              </tr>
            </thead>
            <tbody>
              {profiles.map((p) => (
                <tr key={p.id} className="border-t border-slate-100">
                  <td className="p-2.5 font-bold text-[var(--brand-primary)]">{p.full_name || p.id.slice(0, 8)}</td>
                  <td className="p-2.5">
                    <select value={p.role} onChange={(e) => updateUserPerm(p.id, { role: e.target.value })} className="px-2 py-1 border border-slate-300 rounded text-xs font-semibold">
                      <option value="ADMIN">ADMIN</option>
                      <option value="MANAGER">MANAGER</option>
                      <option value="STAFF">STAFF</option>
                      <option value="PARTNER">PARTNER</option>
                    </select>
                  </td>
                  <td className="p-2.5 text-center"><input type="checkbox" checked={!!p.can_create} onChange={(e) => updateUserPerm(p.id, { can_create: e.target.checked })} /></td>
                  <td className="p-2.5 text-center"><input type="checkbox" checked={!!p.can_edit} onChange={(e) => updateUserPerm(p.id, { can_edit: e.target.checked })} /></td>
                  <td className="p-2.5 text-center"><input type="checkbox" checked={!!p.can_delete} onChange={(e) => updateUserPerm(p.id, { can_delete: e.target.checked })} /></td>
                  <td className="p-2.5">
                    <input
                      defaultValue={p.brand_scope || 'ALL'}
                      onBlur={(e) => updateUserPerm(p.id, { brand_scope: e.target.value.trim().toUpperCase() || 'ALL' })}
                      className="px-2 py-1 border border-slate-300 rounded text-xs w-28"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 4. RULES, WEBHOOK & FEATURE FLAGS */}
      {subTab === 'rules' && (
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">{lang === 'vi' ? 'Cảnh báo sắp đến hạn trước (ngày)' : 'Upcoming Due Warning (days)'}</label>
              <input type="number" value={warnDays} onChange={(e) => setWarnDays(Number(e.target.value) || 7)} className="w-full px-3 py-1.5 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">{lang === 'vi' ? 'Ngưỡng cần Admin duyệt (VND)' : 'Approval Threshold (VND)'}</label>
              <input type="number" value={approveLimit} onChange={(e) => setApproveLimit(Number(e.target.value) || 0)} className="w-full px-3 py-1.5 border border-slate-300 rounded-lg" />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Webhook URL (Telegram / Zalo / Make / n8n)</label>
            <input value={webhookUrl} onChange={(e) => setWebhookUrl(e.target.value)} placeholder="https://..." className="w-full px-3 py-1.5 border border-slate-300 rounded-lg" />
          </div>

          <div>
            <div className="font-semibold text-slate-700 mb-2">{lang === 'vi' ? 'Bật / Tắt phân hệ mở rộng (Feature Flags)' : 'Module Feature Flags'}</div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(flags).map(([k, v]) => (
                <button
                  key={k}
                  onClick={() => setFlags({ ...flags, [k]: !v })}
                  className={`px-3 py-1.5 rounded-lg border font-bold uppercase text-[11px] ${v ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]' : 'bg-white text-slate-500 border-slate-300'}`}
                >
                  {k}: {v ? 'ON' : 'OFF'}
                </button>
              ))}
            </div>
          </div>

          <button onClick={saveSettings} disabled={saving} className="px-4 py-2 bg-[var(--brand-primary)] text-white font-bold rounded-lg">
            {lang === 'vi' ? 'Lưu cấu hình hệ thống' : 'Save Settings'}
          </button>
        </div>
      )}

      {/* 5. BACKUP & TRASH */}
      {subTab === 'backup' && (
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <div className="font-bold text-[var(--brand-primary)]">{lang === 'vi' ? 'Sao lưu toàn bộ dữ liệu' : 'Full Data Backup'}</div>
              <div className="text-slate-500">{lang === 'vi' ? 'Tải file JSON chứa schemas, brands và toàn bộ bản ghi.' : 'Download JSON snapshot of schemas, brands and records.'}</div>
            </div>
            <button onClick={exportBackupJson} disabled={saving} className="px-3.5 py-2 bg-emerald-600 text-white font-bold rounded-lg">
              {lang === 'vi' ? 'Tải Backup JSON' : 'Export JSON'}
            </button>
          </div>

          <div>
            <div className="font-bold text-[var(--brand-primary)] mb-2">{lang === 'vi' ? 'Thùng rác (Khôi phục dòng đã xóa)' : 'Trash (Restore Deleted Records)'}</div>
            {trash.length === 0 ? (
              <div className="text-slate-400 p-4 text-center">{lang === 'vi' ? 'Thùng rác đang trống.' : 'Trash is empty.'}</div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left">
                  <thead className="bg-slate-100 text-slate-600">
                    <tr><th className="p-2">Table</th><th className="p-2">Code / Name</th><th className="p-2 text-right">Action</th></tr>
                  </thead>
                  <tbody>
                    {trash.map((r) => (
                      <tr key={r.id} className="border-t border-slate-100">
                        <td className="p-2 font-mono">{r.schema_key}</td>
                        <td className="p-2">{(r.data || [])[0] || '—'}</td>
                        <td className="p-2 text-right">
                          <button onClick={() => restoreRecord(r.id)} className="px-2.5 py-1 bg-blue-50 text-[var(--brand-primary)] border border-blue-200 rounded font-semibold">
                            {lang === 'vi' ? 'Khôi phục' : 'Restore'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
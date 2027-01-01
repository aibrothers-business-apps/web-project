'use client';

import React, { useState } from 'react';
import { Brand, Lang, Profile, UserRole } from '@/lib/types';

interface UserManagerProps {
  profiles: Profile[];
  brands: Brand[];
  lang: Lang;
  onUpdateProfile: (profileId: string, patch: Partial<Profile>) => Promise<void>;
}

export default function UserManager({
  profiles,
  brands,
  lang,
  onUpdateProfile,
}: UserManagerProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const update = async (id: string, patch: Partial<Profile>) => {
    setBusyId(id);
    try {
      await onUpdateProfile(id, patch);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-semibold text-slate-900">
        {lang === 'vi' ? 'Phân quyền người dùng (profiles)' : 'User & Role Management'}
      </h4>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2.5">{lang === 'vi' ? 'Người dùng' : 'User'}</th>
              <th className="px-3 py-2.5">{lang === 'vi' ? 'Vai trò' : 'Role'}</th>
              <th className="px-3 py-2.5">{lang === 'vi' ? 'Phạm vi TH' : 'Brand Scope'}</th>
              <th className="px-3 py-2.5 text-center">{lang === 'vi' ? 'Thêm' : 'Create'}</th>
              <th className="px-3 py-2.5 text-center">{lang === 'vi' ? 'Sửa' : 'Edit'}</th>
              <th className="px-3 py-2.5 text-center">{lang === 'vi' ? 'Xóa' : 'Delete'}</th>
              <th className="px-3 py-2.5 text-center">{lang === 'vi' ? 'Hoạt động' : 'Active'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {profiles.map((p) => {
              const disabled = busyId === p.id;
              return (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5">
                    <div className="font-medium text-slate-900">
                      {p.full_name || '—'}
                    </div>
                    <div className="text-[11px] text-slate-500">{p.email || p.id.slice(0, 8)}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <select
                      disabled={disabled}
                      value={String(p.role || 'PARTNER').toUpperCase()}
                      onChange={(e) => update(p.id, { role: e.target.value as UserRole })}
                      className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] outline-none"
                    >
                      <option value="ADMIN">ADMIN</option>
                      <option value="MANAGER">MANAGER</option>
                      <option value="STAFF">STAFF</option>
                      <option value="PARTNER">PARTNER</option>
                    </select>
                  </td>
                  <td className="px-3 py-2.5">
                    <select
                      disabled={disabled}
                      value={p.brand_scope || 'ALL'}
                      onChange={(e) => update(p.id, { brand_scope: e.target.value })}
                      className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] outline-none"
                    >
                      <option value="ALL">ALL</option>
                      {brands.map((b) => (
                        <option key={b.id} value={b.code}>
                          {b.code}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <input
                      type="checkbox"
                      disabled={disabled}
                      checked={Boolean(p.can_create)}
                      onChange={(e) => update(p.id, { can_create: e.target.checked })}
                    />
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <input
                      type="checkbox"
                      disabled={disabled}
                      checked={Boolean(p.can_edit)}
                      onChange={(e) => update(p.id, { can_edit: e.target.checked })}
                    />
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <input
                      type="checkbox"
                      disabled={disabled}
                      checked={Boolean(p.can_delete)}
                      onChange={(e) => update(p.id, { can_delete: e.target.checked })}
                    />
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <input
                      type="checkbox"
                      disabled={disabled}
                      checked={p.is_active !== false}
                      onChange={(e) => update(p.id, { is_active: e.target.checked })}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
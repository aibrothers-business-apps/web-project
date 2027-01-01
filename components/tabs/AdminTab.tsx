'use client';

import React, { useState } from 'react';
import {
  ArRecord,
  Brand,
  DynamicSchema,
  Lang,
  Profile,
  SysDropdown,
  SysLog,
  SysSettings,
} from '@/lib/types';
import SchemaBuilder from '@/components/admin/SchemaBuilder';
import DropdownManager from '@/components/admin/DropdownManager';
import UserManager from '@/components/admin/UserManager';
import RulesAndFlags from '@/components/admin/RulesAndFlags';
import BackupAndTrash from '@/components/admin/BackupAndTrash';
import AuditLogs from '@/components/admin/AuditLogs';

type AdminSubTab = 'schemas' | 'dropdowns' | 'users' | 'rules' | 'backup' | 'logs';

interface AdminTabProps {
  lang: Lang;
  schemas: DynamicSchema[];
  dropdowns: SysDropdown[];
  profiles: Profile[];
  brands: Brand[];
  settings: SysSettings;
  records: ArRecord[];
  logs: SysLog[];
  onSaveSchema: (schema: DynamicSchema) => Promise<void>;
  onSaveDropdown: (payload: { list_key: string; list_name: string; options: string[] }) => Promise<void>;
  onUpdateProfile: (profileId: string, patch: Partial<Profile>) => Promise<void>;
  onSaveSettings: (next: SysSettings) => Promise<void>;
  onRestoreRecord: (record: ArRecord) => Promise<void>;
  onHardDeleteRecord: (record: ArRecord) => Promise<void>;
}

const SUB_TABS: { key: AdminSubTab; vi: string; en: string }[] = [
  { key: 'schemas', vi: 'Cột động', en: 'Schemas' },
  { key: 'dropdowns', vi: 'Danh mục', en: 'Dropdowns' },
  { key: 'users', vi: 'Phân quyền', en: 'Users' },
  { key: 'rules', vi: 'Cảnh báo & Flags', en: 'Rules & Flags' },
  { key: 'backup', vi: 'Backup & Thùng rác', en: 'Backup & Trash' },
  { key: 'logs', vi: 'Nhật ký sys_logs', en: 'Audit Logs' },
];

export default function AdminTab({
  lang,
  schemas,
  dropdowns,
  profiles,
  brands,
  settings,
  records,
  logs,
  onSaveSchema,
  onSaveDropdown,
  onUpdateProfile,
  onSaveSettings,
  onRestoreRecord,
  onHardDeleteRecord,
}: AdminTabProps) {
  const [subTab, setSubTab] = useState<AdminSubTab>('schemas');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {SUB_TABS.map((t) => {
          const active = subTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setSubTab(t.key)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {lang === 'vi' ? t.vi : t.en}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        {subTab === 'schemas' && (
          <SchemaBuilder schemas={schemas} lang={lang} onSaveSchema={onSaveSchema} />
        )}
        {subTab === 'dropdowns' && (
          <DropdownManager dropdowns={dropdowns} lang={lang} onSaveDropdown={onSaveDropdown} />
        )}
        {subTab === 'users' && (
          <UserManager profiles={profiles} brands={brands} lang={lang} onUpdateProfile={onUpdateProfile} />
        )}
        {subTab === 'rules' && (
          <RulesAndFlags settings={settings} lang={lang} onSaveSettings={onSaveSettings} />
        )}
        {subTab === 'backup' && (
          <BackupAndTrash
            records={records}
            schemas={schemas}
            lang={lang}
            onRestore={onRestoreRecord}
            onHardDelete={onHardDeleteRecord}
          />
        )}
        {subTab === 'logs' && <AuditLogs logs={logs} lang={lang} />}
      </div>
    </div>
  );
}
'use client';

import React, { useMemo } from 'react';
import { ArRecord, DynamicSchema, Lang } from '@/lib/types';
import DataAccordion from '@/components/shared/DataAccordion';

interface PlanTabProps {
  schemas: DynamicSchema[];
  records: ArRecord[];
  lang: Lang;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onAdd: (schema: DynamicSchema) => void;
  onView: (schema: DynamicSchema, record: ArRecord) => void;
  onEdit: (schema: DynamicSchema, record: ArRecord) => void;
  onDelete: (schema: DynamicSchema, record: ArRecord) => void;
}

export default function PlanTab({
  schemas,
  records,
  lang,
  canCreate,
  canEdit,
  canDelete,
  onAdd,
  onView,
  onEdit,
  onDelete,
}: PlanTabProps) {
  const planSchemas = useMemo(
    () =>
      schemas.filter(
        (s) => s.group_code === 'KH' || s.schema_key.startsWith('KH_')
      ),
    [schemas]
  );

  if (planSchemas.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        {lang === 'VI'
          ? 'Chưa có bảng dữ liệu Kế hoạch & Tài chính (KH_).'
          : 'No Plan & Finance schemas found.'}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {planSchemas.map((schema, idx) => (
        <DataAccordion
          key={schema.schema_key}
          schema={schema}
          records={records.filter(
            (r) => !r.is_deleted && r.schema_key === schema.schema_key
          )}
          lang={lang}
          canCreate={canCreate}
          canEdit={canEdit}
          canDelete={canDelete}
          defaultOpen={idx === 0}
          onAdd={onAdd}
          onView={onView}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
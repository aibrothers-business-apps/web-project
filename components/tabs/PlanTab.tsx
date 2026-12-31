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

  const accordionLang = lang.toLowerCase() === 'vi' ? 'vi' : 'en';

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
      {planSchemas.map((schema, idx) => {
        const schemaRecords = records
          .filter((r) => !r.is_deleted && r.schema_key === schema.schema_key)
          .map((r) => ({
            ...r,
            brand_name: (r as { brand_name?: string }).brand_name ?? '',
          }));

        return (
          <DataAccordion
            key={schema.schema_key}
            schema={schema}
            records={schemaRecords as any}
            lang={accordionLang as any}
            canCreate={canCreate}
            canEdit={canEdit}
            canDelete={canDelete}
            defaultOpen={idx === 0}
            onAdd={onAdd}
            onView={(key: string, data: string[]) => {
              const found = schemaRecords.find(
                (r) =>
                  r.schema_key === key &&
                  JSON.stringify((r as any).data) === JSON.stringify(data)
              );
              onView(schema, (found ?? schemaRecords[0]) as ArRecord);
            }}
            onEdit={onEdit}
            onDelete={(rec: any) => onDelete(schema, rec as ArRecord)}
          />
        );
      })}
    </div>
  );
}
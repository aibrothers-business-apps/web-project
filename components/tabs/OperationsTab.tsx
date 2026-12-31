'use client';

import React, { useMemo } from 'react';
import { ArRecord, DynamicSchema, Lang } from '@/lib/types';
import DataAccordion from '@/components/shared/DataAccordion';

interface OperationsTabProps {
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

export default function OperationsTab({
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
}: OperationsTabProps) {
  const opSchemas = useMemo(
    () =>
      schemas.filter(
        (s) => s.group_code === 'OEM' || s.group_code === 'PT' || !s.group_code
      ),
    [schemas]
  );

  const accordionLang = lang.toLowerCase() === 'vi' ? 'vi' : 'en';

  if (opSchemas.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        {lang === 'VI'
          ? 'Chưa có bảng dữ liệu Hoạt động kinh doanh (OEM / Phụ tùng).'
          : 'No Business Operations schemas found.'}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {opSchemas.map((schema, idx) => {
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
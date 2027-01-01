export type Lang = 'vi' | 'en';

export type UserRole = 'ADMIN' | 'MANAGER' | 'STAFF' | 'PARTNER';

export type TabKey = 'overview' | 'operations' | 'plan' | 'stats' | 'admin';

export interface Profile {
  id: string;
  company_id: string;
  full_name?: string | null;
  email?: string | null;
  role: UserRole | string;
  brand_scope?: string | null; // 'ALL' hoặc mã thương hiệu
  allowed_tabs?: TabKey[] | string[] | null;
  can_create?: boolean | null;
  can_edit?: boolean | null;
  can_delete?: boolean | null;
  is_active?: boolean | null;
  created_at?: string;
}

export interface Brand {
  id: string;
  company_id: string;
  code: string;
  name: string;
  kpi_monthly_vnd?: number | null;
  kpi_yearly_vnd?: number | null;
  color_hex?: string | null;
  is_active?: boolean | null;
  created_at?: string;
}

export interface DynamicField {
  key: string;
  label_vi: string;
  label_en: string;
  type: 'text' | 'number' | 'date' | 'select' | 'textarea' | 'currency';
  required?: boolean;
  options?: string[];
  list_key?: string; // Liên kết với sys_dropdowns nếu có
  width?: string;
  hidden?: boolean;
}

export interface DynamicSchema {
  schema_key: string;
  group_code: string; // 'OEM' | 'PT' | 'KH' ...
  title_vi: string;
  title_en: string;
  brand_col?: number;
  fields: DynamicField[];
  is_active?: boolean;
  sort_order?: number;
  updated_at?: string;
}

export interface ArRecord {
  id: string;
  company_id: string;
  schema_key: string;
  brand_code?: string | null;
  data: Record<string, any>;
  is_deleted?: boolean | null;
  deleted_at?: string | null;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface SysDropdown {
  id: string;
  company_id: string;
  list_key: string;
  list_name: string;
  options: string[];
  updated_at?: string;
}

export interface SysSettings {
  company_id: string;
  overdue_warning_days: number;
  approval_threshold_vnd: number;
  feature_flags: {
    crm: boolean;
    mes: boolean;
    wms: boolean;
    hrm: boolean;
    ai_copilot: boolean;
    [key: string]: boolean;
  };
  webhook_url?: string;
  updated_at?: string;
}

export interface SysLog {
  id: string;
  company_id: string;
  user_id?: string | null;
  user_name?: string | null;
  action: string;
  target_table: string;
  target_id?: string | null;
  details?: Record<string, any>;
  created_at?: string;
}

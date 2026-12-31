export type Profile = {
  id: string;
  company_id: string | null;
  full_name: string | null;
  role: 'ADMIN' | 'MANAGER' | 'STAFF' | 'PARTNER';
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  brand_scope?: string;
};

export type Company = { id: string; code: string; name: string; industry_type: string };
export type Brand = { id: string; company_id: string; brand_code: string; brand_name: string; monthly_kpi_vnd: number; is_active: boolean };
export type ArRecord = { id: string; schema_key: string; brand_name: string; data: string[]; created_at: string };
export type SysLog = { id: string; user_name: string; role: string; brand_name: string; target: string; action: string; detail: string; created_at: string };
export type TabKey = 'overview' | 'operations' | 'plan' | 'stats' | 'admin';

export const numVal = (v: unknown) => Number(String(v || '0').replace(/[^\d.-]/g, '')) || 0;

export function parseAnyDate(str: string): Date | null {
  if (!str) return null;
  const s = String(str).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return new Date(s.slice(0, 10) + 'T00:00:00');
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return new Date(`${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}T00:00:00`);
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

export function inTimeFilter(dateStr: string, mode: string) {
  if (mode === 'ALL') return true;
  const d = parseAnyDate(dateStr);
  if (!d) return false;
  const now = new Date();
  if (mode === 'YEAR') return d.getFullYear() === now.getFullYear();
  if (mode === 'QUARTER') return d.getFullYear() === now.getFullYear() && Math.floor(d.getMonth() / 3) === Math.floor(now.getMonth() / 3);
  if (mode === 'MONTH') return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  return true;
}

export function isDomestic(locStr: string) {
  const s = String(locStr || '').toLowerCase().trim();
  if (!s) return true;
  return !/châu á|châu âu|châu mỹ|châu đại dương|châu phi|nhật|hàn|trung quốc|đài loan|thái lan|singapore|malaysia|indonesia|ấn độ|đức|pháp|mỹ|hoa kỳ|canada|úc/.test(s);
}
import { Profile, TabKey } from './types';

/** Định dạng tiền VND (VD: 150.000.000 ₫) */
export function fmtVnd(value: number | string | null | undefined): string {
  const n = Number(value) || 0;
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(n);
}

/** Định dạng tiền USD (VD: $1,250.00) */
export function fmtUsd(value: number | string | null | undefined): string {
  const n = Number(value) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(n);
}

/** Quy đổi USD sang VND theo tỷ giá */
export function usdToVnd(usd: number | string, rate = 25400): number {
  const n = Number(usd) || 0;
  return Math.round(n * rate);
}

/** Quy đổi VND sang USD theo tỷ giá */
export function vndToUsd(vnd: number | string, rate = 25400): number {
  const n = Number(vnd) || 0;
  if (!rate) return 0;
  return Number((n / rate).toFixed(2));
}

/** Chuyển chuỗi ngày bất kỳ (YYYY-MM-DD, DD/MM/YYYY) về Date an toàn */
export function parseAnyDate(raw: unknown): Date | null {
  if (!raw) return null;
  if (raw instanceof Date && !isNaN(raw.getTime())) return raw;

  const str = String(raw).trim();
  if (!str) return null;

  // Dạng DD/MM/YYYY
  const dmy = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmy) {
    const [, d, m, y] = dmy;
    const dt = new Date(Number(y), Number(m) - 1, Number(d));
    return isNaN(dt.getTime()) ? null : dt;
  }

  const dt = new Date(str);
  return isNaN(dt.getTime()) ? null : dt;
}

/** Tính số ngày trễ hạn (> 0 là đã quá hạn, <= 0 là còn hạn) */
export function getDaysOverdue(dueDateRaw: unknown): number {
  const due = parseAnyDate(dueDateRaw);
  if (!due) return 0;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  const diffMs = now.getTime() - due.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

/** Kiểm tra quyền thao tác theo hồ sơ người dùng */
export function canPerform(
  profile: Profile | null | undefined,
  action: 'create' | 'edit' | 'delete'
): boolean {
  if (!profile || profile.is_active === false) return false;
  if (String(profile.role).toUpperCase() === 'ADMIN') return true;
  if (action === 'create') return Boolean(profile.can_create);
  if (action === 'edit') return Boolean(profile.can_edit);
  if (action === 'delete') return Boolean(profile.can_delete);
  return false;
}

/** Kiểm tra quyền truy cập một Tab trên Sidebar */
export function canAccessTab(
  profile: Profile | null | undefined,
  tab: TabKey
): boolean {
  if (!profile || profile.is_active === false) return false;
  if (String(profile.role).toUpperCase() === 'ADMIN') return true;
  const allowed = profile.allowed_tabs;
  if (!Array.isArray(allowed) || allowed.length === 0) {
    return tab !== 'admin';
  }
  return allowed.includes(tab);
}
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import Chart from 'chart.js/auto';
import { supabase } from '@/lib/supabase';
import { KH_KEYS, Lang, OEM_KEYS, PT_KEYS, SCHEMAS, UI_TEXT } from '@/lib/schemas';
import AdminBuilder, { DynamicSchema } from '@/components/AdminBuilder';

type Profile = {
  id: string;
  company_id: string | null;
  full_name: string | null;
  role: 'ADMIN' | 'MANAGER' | 'STAFF' | 'PARTNER';
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  brand_scope?: string;
};

type Company = { id: string; code: string; name: string; industry_type: string };
type Brand = { id: string; company_id: string; brand_code: string; brand_name: string; monthly_kpi_vnd: number; is_active: boolean };
type ArRecord = { id: string; schema_key: string; brand_name: string; data: string[]; created_at: string };
type SysLog = { id: string; user_name: string; role: string; brand_name: string; target: string; action: string; detail: string; created_at: string };
type TabKey = 'overview' | 'operations' | 'plan' | 'stats' | 'admin';

const numVal = (v: unknown) => Number(String(v || '0').replace(/[^\d.-]/g, '')) || 0;

function parseAnyDate(str: string): Date | null {
  if (!str) return null;
  const s = String(str).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return new Date(s.slice(0, 10) + 'T00:00:00');
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return new Date(`${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}T00:00:00`);
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

function inTimeFilter(dateStr: string, mode: string) {
  if (mode === 'ALL') return true;
  const d = parseAnyDate(dateStr);
  if (!d) return false;
  const now = new Date();
  if (mode === 'YEAR') return d.getFullYear() === now.getFullYear();
  if (mode === 'QUARTER') return d.getFullYear() === now.getFullYear() && Math.floor(d.getMonth() / 3) === Math.floor(now.getMonth() / 3);
  if (mode === 'MONTH') return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  return true;
}

function isDomestic(locStr: string) {
  const s = String(locStr || '').toLowerCase().trim();
  if (!s) return true;
  return !/châu á|châu âu|châu mỹ|châu đại dương|châu phi|nhật|hàn|trung quốc|đài loan|thái lan|singapore|malaysia|indonesia|ấn độ|đức|pháp|mỹ|hoa kỳ|canada|úc/.test(s);
}

export default function HomePage() {
  const [lang, setLang] = useState<Lang>('vi');
  const t = UI_TEXT[lang];

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [bizGroup, setBizGroup] = useState<'OEM' | 'PT'>('OEM');
  const [brandFilter, setBrandFilter] = useState<string>('ALL');
  const [timeFilter, setTimeFilter] = useState<'ALL' | 'YEAR' | 'QUARTER' | 'MONTH'>('ALL');
  const [scopeFilter, setScopeFilter] = useState<'ALL' | 'DOMESTIC' | 'INTL'>('ALL');
  const [focusTab, setFocusTab] = useState<'stuck' | 'debt' | 'prio'>('stuck');
  const [openKey, setOpenKey] = useState<string>('OEM_A');
  const [searchMap, setSearchMap] = useState<Record<string, string>>({});

  const [fxMode, setFxMode] = useState<'auto' | 'manual'>('auto');
  const [fxRate, setFxRate] = useState<number>(25993);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [records, setRecords] = useState<ArRecord[]>([]);
  const [logs, setLogs] = useState<SysLog[]>([]);
  const [dynSchemas, setDynSchemas] = useState<DynamicSchema[]>([]);
  const [allProfiles, setAllProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalKey, setModalKey] = useState('OEM_A');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formVals, setFormVals] = useState<string[]>([]);
  const [viewRec, setViewRec] = useState<{ key: string; data: string[] } | null>(null);
  const [brandModalOpen, setBrandModalOpen] = useState(false);
  const [newBrandCode, setNewBrandCode] = useState('');
  const [newBrandName, setNewBrandName] = useState('');
  const [newBrandKpi, setNewBrandKpi] = useState('100000000');

  const refMaster = useRef<HTMLCanvasElement | null>(null);
  const refSeg = useRef<HTMLCanvasElement | null>(null);
  const refBrand = useRef<HTMLCanvasElement | null>(null);
  const refProv = useRef<HTMLCanvasElement | null>(null);
  const refStatus = useRef<HTMLCanvasElement | null>(null);
  const chartInsts = useRef<Record<string, Chart | null>>({});

  useEffect(() => {
    const saved = localStorage.getItem('arbiz_lang');
    if (saved === 'vi' || saved === 'en') setLang(saved);
  }, []);

  const toggleLang = (next: Lang) => {
    setLang(next);
    localStorage.setItem('arbiz_lang', next);
  };

  async function writeLog(target: string, action: string, detail: string) {
    if (!profile?.company_id) return;
    await supabase.from('sys_logs').insert({
      company_id: profile.company_id,
      user_name: profile.full_name || user?.email || 'USER',
      role: profile.role,
      brand_name: brandFilter,
      target,
      action,
      detail: detail.slice(0, 300),
    });
  }

  async function loadWorkspace(userId: string) {
    setLoading(true);
    setStatus('');
    const { data: prof, error: pErr } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (pErr) {
      setStatus(pErr.message);
      setLoading(false);
      return;
    }
    setProfile(prof);

    if (prof?.company_id) {
      const [compRes, brandRes, recRes, logRes, fxRes, schemaRes, allProfRes] = await Promise.all([
        supabase.from('companies').select('*').eq('id', prof.company_id).maybeSingle(),
        supabase.from('sys_brands').select('*').eq('company_id', prof.company_id).order('created_at'),
        supabase.from('ar_records').select('*').eq('company_id', prof.company_id).order('created_at', { ascending: false }),
        supabase.from('sys_logs').select('*').eq('company_id', prof.company_id).order('created_at', { ascending: false }).limit(50),
        supabase.from('sys_config_fx').select('*').eq('company_id', prof.company_id).maybeSingle(),
        supabase.from('sys_schemas').select('*').order('sort_order'),
        supabase.from('profiles').select('*').eq('company_id', prof.company_id),
      ]);
      setCompany(compRes.data || null);
      setBrands(brandRes.data || []);
      setRecords((recRes.data || []) as ArRecord[]);
      setLogs((logRes.data || []) as SysLog[]);
      setDynSchemas((schemaRes.data || []) as DynamicSchema[]);
      setAllProfiles((allProfRes.data || []) as Profile[]);
      if (fxRes.data) {
        setFxMode((fxRes.data.mode as 'auto' | 'manual') || 'auto');
        setFxRate(Number(fxRes.data.active_rate) || 25993);
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      const u = data.session?.user ?? null;
      setUser(u);
      setAuthReady(true);
      if (u) loadWorkspace(u.id);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_ev, session) => {
      if (!alive) return;
      const u = session?.user ?? null;
      setUser(u);
      setAuthReady(true);
      if (u) loadWorkspace(u.id);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    setStatus('');
    const fn = authMode === 'login'
      ? supabase.auth.signInWithPassword({ email: email.trim(), password })
      : supabase.auth.signUp({ email: email.trim(), password });
    const { error } = await fn;
    setAuthLoading(false);
    if (error) setStatus(error.message);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setProfile(null);
    setCompany(null);
    setBrands([]);
    setRecords([]);
  }

  async function saveFx(mode: 'auto' | 'manual', rate: number) {
    setFxMode(mode);
    setFxRate(rate);
    if (!profile?.company_id) return;
    await supabase.from('sys_config_fx').upsert({
      company_id: profile.company_id,
      mode,
      manual_rate: rate,
      active_rate: rate,
      updated_at: new Date().toISOString(),
    });
  }

  const fmtVnd = (n: number) => new Intl.NumberFormat('vi-VN').format(Math.round(n || 0)) + ' ₫';
  const fmtUsd = (n: number) => '$ ' + ((n || 0) / (fxRate || 25993)).toLocaleString('en-US', { maximumFractionDigits: 2 });
  const brandCodes = useMemo(() => brands.map((b) => b.brand_code), [brands]);

  // Helper lấy tiêu đề cột động (ưu tiên từ sys_schemas nếu đã seed)
  function getHeaders(key: string) {
    const dyn = dynSchemas.find((s) => s.schema_key === key);
    if (dyn && dyn.fields?.length > 0) {
      return dyn.fields.map((f, idx) => ({ idx, label: f.label, active: f.active !== false }));
    }
    return SCHEMAS[key].headers.map((h, idx) => ({ idx, label: h, active: true }));
  }

  const dash = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const matchB = (r: ArRecord) => brandFilter === 'ALL' || r.brand_name === brandFilter;
    const matchScope = (loc: string) => scopeFilter === 'ALL' || (scopeFilter === 'DOMESTIC' ? isDomestic(loc) : !isDomestic(loc));

    const oemRows = records.filter((r) => r.schema_key === 'OEM_A' && matchB(r) && matchScope(r.data[13] || '') && inTimeFilter(r.data[7] || r.data[8] || '', timeFilter));
    const oemBRows = records.filter((r) => r.schema_key === 'OEM_B' && matchB(r));
    const oemBomRows = records.filter((r) => r.schema_key === 'OEM_BOM');
    const oemERows = records.filter((r) => r.schema_key === 'OEM_E' && matchB(r) && inTimeFilter(r.data[4] || '', timeFilter));
    const oemHRows = records.filter((r) => r.schema_key === 'OEM_H' && matchB(r));
    const ptERows = records.filter((r) => r.schema_key === 'PT_E' && matchB(r) && matchScope(r.data[3] || '') && inTimeFilter(r.data[4] || '', timeFilter));
    const kh01Rows = records.filter((r) => r.schema_key === 'KH_01' && matchB(r));
    const kh03Rows = records.filter((r) => r.schema_key === 'KH_03' && matchB(r));

    const viewCount = oemRows.length;
    const viewEst = oemBRows.reduce((s, r) => s + numVal(r.data[13]), 0) + oemBomRows.reduce((s, r) => s + numVal(r.data[14]), 0);
    const viewPo = oemERows.reduce((s, r) => s + numVal(r.data[11]), 0);
    const viewPt = ptERows.reduce((s, r) => s + numVal(r.data[10]), 0);
    const viewTotal = viewPo + viewPt;

    const nsBudget = kh03Rows.reduce((s, r) => s + numVal(r.data[7]), 0);
    const nsSpend = kh03Rows.reduce((s, r) => s + numVal(r.data[9]), 0);
    const nsRemain = nsBudget - nsSpend;

    const openIssues = oemHRows.filter((r) => String(r.data[14] || '').indexOf('Đóng') === -1).length +
      kh01Rows.filter((r) => String(r.data[21] || '').trim() !== '').length;

    const activeBrands = brands.filter((b) => b.is_active);
    const kpiMonth = activeBrands.filter((b) => brandFilter === 'ALL' || b.brand_code === brandFilter).reduce((s, b) => s + Number(b.monthly_kpi_vnd || 0), 0);
    const kpiYear = kpiMonth * 12;
    const kpiPct = kpiYear > 0 ? (viewTotal / kpiYear) * 100 : 0;

    const overdue: Array<{ type: string; code: string; title: string; due: string; daysLate: number }> = [];
    oemRows.forEach((r) => {
      const st = r.data[9] || '';
      const d = parseAnyDate(r.data[8] || '');
      if (d && !/Hoàn thành|Đã chốt/i.test(st) && d < today) {
        overdue.push({ type: lang === 'vi' ? 'Dự án OEM' : 'OEM', code: r.data[0] || '', title: `${r.data[2] || ''} - ${r.data[3] || ''}`, due: r.data[8] || '', daysLate: Math.floor((today.getTime() - d.getTime()) / 86400000) });
      }
    });
    kh01Rows.forEach((r) => {
      const d = parseAnyDate(r.data[15] || '');
      if (d && r.data[19] !== 'Hoàn thành' && d < today) {
        overdue.push({ type: lang === 'vi' ? 'Kế hoạch' : 'Plan', code: r.data[0] || '', title: r.data[13] || r.data[12] || '', due: r.data[15] || '', daysLate: Math.floor((today.getTime() - d.getTime()) / 86400000) });
      }
    });
    overdue.sort((a, b) => b.daysLate - a.daysLate);

    const upcoming: Array<{ type: string; code: string; title: string; due: string; daysLeft: number }> = [];
    (['OEM_TT', 'PT_TT', 'KH_03'] as const).forEach((key) => {
      const sc = SCHEMAS[key];
      const dueIdx = sc.headers.findIndex((h) => /hạn/i.test(h));
      if (dueIdx < 0) return;
      records.filter((r) => r.schema_key === key && matchB(r)).forEach((r) => {
        const d = parseAnyDate(r.data[dueIdx] || '');
        if (!d) return;
        const diff = Math.round((d.getTime() - today.getTime()) / 86400000);
        if (diff >= 0 && diff <= 7) {
          upcoming.push({ type: key === 'KH_03' ? (lang === 'vi' ? 'Công việc' : 'Task') : (lang === 'vi' ? 'Thanh toán' : 'Payment'), code: r.data[0] || '', title: r.data[2] || r.data[1] || '', due: r.data[dueIdx] || '', daysLeft: diff });
        }
      });
    });
    upcoming.sort((a, b) => a.daysLeft - b.daysLeft);

    const byBrand: Record<string, { projects: number; est: number; po: number; pt: number }> = {};
    brands.forEach((b) => { byBrand[b.brand_code] = { projects: 0, est: 0, po: 0, pt: 0 }; });
    records.forEach((r) => {
      const b = r.brand_name || 'KHÁC';
      if (!byBrand[b]) byBrand[b] = { projects: 0, est: 0, po: 0, pt: 0 };
      if (r.schema_key === 'OEM_A') byBrand[b].projects++;
      if (r.schema_key === 'OEM_B') byBrand[b].est += numVal(r.data[13]);
      if (r.schema_key === 'OEM_E') byBrand[b].po += numVal(r.data[11]);
      if (r.schema_key === 'PT_E') byBrand[b].pt += numVal(r.data[10]);
    });

    const provMap: Record<string, number> = {};
    ptERows.forEach((e) => { const loc = (e.data[3] || 'Khác').trim(); const v = numVal(e.data[10]); if (v > 0) provMap[loc] = (provMap[loc] || 0) + v; });
    oemRows.forEach((da) => {
      const loc = (da.data[13] || 'Khác').trim();
      const sum = oemERows.filter((e) => (e.data[1] || '').trim() === (da.data[0] || '').trim()).reduce((a, b) => a + numVal(b.data[11]), 0);
      if (sum > 0) provMap[loc] = (provMap[loc] || 0) + sum;
    });
    const provSorted = Object.entries(provMap).sort((a, b) => b[1] - a[1]).slice(0, 8);

    const stMap: Record<string, number> = {};
    oemRows.forEach((r) => { const st = (r.data[9] || (lang === 'vi' ? 'Chưa cập nhật' : 'Unspecified')).trim(); stMap[st] = (stMap[st] || 0) + 1; });

    const poByProj: Record<string, number> = {};
    oemERows.forEach((r) => { const m = (r.data[1] || '').trim(); if (m) poByProj[m] = (poByProj[m] || 0) + numVal(r.data[11]); });
    const topOem = oemRows.map((r) => ({ code: r.data[0] || '', kh: r.data[2] || r.data[3] || '', st: r.data[9] || '—', val: poByProj[(r.data[0] || '').trim()] || 0 })).sort((a, b) => b.val - a.val).slice(0, 5);

    const stuckOem = oemRows.filter((r) => /chờ|đang báo giá|đã gửi báo giá|tạm dừng/i.test(r.data[9] || '')).slice(0, 8);
    const prioOem = oemRows.filter((r) => /cao/i.test(r.data[10] || '') && !/hoàn thành|hủy/i.test(r.data[9] || '')).slice(0, 8);
    const debts: Array<{ seg: string; code: string; st: string; amt: number }> = [];
    (['OEM_TT', 'PT_TT'] as const).forEach((key) => {
      const sc = SCHEMAS[key];
      const hdr = sc.headers.map((h) => h.toLowerCase());
      const stIdx = hdr.findIndex((h) => h.includes('trạng thái'));
      const vndIdx = hdr.findIndex((h) => h.includes('còn phải thu') || h.includes('quy đổi vnd') || h.includes('tổng giá trị hđ (vnd)'));
      records.filter((r) => r.schema_key === key && matchB(r)).forEach((r) => {
        const st = stIdx >= 0 ? (r.data[stIdx] || '').trim() : '';
        if (/chưa thanh toán|một phần|quá hạn/i.test(st)) {
          debts.push({ seg: key === 'OEM_TT' ? 'OEM' : 'PT', code: r.data[0] || r.data[1] || '', st, amt: vndIdx >= 0 ? numVal(r.data[vndIdx]) : 0 });
        }
      });
    });

    const oS = viewTotal ? ((viewPo / viewTotal) * 100).toFixed(1) : '0.0';
    const pS = viewTotal ? ((viewPt / viewTotal) * 100).toFixed(1) : '0.0';

    return { viewCount, viewEst, viewPo, viewPt, viewTotal, oS, pS, kpiMonth, kpiYear, kpiPct, nsBudget, nsSpend, nsRemain, openIssues, overdue, upcoming, byBrand, provSorted, stMap, topOem, stuckOem, prioOem, debts };
  }, [brands, records, brandFilter, timeFilter, scopeFilter, lang]);

  useEffect(() => {
    if (activeTab !== 'overview' || !user) return;
    const destroy = (k: string) => { if (chartInsts.current[k]) { chartInsts.current[k]?.destroy(); chartInsts.current[k] = null; } };

    if (refMaster.current) {
      destroy('master');
      chartInsts.current.master = new Chart(refMaster.current, {
        type: 'bar',
        data: {
          labels: lang === 'vi' ? ['GT dự tính OEM', 'GT PO OEM', 'DT Phụ tùng', 'Tổng DT & PO', 'KPI năm'] : ['OEM Est', 'OEM PO', 'Parts Rev', 'Total', 'Annual KPI'],
          datasets: [{ data: [dash.viewEst / 1e6, dash.viewPo / 1e6, dash.viewPt / 1e6, dash.viewTotal / 1e6, dash.kpiYear / 1e6], backgroundColor: ['#0284c7', '#15803d', '#d97706', 'var(--brand-primary)', '#94a3b8'], borderRadius: 6, maxBarThickness: 46 }],
        },
        options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } },
      });
    }

    if (refSeg.current) {
      destroy('seg');
      chartInsts.current.seg = new Chart(refSeg.current, {
        type: 'doughnut',
        data: {
          labels: [`${lang === 'vi' ? 'Dự án OEM' : 'OEM'} (${dash.oS}%)`, `${lang === 'vi' ? 'Phụ tùng' : 'Parts'} (${dash.pS}%)`],
          datasets: [{ data: [dash.viewPo / 1e6 || 0, dash.viewPt / 1e6 || 0], backgroundColor: ['var(--brand-primary)', '#d97706'], borderWidth: 3, borderColor: '#fff' }],
        },
        options: { maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, cutout: '64%' },
      });
    }

    if (refBrand.current) {
      destroy('brand');
      const entries = Object.entries(dash.byBrand);
      chartInsts.current.brand = new Chart(refBrand.current, {
        type: 'bar',
        data: {
          labels: entries.length ? entries.map((x) => x[0]) : ['—'],
          datasets: [
            { label: 'PO OEM', data: entries.map((x) => x[1].po / 1e6), backgroundColor: 'var(--brand-primary)', borderRadius: 5, maxBarThickness: 36 },
            { label: lang === 'vi' ? 'Phụ tùng' : 'Parts', data: entries.map((x) => x[1].pt / 1e6), backgroundColor: '#15803d', borderRadius: 5, maxBarThickness: 36 },
          ],
        },
        options: { maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true } } },
      });
    }

    if (refProv.current) {
      destroy('prov');
      chartInsts.current.prov = new Chart(refProv.current, {
        type: 'bar',
        data: {
          labels: dash.provSorted.length ? dash.provSorted.map((x) => x[0]) : [lang === 'vi' ? 'Chưa có dữ liệu' : 'No data'],
          datasets: [{ data: dash.provSorted.length ? dash.provSorted.map((x) => x[1] / 1e6) : [0], backgroundColor: '#0d9488', borderRadius: 5, maxBarThickness: 26 }],
        },
        options: { indexAxis: 'y', maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true } } },
      });
    }

    if (refStatus.current) {
      destroy('status');
      const stKeys = Object.keys(dash.stMap);
      chartInsts.current.status = new Chart(refStatus.current, {
        type: 'bar',
        data: {
          labels: stKeys.length ? stKeys : [lang === 'vi' ? 'Chưa có dự án' : 'No projects'],
          datasets: [{ data: stKeys.length ? Object.values(dash.stMap) : [0], backgroundColor: '#0284c7', borderRadius: 5, maxBarThickness: 28 }],
        },
        options: { indexAxis: 'y', maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } } } },
      });
    }
  }, [activeTab, user, dash, lang]);

  function openAddOrEdit(key: string, rec?: ArRecord) {
    const hdrs = getHeaders(key);
    const sc = SCHEMAS[key];
    setModalKey(key);
    setEditingId(rec?.id || null);
    if (rec) {
      const copy = [...rec.data];
      while (copy.length < hdrs.length) copy.push('');
      setFormVals(copy);
    } else {
      setFormVals(hdrs.map((h) => {
        const low = h.label.toLowerCase();
        if (h.idx === sc.brandCol) return brandFilter !== 'ALL' ? brandFilter : (brandCodes[0] || 'AD-TECHNO');
        if (low.includes('tỷ giá')) return String(fxRate);
        if (low === 'tiền tệ' || low === 'tiền tệ báo giá' || low === 'tiền tệ gốc' || low === 'loại tiền') return 'VND';
        return '';
      }));
    }
    setModalOpen(true);
  }

  function updateField(idx: number, val: string) {
    const sc = SCHEMAS[modalKey];
    const next = [...formVals];
    next[idx] = val;
    const findIdx = (...kws: string[]) => sc.headers.findIndex((h) => kws.some((k) => h.toLowerCase().includes(k)));
    const fx = numVal(next[findIdx('tỷ giá')]) || fxRate || 25993;

    if (['OEM_B', 'OEM_C', 'OEM_D', 'OEM_E', 'OEM_TT'].includes(modalKey)) {
      const cur = (next[findIdx('tiền tệ', 'loại tiền')] || 'VND').toUpperCase();
      const baseIdx = findIdx('đơn giá gốc', 'tổng giá trị bg gốc', 'chi phí làm mẫu gốc', 'giá trị po gốc', 'giá trị hđ gốc');
      const vndIdx = findIdx('quy đổi vnd');
      const usdIdx = findIdx('quy đổi usd');
      if (baseIdx >= 0 && next[baseIdx] !== '') {
        const b = numVal(next[baseIdx]);
        if (vndIdx >= 0) next[vndIdx] = String(cur === 'USD' ? Math.round(b * fx) : Math.round(b));
        if (usdIdx >= 0) next[usdIdx] = String(cur === 'USD' ? b : Number((b / fx).toFixed(2)));
      }
      if (modalKey === 'OEM_TT') {
        const remIdx = findIdx('còn phải thu (vnd)');
        if (remIdx >= 0) next[remIdx] = String(Math.max(0, numVal(next[vndIdx]) - numVal(next[findIdx('đã thanh toán (vnd)')])));
      }
    }
    if (modalKey === 'PT_E') {
      const qty = numVal(next[findIdx('số lượng')]);
      const pv = numVal(next[findIdx('đơn giá (vnd)')]);
      const ck = numVal(next[findIdx('chiết khấu (%)')]);
      if (pv > 0 && findIdx('đơn giá (usd)') >= 0) next[findIdx('đơn giá (usd)')] = String(Number((pv / fx).toFixed(2)));
      if (qty > 0 && pv > 0) {
        const tot = Math.round(qty * pv * (1 - ck / 100));
        if (findIdx('thành tiền sau ck (vnd)') >= 0) next[findIdx('thành tiền sau ck (vnd)')] = String(tot);
        if (findIdx('thành tiền sau ck (usd)') >= 0) next[findIdx('thành tiền sau ck (usd)')] = String(Number((tot / fx).toFixed(2)));
      }
    }
    if (modalKey === 'KH_03') {
      const bg = numVal(next[findIdx('ngân sách duyệt')]);
      const sp = numVal(next[findIdx('thực chi')]);
      const cur = (next[findIdx('loại tiền')] || 'VND').toUpperCase();
      if (findIdx('còn lại') >= 0) next[findIdx('còn lại')] = String(bg - sp);
      if (sp > 0) {
        if (findIdx('quy đổi vnd') >= 0) next[findIdx('quy đổi vnd')] = String(cur === 'USD' ? Math.round(sp * fx) : Math.round(sp));
        if (findIdx('quy đổi usd') >= 0) next[findIdx('quy đổi usd')] = String(cur === 'USD' ? sp : Number((sp / fx).toFixed(2)));
      }
    }
    setFormVals(next);
  }

  async function handleSaveRecord(e: React.FormEvent) {
    e.preventDefault();
    if (!profile?.company_id) return;
    const sc = SCHEMAS[modalKey];
    const bName = sc.brandCol >= 0 ? (formVals[sc.brandCol] || '').trim() : '';
    if (editingId) {
      await supabase.from('ar_records').update({ brand_name: bName, data: formVals, updated_at: new Date().toISOString() }).eq('id', editingId);
      await writeLog(modalKey, 'UPDATE', `${formVals[0] || ''}`);
    } else {
      await supabase.from('ar_records').insert({ company_id: profile.company_id, schema_key: modalKey, brand_name: bName, data: formVals, created_by: profile.full_name || user?.email || '' });
      await writeLog(modalKey, 'CREATE', `${formVals[0] || ''} | ${formVals[1] || ''}`);
    }
    setModalOpen(false);
    loadWorkspace(user!.id);
  }

  async function handleDeleteRecord(rec: ArRecord) {
    if (!confirm(lang === 'vi' ? 'Xóa dòng dữ liệu này?' : 'Delete this record?')) return;
    await supabase.from('ar_records').delete().eq('id', rec.id);
    await writeLog(rec.schema_key, 'DELETE', `${rec.data[0] || ''}`);
    loadWorkspace(user!.id);
  }

  async function handleAddBrand(e: React.FormEvent) {
    e.preventDefault();
    if (!profile?.company_id || !newBrandCode.trim()) return;
    await supabase.from('sys_brands').insert({ company_id: profile.company_id, brand_code: newBrandCode.trim().toUpperCase(), brand_name: newBrandName.trim() || newBrandCode.trim().toUpperCase(), monthly_kpi_vnd: numVal(newBrandKpi) || 0, is_active: true });
    await writeLog('SYS_BRANDS', 'ADD_BRAND', newBrandCode.trim().toUpperCase());
    setBrandModalOpen(false);
    setNewBrandCode('');
    setNewBrandName('');
    loadWorkspace(user!.id);
  }

  function renderAccordions(keys: string[]) {
    return (
      <div className="space-y-3">
        {keys.map((key) => {
          const sc = SCHEMAS[key];
          const hdrs = getHeaders(key).filter((h) => h.active);
          const isOpen = openKey === key;
          const q = (searchMap[key] || '').toLowerCase().trim();
          const rows = records.filter((r) => r.schema_key === key && (brandFilter === 'ALL' || sc.brandCol < 0 || r.brand_name === brandFilter) && (!q || r.data.join(' ').toLowerCase().includes(q)));
          return (
            <div key={key} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
                <button type="button" onClick={() => setOpenKey(isOpen ? '' : key)} className="flex items-center gap-2 font-bold text-sm text-[var(--brand-primary)]">
                  <span>{isOpen ? '▾' : '▸'}</span>
                  <span>{sc.title[lang]}</span>
                  <span className="px-2 py-0.5 text-[10px] rounded-full bg-[var(--brand-primary)]/10">{rows.length}</span>
                </button>
                <div className="flex items-center gap-2">
                  <input value={searchMap[key] || ''} onChange={(e) => setSearchMap({ ...searchMap, [key]: e.target.value })} placeholder={t.search} className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white w-36" />
                  {profile?.can_create && <button onClick={() => openAddOrEdit(key)} className="px-2.5 py-1 text-xs font-semibold bg-[var(--brand-primary)] text-white rounded-lg">{t.addRow}</button>}
                </div>
              </div>
              {isOpen && (
                <div className="overflow-x-auto border-t border-slate-200">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-600">
                        {hdrs.map((h) => <th key={h.idx} className="p-2 border border-slate-200 whitespace-nowrap">{h.label}</th>)}
                        <th className="p-2 border border-slate-200 text-center whitespace-nowrap">{t.actions}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.length === 0 ? (
                        <tr><td colSpan={hdrs.length + 1} className="p-4 text-center text-slate-400">{t.empty}</td></tr>
                      ) : rows.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50">
                          {hdrs.map((h) => <td key={h.idx} className="p-2 border border-slate-200 whitespace-nowrap max-w-[180px] truncate">{r.data[h.idx] || ''}</td>)}
                          <td className="p-2 border border-slate-200 text-center whitespace-nowrap space-x-1">
                            <button onClick={() => setViewRec({ key, data: r.data })} className="px-2 py-0.5 text-[10px] bg-slate-100 border rounded">{t.view}</button>
                            {profile?.can_edit && <button onClick={() => openAddOrEdit(key, r)} className="px-2 py-0.5 text-[10px] bg-blue-50 text-[var(--brand-primary)] border border-blue-200 rounded">{t.edit}</button>}
                            {profile?.can_delete && <button onClick={() => handleDeleteRecord(r)} className="px-2 py-0.5 text-[10px] bg-red-50 text-red-600 border border-red-200 rounded">{t.del}</button>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  if (!authReady) {
    return <main className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600">Loading AR-BIZ...</main>;
  }

  if (!user) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg border border-slate-200">
          <div className="mb-6 text-center">
            <img src="/logo-ar-biz.png" alt="AR-BIZ" className="mx-auto mb-3 h-14 w-auto object-contain" />
            <h1 className="text-2xl font-bold text-[var(--brand-primary)]">AR-BIZ</h1>
            <p className="text-xs text-slate-500 mt-1">Business Management System</p>
          </div>
          {status && <div className="mb-3 rounded-lg bg-red-50 border border-red-200 p-2.5 text-xs text-red-700">{status}</div>}
          <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
            <button type="button" onClick={() => setAuthMode('login')} className={`rounded py-2 text-xs font-bold ${authMode === 'login' ? 'bg-[var(--brand-primary)] text-white' : 'text-slate-600'}`}>Đăng nhập / Login</button>
            <button type="button" onClick={() => setAuthMode('register')} className={`rounded py-2 text-xs font-bold ${authMode === 'register' ? 'bg-[var(--brand-primary)] text-white' : 'text-slate-600'}`}>Đăng ký / Sign up</button>
          </div>
          <form onSubmit={handleAuth} className="space-y-3">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <button type="submit" disabled={authLoading} className="w-full rounded-lg bg-[var(--brand-primary)] py-2.5 text-sm font-semibold text-white">{authLoading ? '...' : authMode === 'login' ? 'Login' : 'Create Account'}</button>
          </form>
        </div>
      </main>
    );
  }

  const navBtnClass = (k: TabKey) =>
    `w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium border transition ${
      activeTab === k
        ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)] shadow-sm'
        : 'bg-white text-slate-700 border-slate-200 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]'
    }`;

  return (
    <div className="h-screen overflow-hidden flex bg-[#f4f6f9] text-slate-900">
      {/* ==================== SIDEBAR TRÁI ==================== */}
      <aside className="w-64 shrink-0 bg-white border-r border-slate-200 flex flex-col shadow-sm">
        <div className="h-16 px-4 bg-[var(--brand-primary)] text-white flex items-center gap-3 shrink-0">
          <img src="/logo-ar-biz.png" alt="AR-BIZ" className="w-9 h-9 rounded-lg bg-white p-0.5 object-contain shrink-0" />
          <div className="min-w-0">
            <div className="font-bold text-sm leading-tight truncate">AR-BIZ</div>
            <div className="text-[10px] text-slate-200 leading-tight truncate">{company?.name || 'Business Management System'}</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-1.5">
          <button onClick={() => setActiveTab('overview')} className={navBtnClass('overview')}>{t.tabs.overview}</button>
          <button onClick={() => setActiveTab('operations')} className={navBtnClass('operations')}>{t.tabs.operations}</button>
          <button onClick={() => setActiveTab('plan')} className={navBtnClass('plan')}>{t.tabs.plan}</button>
          <button onClick={() => setActiveTab('stats')} className={navBtnClass('stats')}>{t.tabs.stats}</button>

          <div className="pt-3 mt-3 border-t border-slate-200 px-2">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{lang === 'vi' ? 'HỆ THỐNG' : 'SYSTEM'}</div>
          </div>

          <button onClick={() => setActiveTab('admin')} className={navBtnClass('admin')}>
            {lang === 'vi' ? 'Quản trị & Phân quyền' : 'Admin & Access'}
          </button>

          <div className="pt-3 mt-3 border-t border-slate-100 px-2">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">{lang === 'vi' ? 'PHÂN HỆ MỞ RỘNG' : 'EXTENSIONS'}</div>
            <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-slate-400">
              <span className="px-2 py-0.5 bg-slate-50 rounded border border-slate-200">MES</span>
              <span className="px-2 py-0.5 bg-slate-50 rounded border border-slate-200">WMS</span>
              <span className="px-2 py-0.5 bg-slate-50 rounded border border-slate-200">HRM</span>
            </div>
          </div>
        </nav>

        <div className="p-3 border-t border-slate-200 bg-slate-50 shrink-0 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--brand-primary)] truncate">{profile?.full_name || user.email}</div>
              <div className="text-[10px] text-slate-500 truncate">
                {profile?.role || '---'} • {[
                  profile?.can_create ? (lang === 'vi' ? 'Nhập' : 'C') : '',
                  profile?.can_edit ? (lang === 'vi' ? 'Sửa' : 'U') : '',
                  profile?.can_delete ? (lang === 'vi' ? 'Xóa' : 'D') : '',
                ].filter(Boolean).join('/') || (lang === 'vi' ? 'Chỉ xem' : 'Read')}
              </div>
            </div>
            <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-slate-200 text-slate-700 shrink-0">{brandFilter}</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button onClick={() => setActiveTab('admin')} className="py-1.5 px-2 text-[11px] font-semibold text-[var(--brand-primary)] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg">
              {lang === 'vi' ? 'Cấu hình' : 'Settings'}
            </button>
            <button onClick={handleLogout} className="py-1.5 px-2 text-[11px] font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg">
              {t.logout}
            </button>
          </div>
        </div>
      </aside>

      {/* ==================== VÙNG NỘI DUNG CHÍNH ==================== */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 px-5 flex items-center justify-between gap-3 shrink-0">
          <h2 className="text-lg font-bold text-[var(--brand-primary)] truncate">
            {activeTab === 'overview' ? (lang === 'vi' ? 'Tổng quan điều hành' : 'Executive Overview')
              : activeTab === 'operations' ? t.tabs.operations
              : activeTab === 'plan' ? t.tabs.plan
              : activeTab === 'stats' ? t.tabs.stats
              : (lang === 'vi' ? 'Quản trị & Phân quyền' : 'Admin & Access')}
          </h2>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
              <select value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)} className="bg-transparent text-xs font-semibold text-slate-700 outline-none">
                <option value="ALL">{t.allBrands}</option>
                {brands.map((b) => <option key={b.id} value={b.brand_code}>{b.brand_code}</option>)}
              </select>
              {profile?.role === 'ADMIN' && (
                <button onClick={() => setBrandModalOpen(true)} className="ml-1 px-1.5 py-0.5 text-[10px] font-bold bg-[var(--brand-primary)] text-white rounded">+</button>
              )}
            </div>

            <div className="flex items-center gap-1 bg-blue-50 border border-blue-200 rounded-lg px-2 py-1">
              <select value={fxMode} onChange={(e) => saveFx(e.target.value as 'auto' | 'manual', fxRate)} className="bg-transparent text-[11px] font-bold text-[var(--brand-primary)] outline-none">
                <option value="auto">USD Auto</option>
                <option value="manual">USD Tay</option>
              </select>
              <input type="number" value={fxRate} onChange={(e) => saveFx('manual', Number(e.target.value) || 25993)} className="w-16 bg-transparent text-xs font-bold text-[var(--brand-primary)] text-right outline-none" />
              <span className="text-[10px] text-slate-500">₫</span>
            </div>

            <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
              <button onClick={() => toggleLang('vi')} className={`px-2 py-0.5 rounded ${lang === 'vi' ? 'bg-[var(--brand-primary)] text-white' : 'text-slate-600'}`}>VI</button>
              <button onClick={() => toggleLang('en')} className={`px-2 py-0.5 rounded ${lang === 'en' ? 'bg-[var(--brand-primary)] text-white' : 'text-slate-600'}`}>EN</button>
            </div>

            <button onClick={() => loadWorkspace(user.id)} title={t.refresh} className="px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200">↻</button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-5 space-y-4">
          {status && <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">{status}</div>}
          {loading && <div className="text-xs text-slate-500">Loading...</div>}

          {/* TAB 1: TỔNG QUAN */}
          {activeTab === 'overview' && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2.5 print:hidden">
                <div className={`flex-1 min-w-[240px] flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold border ${dash.overdue.length > 0 ? 'bg-red-50 text-red-700 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                  <span className={`w-2.5 h-2.5 rounded-full inline-block ${dash.overdue.length > 0 ? 'bg-red-500' : 'bg-emerald-500'}`} />
                  <span>{dash.overdue.length > 0 ? (lang === 'vi' ? `CẢNH BÁO: Có ${dash.overdue.length} hạng mục đang trễ hạn!` : `WARNING: ${dash.overdue.length} overdue items!`) : (lang === 'vi' ? 'Trạng thái tốt: Không có hạng mục nào trễ hạn.' : 'All good: No overdue items.')}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select value={timeFilter} onChange={(e) => setTimeFilter(e.target.value as 'ALL' | 'YEAR' | 'QUARTER' | 'MONTH')} className="px-2.5 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-[var(--brand-primary)]">
                    <option value="ALL">{lang === 'vi' ? 'Thời gian: Tất cả' : 'Time: All'}</option>
                    <option value="YEAR">{lang === 'vi' ? 'Năm nay' : 'This year'}</option>
                    <option value="QUARTER">{lang === 'vi' ? 'Quý này' : 'This quarter'}</option>
                    <option value="MONTH">{lang === 'vi' ? 'Tháng này' : 'This month'}</option>
                  </select>
                  <select value={scopeFilter} onChange={(e) => setScopeFilter(e.target.value as 'ALL' | 'DOMESTIC' | 'INTL')} className="px-2.5 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-[var(--brand-primary)]">
                    <option value="ALL">{lang === 'vi' ? 'Thị trường: Tất cả' : 'Market: All'}</option>
                    <option value="DOMESTIC">{lang === 'vi' ? 'Nội địa (VN)' : 'Domestic (VN)'}</option>
                    <option value="INTL">{lang === 'vi' ? 'Quốc tế' : 'International'}</option>
                  </select>
                  <button onClick={() => window.print()} className="px-3 py-2 text-xs font-semibold bg-[var(--brand-primary)] text-white rounded-lg">{lang === 'vi' ? 'In / PDF' : 'Print / PDF'}</button>
                </div>
              </div>

              {dash.overdue.length > 0 && (
                <div className="bg-red-50/70 rounded-xl border border-red-200 overflow-hidden shadow-sm">
                  <div className="px-4 py-2.5 border-b border-red-200 flex items-center justify-between">
                    <h3 className="text-xs font-bold text-red-700 uppercase">{lang === 'vi' ? 'Cảnh báo hạng mục đang trễ hạn' : 'Overdue Items'}</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead><tr className="bg-red-100/60 text-red-800"><th className="p-2.5">Type</th><th className="p-2.5">Code</th><th className="p-2.5">Title</th><th className="p-2.5">Due</th><th className="p-2.5 text-right">Late</th></tr></thead>
                      <tbody>{dash.overdue.map((it, i) => <tr key={i} className="border-t border-red-100"><td className="p-2.5">{it.type}</td><td className="p-2.5 font-bold text-[var(--brand-primary)]">{it.code}</td><td className="p-2.5">{it.title}</td><td className="p-2.5">{it.due}</td><td className="p-2.5 text-right font-bold text-red-600">{it.daysLate}d</td></tr>)}</tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="rounded-xl bg-white p-4 border border-slate-200 shadow-sm border-t-4 border-t-[var(--brand-primary)]">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">{t.totalRev}</div>
                  <div className="text-xl font-extrabold mt-1">{fmtVnd(dash.viewTotal)}</div>
                  <div className="flex justify-between text-xs text-slate-500 mt-1"><span>{fmtUsd(dash.viewTotal)}</span><b className="text-[var(--brand-primary)]">{dash.kpiPct.toFixed(1)}% KPI</b></div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full mt-2 overflow-hidden"><div className="h-full bg-[var(--brand-primary)]" style={{ width: `${Math.min(100, dash.kpiPct)}%` }} /></div>
                </div>
                <div className="rounded-xl bg-white p-4 border border-slate-200 shadow-sm border-t-4 border-t-emerald-600">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">{t.oemPo}</div>
                  <div className="text-xl font-extrabold mt-1">{fmtVnd(dash.viewPo)}</div>
                  <div className="flex justify-between text-xs text-slate-500 mt-1"><span>{fmtUsd(dash.viewPo)}</span><span>{dash.viewCount} OEM</span></div>
                </div>
                <div className="rounded-xl bg-white p-4 border border-slate-200 shadow-sm border-t-4 border-t-amber-500">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">{t.ptRev}</div>
                  <div className="text-xl font-extrabold mt-1">{fmtVnd(dash.viewPt)}</div>
                  <div className="flex justify-between text-xs text-slate-500 mt-1"><span>{fmtUsd(dash.viewPt)}</span><span>{lang === 'vi' ? 'Kênh PP' : 'Dist.'}</span></div>
                </div>
                <div className={`rounded-xl bg-white p-4 border border-slate-200 shadow-sm border-t-4 ${dash.nsRemain >= 0 ? 'border-t-emerald-600' : 'border-t-red-600'}`}>
                  <div className="text-[11px] font-bold text-slate-500 uppercase">{lang === 'vi' ? 'Ngân sách còn lại' : 'Budget Remaining'}</div>
                  <div className="text-xl font-extrabold mt-1">{fmtVnd(dash.nsRemain)}</div>
                  <div className="flex justify-between text-xs text-slate-500 mt-1"><span>{fmtUsd(dash.nsRemain)}</span><span>{lang === 'vi' ? 'Duyệt:' : 'Appr:'} {fmtVnd(dash.nsBudget)}</span></div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                {[
                  [lang === 'vi' ? 'Dự án OEM' : 'OEM Projects', String(dash.viewCount), brandFilter, 'border-l-[var(--brand-primary)]'],
                  [lang === 'vi' ? 'GT dự tính OEM' : 'OEM Est.', fmtVnd(dash.viewEst), fmtUsd(dash.viewEst), 'border-l-[var(--brand-primary)]'],
                  [t.kpiYear, fmtVnd(dash.kpiYear), `${Math.round(dash.kpiMonth / 1e6)} tr/th × 12`, 'border-l-[var(--brand-primary)]'],
                  [lang === 'vi' ? 'Tiến độ KPI năm' : 'KPI Progress', `${dash.kpiPct.toFixed(1)}%`, 'PO & Sales', dash.kpiPct >= 50 ? 'border-l-emerald-600' : 'border-l-amber-500'],
                  [lang === 'vi' ? 'Ngân sách duyệt' : 'Budget', fmtVnd(dash.nsBudget), fmtUsd(dash.nsBudget), 'border-l-[var(--brand-primary)]'],
                  [lang === 'vi' ? 'Thực chi' : 'Spent', fmtVnd(dash.nsSpend), fmtUsd(dash.nsSpend), 'border-l-amber-500'],
                  [lang === 'vi' ? 'Vấn đề / Trễ hạn' : 'Issues / Late', String(dash.openIssues + dash.overdue.length), `${dash.overdue.length} late`, (dash.openIssues + dash.overdue.length) > 0 ? 'border-l-red-600' : 'border-l-emerald-600'],
                ].map((k) => (
                  <div key={k[0]} className={`bg-white rounded-lg p-3 border border-slate-200 border-l-4 ${k[3]} shadow-xs`}>
                    <div className="text-[10px] font-bold text-slate-500 uppercase truncate">{k[0]}</div>
                    <div className="text-sm font-bold mt-0.5 truncate">{k[1]}</div>
                    <div className="text-[10px] text-slate-500 truncate">{k[2]}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
                  <div className="flex justify-between mb-3 pb-2 border-b border-slate-100"><h3 className="text-sm font-bold text-[var(--brand-primary)]">{lang === 'vi' ? 'Doanh số & KPI năm' : 'Sales & Annual KPI'}</h3><span className="text-[11px] bg-slate-100 px-2 py-0.5 rounded">Triệu VND</span></div>
                  <div className="h-60 relative"><canvas ref={refMaster} /></div>
                </div>
                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
                  <div className="flex justify-between mb-3 pb-2 border-b border-slate-100"><h3 className="text-sm font-bold text-[var(--brand-primary)]">{lang === 'vi' ? 'Tỷ trọng OEM vs Phụ tùng' : 'OEM vs Parts Share'}</h3><span className="text-[11px] bg-slate-100 px-2 py-0.5 rounded">%</span></div>
                  <div className="h-60 relative"><canvas ref={refSeg} /></div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
                  <div className="flex justify-between mb-3 pb-2 border-b border-slate-100"><h3 className="text-sm font-bold text-[var(--brand-primary)]">{lang === 'vi' ? 'So sánh theo Thương hiệu' : 'By Brand'}</h3><span className="text-[11px] bg-slate-100 px-2 py-0.5 rounded">Triệu VND</span></div>
                  <div className="h-60 relative"><canvas ref={refBrand} /></div>
                </div>
                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
                  <div className="flex justify-between mb-3 pb-2 border-b border-slate-100"><h3 className="text-sm font-bold text-[var(--brand-primary)]">{lang === 'vi' ? 'Doanh số theo Tỉnh / Khu vực' : 'Sales by Region'}</h3><span className="text-[11px] bg-slate-100 px-2 py-0.5 rounded">Triệu VND</span></div>
                  <div className="h-60 relative"><canvas ref={refProv} /></div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
                  <div className="flex justify-between mb-3 pb-2 border-b border-slate-100"><h3 className="text-sm font-bold text-[var(--brand-primary)]">{lang === 'vi' ? 'Phân bổ trạng thái dự án OEM' : 'OEM Project Status'}</h3><span className="text-[11px] bg-slate-100 px-2 py-0.5 rounded">Count</span></div>
                  <div className="h-60 relative"><canvas ref={refStatus} /></div>
                </div>
                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex flex-col">
                  <div className="flex flex-wrap justify-between gap-2 mb-3 pb-2 border-b border-slate-100">
                    <h3 className="text-sm font-bold text-[var(--brand-primary)]">{lang === 'vi' ? 'Trọng tâm điều hành' : 'Executive Focus'}</h3>
                    <div className="flex gap-1">
                      {([['stuck', lang === 'vi' ? 'Tắc nghẽn OEM' : 'Stuck OEM'], ['debt', lang === 'vi' ? 'Công nợ' : 'AR Debt'], ['prio', lang === 'vi' ? 'Ưu tiên Cao' : 'High Prio']] as const).map(([k, lbl]) => (
                        <button key={k} onClick={() => setFocusTab(k)} className={`px-2 py-1 text-[11px] font-semibold rounded ${focusTab === k ? 'bg-[var(--brand-primary)] text-white' : 'bg-blue-50 text-[var(--brand-primary)]'}`}>{lbl}</button>
                      ))}
                    </div>
                  </div>
                  <div className="h-60 overflow-y-auto text-xs">
                    {focusTab === 'stuck' && (dash.stuckOem.length === 0 ? <div className="text-emerald-600 p-4 font-medium">{lang === 'vi' ? 'Không có dự án OEM nào đang kẹt.' : 'No stuck OEM projects.'}</div> : (
                      <table className="w-full text-left"><thead><tr className="bg-slate-50 text-slate-600"><th className="p-2">Code</th><th className="p-2">Customer</th><th className="p-2">Status</th></tr></thead><tbody>{dash.stuckOem.map((r) => <tr key={r.id} className="border-t border-slate-100"><td className="p-2 font-bold text-[var(--brand-primary)]">{r.data[0]}</td><td className="p-2">{r.data[2] || r.data[3]}</td><td className="p-2">{r.data[9]}</td></tr>)}</tbody></table>
                    ))}
                    {focusTab === 'debt' && (dash.debts.length === 0 ? <div className="text-emerald-600 p-4 font-medium">{lang === 'vi' ? 'Không có công nợ chưa thanh toán.' : 'No unpaid receivables.'}</div> : (
                      <table className="w-full text-left"><thead><tr className="bg-slate-50 text-slate-600"><th className="p-2">Seg</th><th className="p-2">Code</th><th className="p-2">Status</th><th className="p-2 text-right">Amount</th></tr></thead><tbody>{dash.debts.slice(0, 6).map((d, i) => <tr key={i} className="border-t border-slate-100"><td className="p-2">{d.seg}</td><td className="p-2 font-bold">{d.code}</td><td className="p-2">{d.st}</td><td className="p-2 text-right font-bold">{fmtVnd(d.amt)}</td></tr>)}</tbody></table>
                    ))}
                    {focusTab === 'prio' && (dash.prioOem.length === 0 ? <div className="text-slate-400 p-4">{lang === 'vi' ? 'Không có dự án ưu tiên Cao.' : 'No high-priority projects.'}</div> : (
                      <table className="w-full text-left"><thead><tr className="bg-slate-50 text-slate-600"><th className="p-2">Code</th><th className="p-2">Customer</th><th className="p-2">Status</th></tr></thead><tbody>{dash.prioOem.map((r) => <tr key={r.id} className="border-t border-slate-100"><td className="p-2 font-bold text-[var(--brand-primary)]">{r.data[0]}</td><td className="p-2">{r.data[2] || r.data[3]}</td><td className="p-2">{r.data[9]}</td></tr>)}</tbody></table>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex justify-between"><h3 className="text-sm font-bold text-[var(--brand-primary)]">{lang === 'vi' ? 'Top 5 dự án OEM giá trị lớn nhất' : 'Top 5 OEM Projects'}</h3><span className="text-[11px] text-slate-500">PO</span></div>
                  <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="bg-slate-100 text-slate-600"><th className="p-2.5">Code</th><th className="p-2.5">Customer</th><th className="p-2.5">Status</th><th className="p-2.5 text-right">Value</th></tr></thead><tbody>{dash.topOem.length === 0 ? <tr><td colSpan={4} className="p-4 text-center text-slate-400">{t.empty}</td></tr> : dash.topOem.map((it, i) => <tr key={i} className="border-t border-slate-100"><td className="p-2.5 font-bold text-[var(--brand-primary)]">{it.code}</td><td className="p-2.5">{it.kh}</td><td className="p-2.5">{it.st}</td><td className="p-2.5 text-right font-bold">{fmtVnd(it.val)}</td></tr>)}</tbody></table></div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex justify-between"><h3 className="text-sm font-bold text-[var(--brand-primary)]">{lang === 'vi' ? 'Hạng mục sắp đến hạn (7 ngày tới)' : 'Upcoming Due (7 Days)'}</h3></div>
                  <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="bg-slate-100 text-slate-600"><th className="p-2.5">Type</th><th className="p-2.5">Code</th><th className="p-2.5">Title</th><th className="p-2.5">Due</th><th className="p-2.5 text-right">Left</th></tr></thead><tbody>{dash.upcoming.length === 0 ? <tr><td colSpan={5} className="p-4 text-center text-slate-400">{t.empty}</td></tr> : dash.upcoming.map((it, i) => <tr key={i} className="border-t border-slate-100"><td className="p-2.5">{it.type}</td><td className="p-2.5 font-bold">{it.code}</td><td className="p-2.5">{it.title}</td><td className="p-2.5">{it.due}</td><td className="p-2.5 text-right font-bold text-amber-700">{it.daysLeft}d</td></tr>)}</tbody></table></div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 font-bold text-sm text-[var(--brand-primary)]">{t.brandTable}</div>
                  <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="bg-slate-100 text-slate-600"><th className="p-2.5">{t.brandCode}</th><th className="p-2.5 text-right">DA</th><th className="p-2.5 text-right">Est</th><th className="p-2.5 text-right">PO OEM</th><th className="p-2.5 text-right">Parts</th><th className="p-2.5 text-right">Total</th></tr></thead><tbody>{Object.entries(dash.byBrand).map(([b, v]) => <tr key={b} className="border-t border-slate-100"><td className="p-2.5 font-bold text-[var(--brand-primary)]">{b}</td><td className="p-2.5 text-right">{v.projects}</td><td className="p-2.5 text-right">{fmtVnd(v.est)}</td><td className="p-2.5 text-right">{fmtVnd(v.po)}</td><td className="p-2.5 text-right">{fmtVnd(v.pt)}</td><td className="p-2.5 text-right font-bold text-[var(--brand-primary)]">{fmtVnd(v.po + v.pt)}</td></tr>)}</tbody></table></div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 font-bold text-sm text-[var(--brand-primary)]">{lang === 'vi' ? 'Phân tách theo Mảng kinh doanh' : 'Breakdown by Segment'}</div>
                  <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="bg-slate-100 text-slate-600"><th className="p-2.5">Segment</th><th className="p-2.5 text-right">Est</th><th className="p-2.5 text-right">Rev/PO (VND)</th><th className="p-2.5 text-right">USD</th><th className="p-2.5 text-right">%</th></tr></thead><tbody><tr className="border-t border-slate-100"><td className="p-2.5 font-bold text-[var(--brand-primary)]">OEM</td><td className="p-2.5 text-right">{fmtVnd(dash.viewEst)}</td><td className="p-2.5 text-right">{fmtVnd(dash.viewPo)}</td><td className="p-2.5 text-right">{fmtUsd(dash.viewPo)}</td><td className="p-2.5 text-right font-bold">{dash.oS}%</td></tr><tr className="border-t border-slate-100"><td className="p-2.5 font-bold text-[var(--brand-primary)]">{lang === 'vi' ? 'Phụ tùng xe máy' : 'Motorcycle Parts'}</td><td className="p-2.5 text-right">{fmtVnd(dash.viewPt)}</td><td className="p-2.5 text-right">{fmtVnd(dash.viewPt)}</td><td className="p-2.5 text-right">{fmtUsd(dash.viewPt)}</td><td className="p-2.5 text-right font-bold">{dash.pS}%</td></tr></tbody></table></div>
                </div>
              </div>
            </section>
          )}

          {/* TAB 2: HOẠT ĐỘNG KINH DOANH */}
          {activeTab === 'operations' && (
            <section className="space-y-4">
              <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-wrap gap-2">
                <button onClick={() => { setBizGroup('OEM'); setOpenKey('OEM_A'); }} className={`px-3.5 py-2 text-xs font-bold rounded-lg border ${bizGroup === 'OEM' ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]' : 'bg-white text-slate-700 border-slate-300'}`}>{t.oemGroup}</button>
                <button onClick={() => { setBizGroup('PT'); setOpenKey('PT_A'); }} className={`px-3.5 py-2 text-xs font-bold rounded-lg border ${bizGroup === 'PT' ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]' : 'bg-white text-slate-700 border-slate-300'}`}>{t.ptGroup}</button>
              </div>
              {renderAccordions(bizGroup === 'OEM' ? OEM_KEYS : PT_KEYS)}
            </section>
          )}

          {/* TAB 3: KẾ HOẠCH */}
          {activeTab === 'plan' && renderAccordions(KH_KEYS)}

          {/* TAB 4: THỐNG KÊ */}
          {activeTab === 'stats' && (
            <section className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <h2 className="text-sm font-bold text-[var(--brand-primary)] mb-3">{t.brandTable}</h2>
              <table className="w-full text-left text-xs">
                <thead><tr className="border-b bg-slate-50 text-slate-600"><th className="p-2.5">{t.brandCode}</th><th className="p-2.5 text-right">OEM</th><th className="p-2.5 text-right">OEM PO (VND)</th><th className="p-2.5 text-right">Parts (VND)</th><th className="p-2.5 text-right">Total (USD)</th></tr></thead>
                <tbody>{Object.entries(dash.byBrand).map(([code, v]) => <tr key={code} className="border-b border-slate-100"><td className="p-2.5 font-bold text-[var(--brand-primary)]">{code}</td><td className="p-2.5 text-right">{v.projects}</td><td className="p-2.5 text-right">{fmtVnd(v.po)}</td><td className="p-2.5 text-right">{fmtVnd(v.pt)}</td><td className="p-2.5 text-right font-semibold">{fmtUsd(v.po + v.pt)}</td></tr>)}</tbody>
              </table>
            </section>
          )}

          {/* TAB 5: QUẢN TRỊ & PHÂN QUYỀN */}
          {activeTab === 'admin' && (
            <section className="space-y-4">
              {profile?.role === 'ADMIN' && (
                <AdminBuilder
                  lang={lang}
                  companyId={profile.company_id}
                  schemas={dynSchemas}
                  profiles={allProfiles}
                  onRefresh={() => loadWorkspace(user.id)}
                />
              )}

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b font-bold text-sm text-[var(--brand-primary)]">{t.logsTitle}</div>
                <div className="overflow-x-auto max-h-80">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-600"><tr><th className="p-2">Time</th><th className="p-2">User</th><th className="p-2">Role</th><th className="p-2">Target</th><th className="p-2">Action</th><th className="p-2">Detail</th></tr></thead>
                    <tbody>{logs.length === 0 ? <tr><td colSpan={6} className="p-4 text-center text-slate-400">{t.empty}</td></tr> : logs.map((l) => <tr key={l.id} className="border-t border-slate-100"><td className="p-2 text-slate-500 whitespace-nowrap">{new Date(l.created_at).toLocaleString()}</td><td className="p-2 font-semibold">{l.user_name}</td><td className="p-2">{l.role}</td><td className="p-2 font-mono">{l.target}</td><td className="p-2"><span className="px-1.5 py-0.5 bg-blue-50 text-[var(--brand-primary)] rounded font-bold text-[10px]">{l.action}</span></td><td className="p-2 text-slate-600">{l.detail}</td></tr>)}</tbody>
                  </table>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Modal Thêm / Sửa dòng */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveRecord} className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-5 py-3.5 bg-[var(--brand-primary)] text-white flex justify-between items-center"><h3 className="font-bold text-sm">{SCHEMAS[modalKey].title[lang]}</h3><button type="button" onClick={() => setModalOpen(false)} className="text-lg">×</button></div>
            <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
              {getHeaders(modalKey).filter((h) => h.active).map((h) => (
                <div key={h.idx}>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">{h.label}</label>
                  {h.idx === SCHEMAS[modalKey].brandCol ? (
                    <select value={formVals[h.idx] || ''} onChange={(e) => updateField(h.idx, e.target.value)} className="w-full px-3 py-1.5 text-xs rounded-lg border border-emerald-300 bg-emerald-50">{brandCodes.map((c) => <option key={c} value={c}>{c}</option>)}</select>
                  ) : (
                    <input type="text" value={formVals[h.idx] || ''} onChange={(e) => updateField(h.idx, e.target.value)} className="w-full px-3 py-1.5 text-xs rounded-lg border border-emerald-300 bg-emerald-50" />
                  )}
                </div>
              ))}
            </div>
            <div className="px-5 py-3 border-t flex justify-end gap-2"><button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-lg font-semibold">{t.cancel}</button><button type="submit" className="px-5 py-2 text-xs bg-[var(--brand-primary)] text-white rounded-lg font-semibold">{t.save}</button></div>
          </form>
        </div>
      )}

      {/* Modal Xem chi tiết */}
      {viewRec && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-5 py-3.5 bg-[var(--brand-primary)] text-white flex justify-between items-center"><h3 className="font-bold text-sm">{SCHEMAS[viewRec.key].title[lang]}</h3><button onClick={() => setViewRec(null)} className="text-lg">×</button></div>
            <div className="p-4 overflow-y-auto divide-y divide-slate-100 text-xs">{getHeaders(viewRec.key).filter((h) => h.active).map((h) => <div key={h.idx} className="py-2 flex justify-between gap-3"><span className="text-slate-500 font-semibold">{h.label}</span><span className="font-medium text-right">{viewRec.data[h.idx] || '—'}</span></div>)}</div>
          </div>
        </div>
      )}

      {/* Modal Thêm thương hiệu */}
      {brandModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleAddBrand} className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-xl">
            <div className="px-5 py-3.5 bg-[var(--brand-primary)] text-white flex justify-between items-center"><h3 className="font-bold text-sm">{t.addBrand}</h3><button type="button" onClick={() => setBrandModalOpen(false)} className="text-lg">×</button></div>
            <div className="p-5 space-y-3">
              <input required placeholder="AD-TECHNO, TUONG-LAI..." value={newBrandCode} onChange={(e) => setNewBrandCode(e.target.value)} className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-emerald-50 font-bold uppercase" />
              <input placeholder={t.brandName} value={newBrandName} onChange={(e) => setNewBrandName(e.target.value)} className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-emerald-50" />
              <input type="number" placeholder={t.kpiMonth} value={newBrandKpi} onChange={(e) => setNewBrandKpi(e.target.value)} className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-emerald-50" />
              <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setBrandModalOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-lg">{t.cancel}</button><button type="submit" className="px-5 py-2 text-xs bg-emerald-600 text-white rounded-lg font-bold">{t.save}</button></div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
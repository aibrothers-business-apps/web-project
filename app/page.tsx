'use client';

import { useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { KH_KEYS, Lang, OEM_KEYS, PT_KEYS, SCHEMAS, UI_TEXT } from '@/lib/schemas';
import {
  ArRecord,
  Brand,
  Company,
  inTimeFilter,
  isDomestic,
  numVal,
  parseAnyDate,
  Profile,
  SysLog,
  TabKey,
} from '@/lib/arbiz-utils';
import AdminBuilder, { DynamicSchema } from '@/components/AdminBuilder';
import OverviewTab from '@/components/tabs/OverviewTab';
import DataAccordion from '@/components/shared/DataAccordion';
import RecordModals from '@/components/modals/RecordModals';
import ThemeSwitcher from '@/components/ThemeSwitcher';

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

            <ThemeSwitcher />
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
            <OverviewTab
              lang={lang}
              t={t}
              dash={dash}
              brandFilter={brandFilter}
              timeFilter={timeFilter}
              setTimeFilter={setTimeFilter}
              scopeFilter={scopeFilter}
              setScopeFilter={setScopeFilter}
              focusTab={focusTab}
              setFocusTab={setFocusTab}
              fmtVnd={fmtVnd}
              fmtUsd={fmtUsd}
            />
          )}

          {/* TAB 2: HOẠT ĐỘNG KINH DOANH */}
          {activeTab === 'operations' && (
            <section className="space-y-4">
              <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-wrap gap-2">
                <button onClick={() => { setBizGroup('OEM'); setOpenKey('OEM_A'); }} className={`px-3.5 py-2 text-xs font-bold rounded-lg border ${bizGroup === 'OEM' ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]' : 'bg-white text-slate-700 border-slate-300'}`}>{t.oemGroup}</button>
                <button onClick={() => { setBizGroup('PT'); setOpenKey('PT_A'); }} className={`px-3.5 py-2 text-xs font-bold rounded-lg border ${bizGroup === 'PT' ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]' : 'bg-white text-slate-700 border-slate-300'}`}>{t.ptGroup}</button>
              </div>
              <DataAccordion
                keys={bizGroup === 'OEM' ? OEM_KEYS : PT_KEYS}
                lang={lang}
                t={t}
                records={records}
                brandFilter={brandFilter}
                profile={profile}
                openKey={openKey}
                setOpenKey={setOpenKey}
                searchMap={searchMap}
                setSearchMap={setSearchMap}
                getHeaders={getHeaders}
                onAddOrEdit={openAddOrEdit}
                onView={(key, data) => setViewRec({ key, data })}
                onDelete={handleDeleteRecord}
              />
            </section>
          )}

          {/* TAB 3: KẾ HOẠCH */}
          {activeTab === 'plan' && (
            <DataAccordion
              keys={KH_KEYS}
              lang={lang}
              t={t}
              records={records}
              brandFilter={brandFilter}
              profile={profile}
              openKey={openKey}
              setOpenKey={setOpenKey}
              searchMap={searchMap}
              setSearchMap={setSearchMap}
              getHeaders={getHeaders}
              onAddOrEdit={openAddOrEdit}
              onView={(key, data) => setViewRec({ key, data })}
              onDelete={handleDeleteRecord}
            />
          )}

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

      <RecordModals
        lang={lang}
        t={t}
        getHeaders={getHeaders}
        brandCodes={brandCodes}
        modalOpen={modalOpen}
        setModalOpen={setModalOpen}
        modalKey={modalKey}
        formVals={formVals}
        onUpdateField={updateField}
        onSaveRecord={handleSaveRecord}
        viewRec={viewRec}
        setViewRec={setViewRec}
        brandModalOpen={brandModalOpen}
        setBrandModalOpen={setBrandModalOpen}
        newBrandCode={newBrandCode}
        setNewBrandCode={setNewBrandCode}
        newBrandName={newBrandName}
        setNewBrandName={setNewBrandName}
        newBrandKpi={newBrandKpi}
        setNewBrandKpi={setNewBrandKpi}
        onAddBrand={handleAddBrand}
      />
    </div>
  );
}
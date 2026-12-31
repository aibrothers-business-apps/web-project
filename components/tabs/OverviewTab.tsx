'use client';

import { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';
import { Lang } from '@/lib/schemas';
import { ArRecord } from '@/lib/arbiz-utils';

export type DashData = {
  viewCount: number;
  viewEst: number;
  viewPo: number;
  viewPt: number;
  viewTotal: number;
  oS: string;
  pS: string;
  kpiMonth: number;
  kpiYear: number;
  kpiPct: number;
  nsBudget: number;
  nsSpend: number;
  nsRemain: number;
  openIssues: number;
  overdue: Array<{ type: string; code: string; title: string; due: string; daysLate: number }>;
  upcoming: Array<{ type: string; code: string; title: string; due: string; daysLeft: number }>;
  byBrand: Record<string, { projects: number; est: number; po: number; pt: number }>;
  provSorted: Array<[string, number]>;
  stMap: Record<string, number>;
  topOem: Array<{ code: string; kh: string; st: string; val: number }>;
  stuckOem: ArRecord[];
  prioOem: ArRecord[];
  debts: Array<{ seg: string; code: string; st: string; amt: number }>;
};

interface OverviewTabProps {
  lang: Lang;
  t: Record<string, any>;
  dash: DashData;
  brandFilter: string;
  timeFilter: 'ALL' | 'YEAR' | 'QUARTER' | 'MONTH';
  setTimeFilter: (v: 'ALL' | 'YEAR' | 'QUARTER' | 'MONTH') => void;
  scopeFilter: 'ALL' | 'DOMESTIC' | 'INTL';
  setScopeFilter: (v: 'ALL' | 'DOMESTIC' | 'INTL') => void;
  focusTab: 'stuck' | 'debt' | 'prio';
  setFocusTab: (v: 'stuck' | 'debt' | 'prio') => void;
  fmtVnd: (n: number) => string;
  fmtUsd: (n: number) => string;
}

export default function OverviewTab({
  lang,
  t,
  dash,
  brandFilter,
  timeFilter,
  setTimeFilter,
  scopeFilter,
  setScopeFilter,
  focusTab,
  setFocusTab,
  fmtVnd,
  fmtUsd,
}: OverviewTabProps) {
  const refMaster = useRef<HTMLCanvasElement | null>(null);
  const refSeg = useRef<HTMLCanvasElement | null>(null);
  const refBrand = useRef<HTMLCanvasElement | null>(null);
  const refProv = useRef<HTMLCanvasElement | null>(null);
  const refStatus = useRef<HTMLCanvasElement | null>(null);
  const chartInsts = useRef<Record<string, Chart | null>>({});

  useEffect(() => {
    const destroy = (k: string) => {
      if (chartInsts.current[k]) {
        chartInsts.current[k]?.destroy();
        chartInsts.current[k] = null;
      }
    };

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

    return () => {
      Object.keys(chartInsts.current).forEach(destroy);
    };
  }, [dash, lang]);

  return (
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
  );
}
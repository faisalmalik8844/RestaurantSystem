import { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp, Calendar, BarChart2, DollarSign,
  ArrowUp, ArrowDown, Minus,
  ShoppingBag, Clock, Award, ChevronLeft, ChevronRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getHistory } from '../api';
import type { HistoryRecord } from '../api';

// ─── helpers ──────────────────────────────────────────────────────────────────
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
         a.getMonth()    === b.getMonth()    &&
         a.getDate()     === b.getDate();
}
function isSameMonth(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
         a.getMonth()    === b.getMonth();
}
function formatRs(n: number) { return `Rs. ${n.toLocaleString('en-PK', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`; }

// Trend arrow helper
function Trend({ current, previous }: { current: number; previous: number }) {
  if (previous === 0) return <span className="text-slate-400 text-xs flex items-center gap-0.5"><Minus size={11}/>—</span>;
  const pct = ((current - previous) / previous) * 100;
  const up  = pct >= 0;
  return (
    <span className={`text-xs font-bold flex items-center gap-0.5 ${up ? 'text-emerald-500' : 'text-red-500'}`}>
      {up ? <ArrowUp size={11}/> : <ArrowDown size={11}/>}
      {Math.abs(pct).toFixed(1)}%
    </span>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function SalesTab() {
  const [history, setHistory]     = useState<HistoryRecord[]>([]);
  const [loading, setLoading]     = useState(true);
  const [view, setView]           = useState<'daily' | 'monthly'>('daily');
  const [offset, setOffset]       = useState(0);

  const fetchData = async () => {
    setLoading(true);
    try { setHistory(await getHistory()); }
    catch { /* ignore */ }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  // ── Date anchors ─────────────────────────────────────────────────────────
  const anchorDate = useMemo(() => {
    const d = new Date();
    if (view === 'daily') {
      d.setDate(d.getDate() + offset);
    } else {
      d.setMonth(d.getMonth() + offset);
    }
    return d;
  }, [view, offset]);

  // ── Filter records ────────────────────────────────────────────────────────
  const currentRecords = useMemo(() =>
    history.filter(r => {
      const t = new Date(r.timestamp);
      return view === 'daily' ? isSameDay(t, anchorDate) : isSameMonth(t, anchorDate);
    }), [history, anchorDate, view]);

  // Previous period for comparison
  const prevDate = useMemo(() => {
    const d = new Date(anchorDate);
    if (view === 'daily') d.setDate(d.getDate() - 1);
    else d.setMonth(d.getMonth() - 1);
    return d;
  }, [anchorDate, view]);

  const prevRecords = useMemo(() =>
    history.filter(r => {
      const t = new Date(r.timestamp);
      return view === 'daily' ? isSameDay(t, prevDate) : isSameMonth(t, prevDate);
    }), [history, prevDate, view]);

  // ── KPIs ──────────────────────────────────────────────────────────────────
  const totalRevenue  = currentRecords.reduce((s, r) => s + r.total_amount, 0);
  const totalOrders   = currentRecords.length;
  const avgBill       = totalOrders > 0 ? totalRevenue / totalOrders : 0;
  const prevRevenue   = prevRecords.reduce((s, r) => s + r.total_amount, 0);
  const prevOrders    = prevRecords.length;
  const prevAvg       = prevOrders > 0 ? prevRevenue / prevOrders : 0;

  // Peak hour / day-of-week
  const hourBuckets = useMemo(() => {
    const buckets: Record<number, number> = {};
    currentRecords.forEach(r => {
      const h = new Date(r.timestamp).getHours();
      buckets[h] = (buckets[h] || 0) + r.total_amount;
    });
    return buckets;
  }, [currentRecords]);

  const peakHour = Object.entries(hourBuckets).sort((a,b) => b[1]-a[1])[0];

  // Top item by revenue this period
  const itemRevMap = useMemo(() => {
    const m: Record<string, number> = {};
    currentRecords.forEach(r => r.items.forEach(i => {
      m[i.item_name] = (m[i.item_name] || 0) + i.price * i.quantity;
    }));
    return m;
  }, [currentRecords]);
  const topItem = Object.entries(itemRevMap).sort((a,b) => b[1]-a[1])[0];

  // ── Monthly 6-month trend bars ─────────────────────────────────────────────
  const monthBars = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(); d.setMonth(d.getMonth() - (5 - i));
      const rev = history
        .filter(r => isSameMonth(new Date(r.timestamp), d))
        .reduce((s, r) => s + r.total_amount, 0);
      return { label: MONTHS[d.getMonth()], rev };
    });
  }, [history]);

  const maxBar = Math.max(...monthBars.map(b => b.rev), 1);

  // ── Daily 7-day strip ─────────────────────────────────────────────────────
  const dayStrip = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i));
      const rev = history
        .filter(r => isSameDay(new Date(r.timestamp), d))
        .reduce((s, r) => s + r.total_amount, 0);
      const label = i === 6 ? 'Today' : ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()];
      return { label, rev, isToday: i === 6 };
    });
  }, [history]);
  const maxDay = Math.max(...dayStrip.map(b => b.rev), 1);

  // ── Period label ─────────────────────────────────────────────────────────
  const periodLabel = view === 'daily'
    ? offset === 0 ? 'Today'
      : offset === -1 ? 'Yesterday'
      : startOfDay(anchorDate).toLocaleDateString('en-PK', { weekday:'short', month:'short', day:'numeric' })
    : offset === 0 ? 'This Month'
      : offset === -1 ? 'Last Month'
      : `${MONTHS[anchorDate.getMonth()]} ${anchorDate.getFullYear()}`;

  // ─────────────────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="flex flex-col items-center justify-center h-full gap-4">
      <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"/>
      <p className="text-slate-400 text-sm font-medium">Loading sales data…</p>
    </div>
  );

  return (
    <div className="flex flex-col h-full overflow-y-auto pb-10 animate-fade-in-up" style={{ scrollbarWidth:'thin' }}>

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="mb-6 flex items-start justify-between gap-4 shrink-0">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Sales Analytics
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
            Real-time daily &amp; monthly revenue breakdown
          </p>
        </div>

        {/* Controls row */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
          {/* View toggle */}
          <div className="flex bg-slate-100 dark:bg-slate-800 rounded-xl p-1 gap-0.5">
            {(['daily','monthly'] as const).map(v => (
              <button
                key={v}
                onClick={() => { setView(v); setOffset(0); }}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 capitalize ${
                  view === v
                    ? 'bg-white dark:bg-slate-700 text-orange-500 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white'
                }`}
              >{v}</button>
            ))}
          </div>

          {/* Period navigator */}
          <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-1.5">
            <button onClick={() => setOffset(o => o - 1)} className="p-0.5 text-slate-400 hover:text-orange-500 transition-colors">
              <ChevronLeft size={15}/>
            </button>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200 px-2 min-w-[90px] text-center">
              {periodLabel}
            </span>
            <button
              onClick={() => setOffset(o => Math.min(0, o + 1))}
              disabled={offset === 0}
              className="p-0.5 text-slate-400 hover:text-orange-500 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronRight size={15}/>
            </button>
          </div>
        </div>
      </div>

      {/* ── KPI Cards ─────────────────────────────────────────────────────── */}
      <motion.div 
        initial="hidden"
        animate="visible"
        variants={{
          hidden: { opacity: 0 },
          visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
        }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6 shrink-0"
      >
        {[
          {
            label: 'Total Revenue',
            value: formatRs(totalRevenue),
            prev: prevRevenue,
            cur: totalRevenue,
            icon: DollarSign,
            color: 'from-orange-500 to-amber-400',
            shadow: 'shadow-orange-500/20',
          },
          {
            label: 'Orders Settled',
            value: totalOrders.toString(),
            prev: prevOrders,
            cur: totalOrders,
            icon: ShoppingBag,
            color: 'from-blue-500 to-cyan-400',
            shadow: 'shadow-blue-500/20',
          },
          {
            label: 'Avg Bill Size',
            value: formatRs(avgBill),
            prev: prevAvg,
            cur: avgBill,
            icon: BarChart2,
            color: 'from-purple-500 to-pink-400',
            shadow: 'shadow-purple-500/20',
          },
          {
            label: 'Peak Hour',
            value: peakHour ? `${peakHour[0]}:00–${parseInt(peakHour[0])+1}:00` : '—',
            prev: 0,
            cur: 0,
            icon: Clock,
            color: 'from-teal-500 to-green-400',
            shadow: 'shadow-teal-500/20',
            noTrend: true,
          },
        ].map((kpi, i) => {
          const Icon = kpi.icon;
          return (
            <motion.div 
              key={i} 
              variants={{
                hidden: { opacity: 0, scale: 0.95 },
                visible: { opacity: 1, scale: 1 }
              }}
              whileHover={{ y: -4, boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)" }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm transition-colors"
            >
              <div className="flex items-start justify-between mb-3">
                <div className={`p-2.5 rounded-xl bg-gradient-to-br ${kpi.color} text-white shadow-md ${kpi.shadow}`}>
                  <Icon size={16}/>
                </div>
                {!kpi.noTrend && <Trend current={kpi.cur} previous={kpi.prev}/>}
              </div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1">
                {kpi.label}
              </p>
              <p className="text-xl font-black text-slate-900 dark:text-white leading-none">
                {kpi.value}
              </p>
              {!kpi.noTrend && (
                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5">
                  vs prev period: {formatRs(kpi.prev)}
                </p>
              )}
            </motion.div>
          );
        })}
      </motion.div>

      {/* ── Charts Row ────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6 shrink-0">

        {/* 7-day bar strip */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <TrendingUp size={15} className="text-orange-500"/>
              {view === 'daily' ? 'Last 7 Days Revenue' : '6-Month Trend'}
            </h3>
          </div>
          {view === 'daily' ? (
            <div className="flex items-end gap-2 h-40">
              <AnimatePresence mode="wait">
                {dayStrip.map((d, i) => (
                  <div key={`d-${i}`} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                    <span className="text-[9px] text-slate-400 dark:text-slate-500 font-medium">
                      {d.rev > 0 ? formatRs(d.rev).replace('Rs. ','') : ''}
                    </span>
                    <motion.div 
                      initial={{ height: "4%" }}
                      animate={{ height: `${Math.max((d.rev / maxDay) * 100, 4)}%` }}
                      transition={{ duration: 0.8, ease: "easeOut", delay: i * 0.05 }}
                      className="w-full rounded-t-lg relative overflow-hidden"
                      style={{ background: d.isToday ? 'linear-gradient(to top, #f97316, #fbbf24)' : '' }}
                    >
                      {!d.isToday && (
                        <div className="absolute inset-0 bg-slate-200 dark:bg-slate-700"/>
                      )}
                    </motion.div>
                    <span className={`text-[10px] font-bold ${d.isToday ? 'text-orange-500' : 'text-slate-400 dark:text-slate-500'}`}>
                      {d.label}
                    </span>
                  </div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="flex items-end gap-2 h-40">
              <AnimatePresence mode="wait">
                {monthBars.map((m, i) => (
                  <div key={`m-${i}`} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                    <span className="text-[9px] text-slate-400 dark:text-slate-500 font-medium">
                      {m.rev > 0 ? formatRs(m.rev).replace('Rs. ','') : ''}
                    </span>
                    <motion.div
                      initial={{ height: "4%" }}
                      animate={{ height: `${Math.max((m.rev / maxBar) * 100, 4)}%` }}
                      transition={{ duration: 0.8, ease: "easeOut", delay: i * 0.05 }}
                      className="w-full rounded-t-lg relative overflow-hidden"
                    >
                      <div className={`absolute inset-0 rounded-t-lg ${i === monthBars.length-1 ? 'bg-gradient-to-t from-orange-500 to-amber-400' : 'bg-slate-200 dark:bg-slate-700'}`}/>
                    </motion.div>
                    <span className={`text-[10px] font-bold ${i === monthBars.length-1 ? 'text-orange-500' : 'text-slate-400 dark:text-slate-500'}`}>
                      {m.label}
                    </span>
                  </div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Top Seller Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col gap-4">
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
            <Award size={15} className="text-orange-500"/>
            Top Sellers — {periodLabel}
          </h3>
          {Object.keys(itemRevMap).length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-slate-400 dark:text-slate-500 text-sm text-center">No sales recorded for this period.</p>
            </div>
          ) : (
            <div className="space-y-2.5 overflow-y-auto flex-1" style={{ scrollbarWidth:'thin' }}>
              {Object.entries(itemRevMap)
                .sort((a,b) => b[1]-a[1])
                .slice(0, 6)
                .map(([name, rev], i) => {
                  const pct = (rev / (topItem?.[1] || 1)) * 100;
                  return (
                    <div key={name}>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[65%]">
                          {i === 0 && <span className="mr-1">🥇</span>}
                          {i === 1 && <span className="mr-1">🥈</span>}
                          {i === 2 && <span className="mr-1">🥉</span>}
                          {name}
                        </span>
                        <span className="text-xs font-bold text-orange-500 shrink-0">{formatRs(rev)}</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 1, ease: "easeOut" }}
                          className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400"
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </div>

      {/* ── Transaction Log ───────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm shrink-0">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
            <Calendar size={14} className="text-orange-500"/>
            Transactions — {periodLabel}
            <span className="text-xs font-medium text-slate-400">({currentRecords.length})</span>
          </h3>
        </div>
        {currentRecords.length === 0 ? (
          <div className="py-16 text-center">
            <ShoppingBag size={36} className="mx-auto text-slate-300 dark:text-slate-700 mb-3"/>
            <p className="text-slate-500 dark:text-slate-400 font-semibold">No transactions</p>
            <p className="text-slate-400 dark:text-slate-500 text-sm mt-1">No orders settled in this period.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {currentRecords
              .slice()
              .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
              .map(r => (
                <div key={r.id} className="flex items-center justify-between px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500 shrink-0">
                      <span className="text-xs font-extrabold">T{r.table_number}</span>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-white">
                        Table #{r.table_number} · {r.items.length} item{r.items.length !== 1 ? 's' : ''}
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">
                        {new Date(r.timestamp).toLocaleTimeString('en-PK', { hour:'2-digit', minute:'2-digit' })}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-extrabold text-orange-500">{formatRs(r.total_amount)}</span>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

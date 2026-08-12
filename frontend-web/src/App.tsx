import { useState, useEffect } from 'react';
import {
  Utensils,
  Grid,
  Receipt,
  History,
  Sun,
  Moon,
  TrendingUp,
  ChefHat,
  Wifi,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import MenuTab from './components/MenuTab';
import TablesTab from './components/TablesTab';
import BillingTab from './components/BillingTab';
import HistoryTab from './components/HistoryTab';
import SalesTab from './components/SalesTab';

type Tab = 'menu' | 'tables' | 'billing' | 'history' | 'sales';

const TABS = [
  { id: 'menu', label: 'Dishes Menu', icon: Utensils, desc: 'Manage kitchen menu' },
  { id: 'tables', label: 'Tables Status', icon: Grid, desc: 'Monitor dining tables' },
  { id: 'billing', label: 'Billing & Checkout', icon: Receipt, desc: 'Process payments' },
  { id: 'history', label: 'Checkout History', icon: History, desc: 'View past orders' },
  { id: 'sales', label: 'Sales Analytics', icon: TrendingUp, desc: 'Revenue insights' },
] as const;

function LiveClock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="text-right">
      <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
        {time.toLocaleDateString('en-PK', { weekday: 'short', month: 'short', day: 'numeric' })}
      </p>
      <p className="text-sm font-black text-slate-700 dark:text-white tabular-nums">
        {time.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
      </p>
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('menu');
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [activeTableForBilling, setActiveTableForBilling] = useState<number | null>(null);

  useEffect(() => {
    const root = window.document.documentElement;
    darkMode ? root.classList.add('dark') : root.classList.remove('dark');
  }, [darkMode]);

  const handleNavigateToBilling = (tableNo: number) => {
    setActiveTableForBilling(tableNo);
    setActiveTab('billing');
  };

  const activeTabInfo = TABS.find(t => t.id === activeTab)!;
  const ActiveIcon = activeTabInfo.icon;

  return (
    <div className="flex h-screen w-screen overflow-hidden font-sans relative
         bg-[#f0f4fa] dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-300">

      {/* ── Background Decorative Orbs ───────────────────────────────────── */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 -left-32 w-[500px] h-[500px] rounded-full bg-orange-500/5 dark:bg-orange-500/8 blur-3xl animate-float-slow" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[600px] rounded-full bg-blue-500/5 dark:bg-blue-500/8 blur-3xl animate-float-delayed" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full bg-purple-500/3 dark:bg-purple-500/5 blur-3xl" />
      </div>

      {/* ── Premium Sidebar ─────────────────────────────────────────────── */}
      <aside className="relative w-72 shrink-0 flex flex-col justify-between z-10
                        bg-white/80 dark:bg-slate-900/90 backdrop-blur-xl
                        border-r border-slate-200/70 dark:border-slate-800/80
                        transition-colors duration-300">

        {/* Subtle inner gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-orange-500/3 via-transparent to-transparent pointer-events-none rounded-r-none" />

        <div className="relative flex flex-col h-full p-5">

          {/* ── Logo Block ──────────────────────────────────────────────── */}
          <div className="mb-8">
            <div className="flex items-center gap-3.5 px-2">
              {/* Icon with glowing ring */}
              <div className="relative shrink-0">
                <div className="absolute inset-0 rounded-2xl bg-orange-500/30 blur-md scale-110" />
                <div className="relative w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-500 rounded-2xl flex items-center justify-center shadow-lg shadow-orange-500/30">
                  <ChefHat size={24} className="text-white" />
                </div>
              </div>
              <div>
                <h1 className="font-black text-base leading-tight tracking-tight text-slate-900 dark:text-white">
                  FAISSY's
                </h1>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold tracking-wide uppercase">
                  Restaurant
                </p>
              </div>
            </div>

            {/* Online status badge */}
            <div className="mt-4 mx-2 flex items-center gap-2 px-3 py-2 bg-emerald-500/10 dark:bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
              <Wifi size={12} className="text-emerald-500" />
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">System Online</span>
              <span className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            </div>
          </div>

          {/* Divider label */}
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-600 px-3 mb-2">
            Navigation
          </p>

          {/* ── Nav Links ────────────────────────────────────────────────── */}
          <nav className="flex flex-col gap-1 flex-1">
            {TABS.map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <motion.button
                  key={tab.id}
                  whileHover={{ scale: 1.015, x: 3 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setActiveTab(tab.id as Tab);
                    if (tab.id !== 'billing') setActiveTableForBilling(null);
                  }}
                  className={`relative w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all duration-200 group ${isActive
                      ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg shadow-orange-500/25'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                  {/* Active left accent bar */}
                  {isActive && (
                    <motion.span
                      layoutId="activeBar"
                      className="absolute -left-5 top-1/2 -translate-y-1/2 w-1 h-7 bg-white/40 rounded-r-full"
                    />
                  )}

                  {/* Icon container */}
                  <div className={`flex items-center justify-center w-8 h-8 rounded-xl transition-all duration-200 ${isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:bg-orange-500/10 group-hover:text-orange-500'
                    }`}>
                    <Icon size={16} />
                  </div>

                  <div className="flex flex-col items-start min-w-0">
                    <span className="leading-tight">{tab.label}</span>
                    {!isActive && (
                      <span className="text-[10px] font-normal text-slate-400 dark:text-slate-600 leading-tight opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        {tab.desc}
                      </span>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </nav>

          {/* ── Footer ─────────────────────────────────────────────────── */}
          <div className="mt-4">
            <div className="h-px bg-gradient-to-r from-transparent via-slate-200 dark:via-slate-700/60 to-transparent mb-4" />

            {/* Dark mode toggle */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setDarkMode(!darkMode)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-semibold
                         text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60
                         hover:text-slate-900 dark:hover:text-white transition-colors duration-200"
            >
              <span className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors duration-200 ${darkMode ? 'bg-amber-500/10 text-amber-500' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}>
                  {darkMode ? <Sun size={16} /> : <Moon size={16} />}
                </div>
                <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
              </span>
              {/* Toggle pill */}
              <div className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-300 ${darkMode ? 'bg-orange-500' : 'bg-slate-300 dark:bg-slate-600'}`}>
                <motion.div
                  animate={{ x: darkMode ? 20 : 0 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  className="w-4 h-4 rounded-full bg-white shadow-sm"
                />
              </div>
            </motion.button>

            {/* Version tag */}
            <p className="text-center text-[10px] text-slate-300 dark:text-slate-700 font-medium mt-3 tracking-wider">
              v1.0.0 · Faissal Malik
            </p>
          </div>
        </div>
      </aside>

      {/* ── Main Content ─────────────────────────────────────────────────── */}
      <main className="relative flex-1 flex flex-col overflow-hidden z-10">

        {/* Top Header Bar */}
        <header className="shrink-0 h-16 flex items-center justify-between px-8
                           bg-white/60 dark:bg-slate-900/60 backdrop-blur-md
                           border-b border-slate-200/70 dark:border-slate-800/70
                           transition-colors duration-300">
          {/* Left: current tab name + breadcrumb */}
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/20`}>
              <ActiveIcon size={16} />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900 dark:text-white leading-tight">
                {activeTabInfo.label}
              </h2>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium leading-tight">
                {activeTabInfo.desc}
              </p>
            </div>
          </div>

          {/* Right: live clock */}
          <LiveClock />
        </header>

        {/* Tab Content */}
        <div className="flex-1 overflow-hidden relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="absolute inset-0 p-6 md:p-8 flex flex-col overflow-hidden"
            >
              {activeTab === 'menu' && <MenuTab />}
              {activeTab === 'tables' && <TablesTab onNavigateToBilling={handleNavigateToBilling} />}
              {activeTab === 'billing' && <BillingTab initialTableNo={activeTableForBilling} />}
              {activeTab === 'history' && <HistoryTab />}
              {activeTab === 'sales' && <SalesTab />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { 
  History, 
  ChevronDown, 
  Calendar, 
  CircleDollarSign, 
  TrendingUp,
  FolderOpen
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getHistory } from '../api';
import type { HistoryRecord } from '../api';

export default function HistoryTab() {
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const data = await getHistory();
      setHistory(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleString();
    } catch {
      return isoString;
    }
  };

  const toggleExpand = (id: number) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  const getStatistics = () => {
    const totalBills = history.length;
    const totalRevenue = history.reduce((sum, item) => sum + item.total_amount, 0);
    const averageBill = totalBills > 0 ? totalRevenue / totalBills : 0;
    return { totalBills, totalRevenue, averageBill };
  };

  const stats = getStatistics();

  return (
    <div className="flex flex-col h-full pb-10 animate-fade-in-up">
      
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Settled Checkouts Archive
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
          View full records of settled tables, order descriptions, and generated revenue.
        </p>
      </div>

      {loading ? (
        <div className="flex-1 flex flex-col justify-center items-center py-20">
          <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 mt-4 text-sm font-medium">Loading settled transaction archives...</p>
        </div>
      ) : history.length === 0 ? (
        <div className="flex-1 flex flex-col justify-center items-center py-20 bg-white/60 dark:bg-slate-900/60 backdrop-blur-sm rounded-3xl border border-slate-200 dark:border-slate-800 border-dashed p-10">
          <FolderOpen size={48} className="text-slate-300 dark:text-slate-700 mb-4" />
          <p className="text-slate-500 dark:text-slate-400 font-semibold text-lg">Archive is currently empty</p>
          <p className="text-slate-400 dark:text-slate-500 text-sm mt-1">No settled checkouts have been recorded in the system yet.</p>
        </div>
      ) : (
        <div className="space-y-6 overflow-y-auto pr-1">
          {/* Statistical overview cards */}
          <motion.div 
            initial="hidden"
            animate="visible"
            variants={{
              hidden: { opacity: 0 },
              visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
            }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            {[
              { label: 'Total Settled Bills', val: stats.totalBills, icon: Calendar, color: 'text-blue-500 bg-blue-500/10' },
              { label: 'Accrued Revenue', val: `Rs. ${stats.totalRevenue.toFixed(2)}`, icon: CircleDollarSign, color: 'text-emerald-500 bg-emerald-500/10' },
              { label: 'Average Bill Amount', val: `Rs. ${stats.averageBill.toFixed(2)}`, icon: TrendingUp, color: 'text-orange-500 bg-orange-500/10' },
            ].map((stat, idx) => {
              const Icon = stat.icon;
              return (
                <motion.div 
                  key={idx} 
                  variants={{
                    hidden: { opacity: 0, y: 20 },
                    visible: { opacity: 1, y: 0 }
                  }}
                  className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 shadow-sm flex items-center gap-4 transition-colors duration-300"
                >
                  <div className={`p-3 rounded-xl shrink-0 ${stat.color}`}>
                    <Icon size={20} />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      {stat.label}
                    </p>
                    <p className="text-xl font-black text-slate-900 dark:text-white mt-1">
                      {stat.val}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>

          {/* History log cards */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2 px-1">
              Checkout Archive Log
            </h3>
            
            <motion.div 
              initial="hidden"
              animate="visible"
              variants={{
                hidden: { opacity: 0 },
                visible: { opacity: 1, transition: { staggerChildren: 0.05, delayChildren: 0.2 } }
              }}
              className="space-y-4"
            >
              {history.map(record => {
                const isExpanded = expandedId === record.id;
                return (
                  <motion.div 
                    layout
                    key={record.id} 
                    variants={{
                      hidden: { opacity: 0, x: -20 },
                      visible: { opacity: 1, x: 0 }
                    }}
                    className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 rounded-2xl shadow-sm overflow-hidden transition-colors duration-200"
                  >
                    <button
                      onClick={() => toggleExpand(record.id)}
                      className="w-full flex items-center justify-between p-5 text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors duration-150"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/15 flex items-center justify-center text-orange-500 shrink-0">
                          <History size={18} />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-white text-base">
                            Table #{record.table_number}
                          </h4>
                          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                            {formatDate(record.timestamp)}
                          </p>
                        </div>
                      </div>
  
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                            Total Paid
                          </span>
                          <span className="text-lg font-black text-orange-500">
                            Rs. {record.total_amount.toFixed(2)}
                          </span>
                        </div>
                        <motion.div 
                          initial={false}
                          animate={{ rotate: isExpanded ? 180 : 0 }}
                          className="text-slate-400"
                        >
                          <ChevronDown size={18} />
                        </motion.div>
                      </div>
                    </button>
  
                    {/* Collapsible item details */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div 
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="px-5 border-t border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/20 overflow-hidden"
                        >
                          <div className="pt-4 pb-5">
                            <h5 className="text-[10px] font-bold uppercase tracking-wider text-orange-500 mb-3">
                              Dishes Summary
                            </h5>
                            <div className="divide-y divide-slate-100 dark:divide-slate-700 space-y-1">
                              {record.items.map(dish => (
                                <div key={dish.id} className="flex justify-between py-2 text-sm font-medium">
                                  <span className="text-slate-800 dark:text-slate-200">{dish.item_name}</span>
                                  <div className="flex gap-8">
                                    <span className="text-slate-500 dark:text-slate-400">x{dish.quantity}</span>
                                    <span className="font-semibold text-slate-900 dark:text-white min-w-[80px] text-right">
                                      Rs. {(dish.price * dish.quantity).toFixed(2)}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </motion.div>
          </div>
        </div>
      )}
    </div>
  );
}

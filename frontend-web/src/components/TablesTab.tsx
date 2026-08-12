import { useState, useEffect } from 'react';
import { 
  Users, 
  ChevronRight, 
  RotateCw, 
  HelpCircle,
  TrendingUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getTables } from '../api';
import type { TableStatus } from '../api';

interface TablesTabProps {
  onNavigateToBilling: (tableNo: number) => void;
}

export default function TablesTab({ onNavigateToBilling }: TablesTabProps) {
  const [tables, setTables] = useState<TableStatus[]>([]);
  const [selectedTable, setSelectedTable] = useState<TableStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchTables = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const data = await getTables();
      setTables(data);
      
      // Refresh currently selected table details
      if (selectedTable) {
        const updated = data.find(t => t.table_number === selectedTable.table_number);
        if (updated) setSelectedTable(updated);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTables();

    // Auto poll status every 5 seconds
    const interval = setInterval(() => {
      fetchTables(false);
    }, 5000);

    return () => clearInterval(interval);
  }, [selectedTable]);

  const handleManualRefresh = () => {
    setRefreshing(true);
    fetchTables(true);
  };

  const getTableBillTotal = (table: TableStatus) => {
    return table.orders.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  };

  return (
    <div className="flex gap-8 h-full animate-fade-in-up">
      {/* Left Tables Grid */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Dining Tables Status
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
              Monitor occupied tables, inspect kitchen orders, and process payments.
            </p>
          </div>
          <button
            onClick={handleManualRefresh}
            className="flex items-center gap-2 px-4 py-2.5 bg-white/70 dark:bg-slate-900/70 backdrop-blur-sm border border-slate-200/80 dark:border-slate-800/80 text-slate-700 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-850 hover:text-slate-900 dark:hover:text-white rounded-xl text-sm font-semibold transition-all duration-200 shadow-sm"
          >
            <RotateCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>

        {loading && tables.length === 0 ? (
          <div className="flex-1 flex flex-col justify-center items-center py-20">
            <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-400 mt-4 text-sm font-medium">Loading restaurant table grid...</p>
          </div>
        ) : (
          /* Table Grid Layout */
          <motion.div 
            initial="hidden"
            animate="visible"
            variants={{
              hidden: { opacity: 0 },
              visible: { opacity: 1, transition: { staggerChildren: 0.05 } }
            }}
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6 overflow-y-auto pr-1 pb-10"
          >
            {tables.map(table => {
              const isSelected = selectedTable?.table_number === table.table_number;
              const totalAmount = getTableBillTotal(table);

              return (
                <motion.button
                  key={table.table_number}
                  variants={{
                    hidden: { opacity: 0, scale: 0.9, y: 15 },
                    visible: { opacity: 1, scale: 1, y: 0 }
                  }}
                  whileHover={{ scale: 1.05, y: -4, boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)" }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSelectedTable(table)}
                  className={`relative aspect-[1.1] border rounded-2xl p-4 flex flex-col justify-between items-start transition-colors duration-300 ${
                    table.is_occupied
                      ? 'bg-gradient-to-br from-orange-500 to-amber-600 border-orange-500 text-white shadow-lg shadow-orange-500/15'
                      : 'bg-white/60 dark:bg-slate-900/60 backdrop-blur-sm border-slate-200/60 dark:border-slate-800/60 text-slate-900 dark:text-white hover:border-slate-300 dark:hover:border-slate-700'
                  } ${
                    isSelected ? 'ring-4 ring-emerald-500/50 scale-102 border-emerald-500' : ''
                  }`}
                >
                  {/* Status Indicator */}
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-extrabold uppercase tracking-wider">
                      Table {table.table_number}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2.5 h-2.5 rounded-full ${
                        table.is_occupied 
                          ? 'bg-white animate-pulse' 
                          : 'bg-emerald-500'
                      }`} />
                    </div>
                  </div>

                  {/* Card Content Details */}
                  <div className="mt-4">
                    {table.is_occupied ? (
                      <div className="text-left">
                        <div className="flex items-center gap-1 text-[11px] font-bold text-orange-100 uppercase tracking-wide">
                          <Users size={12} />
                          <span>{table.orders.length} Dishes</span>
                        </div>
                        <p className="text-lg font-black mt-1">
                          Rs. {totalAmount.toFixed(2)}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide">
                        Vacant
                      </p>
                    )}
                  </div>

                  {/* Active Selection Badge */}
                  {isSelected && (
                    <motion.div 
                      layoutId="activeSelection"
                      className="absolute -top-2 -right-2 bg-emerald-500 text-white p-1 rounded-full shadow-md"
                    >
                      <ChevronRight size={12} />
                    </motion.div>
                  )}
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </div>

      {/* Right Table Inspector Side-Drawer */}
      <div className="w-96 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex flex-col justify-between transition-colors duration-300 shrink-0 z-10">
        <div>
          {/* Header */}
          <div className="flex items-center justify-between pb-5 border-b border-slate-150 dark:border-slate-850 mb-6">
            <h3 className="font-bold text-slate-900 dark:text-white text-lg flex items-center gap-2">
              <Users size={20} className="text-orange-500" />
              <span>Table Inspector</span>
            </h3>
            {selectedTable && (
              <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded ${
                selectedTable.is_occupied ? 'bg-orange-500 text-white' : 'bg-emerald-500 text-white'
              }`}>
                {selectedTable.is_occupied ? 'Occupied' : 'Vacant'}
              </span>
            )}
          </div>

          {/* Details Content */}
          <AnimatePresence mode="wait">
            {selectedTable ? (
              <motion.div
                key={selectedTable.table_number}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
              >
                <div className="mb-6">
                  <h4 className="text-2xl font-black text-slate-900 dark:text-white">
                    Table #{selectedTable.table_number}
                  </h4>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 font-semibold">
                    Review active orders and manage checkouts.
                  </p>
                </div>
  
                {selectedTable.is_occupied ? (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Active Kitchen Orders
                      </span>
                    </div>
  
                    {/* Order list */}
                    <motion.div 
                      initial="hidden"
                      animate="visible"
                      variants={{
                        hidden: { opacity: 0 },
                        visible: { opacity: 1, transition: { staggerChildren: 0.05 } }
                      }}
                      className="space-y-3 max-h-[300px] overflow-y-auto pr-1"
                    >
                      {selectedTable.orders.map(item => (
                        <motion.div 
                          key={item.id} 
                          variants={{
                            hidden: { opacity: 0, x: 10 },
                            visible: { opacity: 1, x: 0 }
                          }}
                          className="flex items-center justify-between bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-100 dark:border-slate-850"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {item.item_name}
                            </p>
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                              Rs. {item.price.toFixed(2)} each
                            </p>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-xs font-bold text-orange-500 bg-orange-500/5 px-2 py-1 rounded">
                              x{item.quantity}
                            </span>
                            <span className="text-sm font-black text-slate-900 dark:text-white min-w-[70px] text-right">
                              Rs. {(item.price * item.quantity).toFixed(2)}
                            </span>
                          </div>
                        </motion.div>
                      ))}
                    </motion.div>
  
                    {/* Subtotal cost row */}
                    <div className="mt-8 pt-5 border-t border-slate-150 dark:border-slate-850 flex justify-between items-center">
                      <span className="text-sm text-slate-550 dark:text-slate-400 font-semibold flex items-center gap-1.5">
                        <TrendingUp size={16} className="text-orange-500" />
                        <span>Order Subtotal:</span>
                      </span>
                      <span className="text-xl font-black text-orange-500">
                        Rs. {getTableBillTotal(selectedTable).toFixed(2)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="py-12 text-center border-2 border-dashed border-slate-100 dark:border-slate-850 rounded-2xl p-6">
                    <p className="text-sm text-slate-400 dark:text-slate-500 font-medium">
                      This table is currently vacant. You can place a new order on this table from the Dishes Menu tab.
                    </p>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div 
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="py-20 text-center border-2 border-dashed border-slate-100 dark:border-slate-850 rounded-2xl p-6"
              >
                <HelpCircle size={40} className="mx-auto text-slate-300 dark:text-slate-700 mb-4" />
                <p className="text-sm text-slate-400 dark:text-slate-500 font-medium">
                  Select any dining table from the grid to inspect its live orders, check status, and proceed to checkout.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Action button */}
        {selectedTable && selectedTable.is_occupied && (
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onNavigateToBilling(selectedTable.table_number)}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3.5 rounded-2xl transition-colors duration-200 shadow-lg shadow-emerald-500/20"
          >
            Go to Billing & Checkout
          </motion.button>
        )}
      </div>
    </div>
  );
}

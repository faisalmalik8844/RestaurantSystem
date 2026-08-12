import { useState, useEffect } from 'react';
import { 
  Receipt, 
  CreditCard, 
  CheckCircle,
  HelpCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getBill, checkout } from '../api';
import type { BillData } from '../api';

interface BillingTabProps {
  initialTableNo: number | null;
}

export default function BillingTab({ initialTableNo }: BillingTabProps) {
  const [tableNo, setTableNo] = useState<number | null>(initialTableNo);
  const [guestsInput, setGuestsInput] = useState<string>('1');
  const [bill, setBill] = useState<BillData | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Load bill when table number changes
  const fetchBillData = async (table: number, guestsCount: string) => {
    setLoading(true);
    setErrorMessage('');
    try {
      const g = parseInt(guestsCount);
      const data = await getBill(table, g > 1 ? g : undefined);
      setBill(data);
    } catch (err: any) {
      console.error(err);
      setBill(null);
      setErrorMessage(err.message || 'No active orders found for this table.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialTableNo) {
      setTableNo(initialTableNo);
    }
  }, [initialTableNo]);

  useEffect(() => {
    if (tableNo) {
      fetchBillData(tableNo, guestsInput);
    } else {
      setBill(null);
      setErrorMessage('');
    }
  }, [tableNo]);

  const handleCalculateSplit = () => {
    if (tableNo) {
      fetchBillData(tableNo, guestsInput);
    }
  };

  const handleCheckout = async () => {
    if (!tableNo) return;

    setCheckingOut(true);
    try {
      const res = await checkout(tableNo);
      setToastMsg(`Checkout successful for Table ${tableNo}! Total paid: Rs. ${res.grand_total.toFixed(2)}`);
      setTimeout(() => setToastMsg(null), 4000);
      setBill(null);
      setTableNo(null);
      setGuestsInput('1');
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Checkout failed.');
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <div className="flex gap-8 h-full animate-fade-in-up">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-4 bg-emerald-500 text-white rounded-2xl shadow-xl shadow-emerald-500/20 animate-fade-in">
          <CheckCircle size={20} />
          <span className="font-semibold text-sm">{toastMsg}</span>
        </div>
      )}

      {/* Left Selection Area */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Header */}
        <div className="mb-8">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Billing & Settlement
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
            Calculate table checkouts, split bills, and print transaction invoices.
          </p>
        </div>

        {/* Table Selector */}
        <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm mb-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-4 px-1">
            Select Dining Table for Bill Generation
          </h3>
          <div className="grid grid-cols-5 md:grid-cols-10 gap-3">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(num => (
              <button
                key={num}
                onClick={() => setTableNo(num)}
                className={`py-3.5 rounded-2xl text-sm font-bold border transition-all duration-200 ${
                  tableNo === num
                    ? 'bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-500/10'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                T{num}
              </button>
            ))}
          </div>
        </div>

        {/* Load indicators or Errors */}
        {loading && (
          <div className="flex-1 flex flex-col justify-center items-center py-20">
            <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-400 mt-4 text-sm font-medium">Pre-calculating bill calculations...</p>
          </div>
        )}

        {!loading && errorMessage && (
          <div className="flex-1 flex flex-col justify-center items-center py-20 bg-white/60 dark:bg-slate-900/60 backdrop-blur-sm rounded-3xl border border-red-200 dark:border-red-900/30 p-10">
            <HelpCircle size={48} className="text-red-500/40 mb-4" />
            <p className="text-red-500 dark:text-red-400 font-semibold text-lg">Unable to generate receipt</p>
            <p className="text-slate-400 dark:text-slate-500 text-sm mt-1">{errorMessage}</p>
          </div>
        )}

        {!loading && !bill && !errorMessage && (
          <div className="flex-1 flex flex-col justify-center items-center py-20 bg-white/60 dark:bg-slate-900/60 backdrop-blur-sm rounded-3xl border border-slate-200 dark:border-slate-800 border-dashed p-10">
            <Receipt size={48} className="text-slate-350 dark:text-slate-700 mb-4" />
            <p className="text-slate-500 dark:text-slate-400 font-semibold text-lg">No table selected</p>
            <p className="text-slate-400 dark:text-slate-500 text-sm mt-1">Click on any dining table number above to print out their active bill details.</p>
          </div>
        )}

        {/* Split Bill controls */}
        <AnimatePresence>
          {!loading && bill && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm"
            >
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-4 px-1">
              Split Bill Settlement
            </h3>
            <div className="flex gap-4 items-center">
              <div className="flex-1 max-w-[200px]">
                <input
                  type="number"
                  min="1"
                  value={guestsInput}
                  onChange={(e) => setGuestsInput(e.target.value)}
                  placeholder="Number of guests"
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
                />
              </div>
              <button
                onClick={handleCalculateSplit}
                className="bg-blue-500 hover:bg-blue-600 text-white font-bold px-6 py-3 rounded-xl text-sm transition-colors duration-200 shadow-md shadow-blue-500/10"
              >
                Calculate Split
              </button>
            </div>

            {bill.guests && bill.guests > 1 && bill.amount_per_person && (
              <div className="mt-6 p-5 bg-blue-500/10 border border-blue-500/20 rounded-2xl flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                    Amount per guest ({bill.guests} guests)
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">Calculated by dividing grand total by guest count.</p>
                </div>
                <span className="text-2xl font-black text-blue-600 dark:text-blue-400">
                  Rs. {bill.amount_per_person.toFixed(2)}
                </span>
              </div>
            )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Right Side Invoice Card */}
      <div className="w-96 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex flex-col justify-between transition-colors duration-300 shrink-0 z-10">
        <div>
          {/* Title */}
          <div className="flex items-center justify-between pb-5 border-b border-slate-150 dark:border-slate-700 mb-6">
            <h3 className="font-bold text-slate-900 dark:text-white text-lg flex items-center gap-2">
              <Receipt size={20} className="text-orange-500" />
              <span>Tax Invoice</span>
            </h3>
            {bill && (
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 px-2 py-0.5 rounded border border-slate-100 dark:border-slate-700">
                ACTIVE
              </span>
            )}
          </div>

          {/* Bill Receipt container */}
          <AnimatePresence mode="wait">
            {bill ? (
              <motion.div 
                key={bill.table_number}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-700 p-5 rounded-2xl font-mono text-xs text-slate-800 dark:text-slate-200 shadow-inner"
              >
                <h4 className="text-center font-bold text-sm text-slate-950 dark:text-white mb-1 uppercase tracking-wider">
                  Gourmet Express
                </h4>
                <p className="text-center text-[10px] text-slate-400 mb-5">
                  TAX INVOICE - TABLE #{bill.table_number}
                </p>
  
                {/* Items details list */}
                <div className="border-b border-dashed border-slate-300 dark:border-slate-700 pb-3 mb-3">
                  <div className="flex justify-between font-bold text-slate-950 dark:text-white mb-2">
                    <span className="w-[50%]">Item Name</span>
                    <span className="w-[15%] text-center">Qty</span>
                    <span className="w-[35%] text-right font-bold">Total</span>
                  </div>
                  {bill.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between py-1">
                      <span className="w-[50%] truncate">{item.name}</span>
                      <span className="w-[15%] text-center text-orange-500 font-semibold">x{item.quantity}</span>
                      <span className="w-[35%] text-right">Rs. {item.total_price.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
  
                {/* Cost aggregates */}
                <div className="space-y-1.5 pb-3 mb-3 border-b border-dashed border-slate-300 dark:border-slate-700">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>Rs. {bill.subtotal.toFixed(2)}</span>
                  </div>
                  {bill.discount > 0 && (
                    <div className="flex justify-between text-emerald-500 dark:text-emerald-400 font-bold">
                      <span>Discount (10%):</span>
                      <span>- Rs. {bill.discount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Service Tax (10%):</span>
                    <span>Rs. {bill.tax.toFixed(2)}</span>
                  </div>
                </div>
  
                {/* Grand total */}
                <div className="flex justify-between items-center text-slate-950 dark:text-white font-extrabold text-sm uppercase">
                  <span>Grand Total:</span>
                  <span className="text-base text-orange-500">Rs. {bill.grand_total.toFixed(2)}</span>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="py-20 text-center border-2 border-dashed border-slate-100 dark:border-slate-700 rounded-2xl p-6"
              >
                <Receipt size={40} className="mx-auto text-slate-300 dark:text-slate-700 mb-4" />
                <p className="text-sm text-slate-400 dark:text-slate-500 font-medium">
                  Once you select an active table, its itemized invoice receipt details will populate here.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Process checkout button */}
        <AnimatePresence>
          {bill && (
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleCheckout}
              disabled={checkingOut}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-slate-300 text-white font-bold py-3.5 rounded-2xl transition-colors duration-200 flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20"
            >
              {checkingOut ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <CreditCard size={18} />
                  <span>Process Payment & Vacate</span>
                </>
              )}
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

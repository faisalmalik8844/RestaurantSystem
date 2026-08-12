import { useState, useEffect, useRef } from 'react';
import {
  Search, Plus, Minus, ShoppingBag, CheckCircle, AlertCircle,
  X, ChefHat,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getMenu, placeOrder } from '../api';
import type { MenuItem } from '../api';

// ═══════════════════════════════════════════════════════════════════════════════
// CATEGORY CONFIG
// ═══════════════════════════════════════════════════════════════════════════════
const CATEGORY_META: Record<string, { emoji: string; gradient: string }> = {
  'All':             { emoji: '🍽️', gradient: 'from-orange-500 to-amber-400'   },
  'Pizzas':          { emoji: '🍕', gradient: 'from-red-500 to-orange-400'     },
  'Chicken Burgers': { emoji: '🍔', gradient: 'from-yellow-500 to-orange-500'  },
  'Beef Burgers':    { emoji: '🥩', gradient: 'from-rose-600 to-red-500'       },
  'Wraps':           { emoji: '🌯', gradient: 'from-teal-500 to-cyan-400'      },
  'Fries':           { emoji: '🍟', gradient: 'from-yellow-400 to-amber-400'   },
  'Shakes':          { emoji: '🥤', gradient: 'from-pink-500 to-purple-500'    },
  'Drinks':          { emoji: '🍹', gradient: 'from-lime-500 to-green-500'     },
  'Desserts':        { emoji: '🍰', gradient: 'from-purple-500 to-pink-400'    },
};
const CATEGORIES = Object.keys(CATEGORY_META);

// ═══════════════════════════════════════════════════════════════════════════════
// ITEM → IMAGE mapping  (Unsplash stable CDN URLs, each photo hand-matched)
// ═══════════════════════════════════════════════════════════════════════════════
interface ImageRule { match: (n: string) => boolean; url: string }

const IMAGE_RULES: ImageRule[] = [
  // ── Pizzas ────────────────────────────────────────────────────────────────
  {
    match: n => n.includes('lahori masala'),
    url: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80',
  },
  {
    match: n => n.includes('desi tikka inferno'),
    url: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&q=80',
  },
  {
    match: n => n.includes('smoky bbq mozzarella pizza'),
    url: 'https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?w=500&q=80',
  },
  {
    match: n => n.includes('peri peri volcano'),
    url: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=500&q=80',
  },
  {
    match: n => n.includes('afghani chicken pizza') || n.includes('creamy afghani'),
    url: 'https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?w=500&q=80',
  },
  {
    match: n => n.includes('karachi street seekh'),
    url: 'https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=500&q=80',
  },
  {
    match: n => n.includes('four cheese velvet'),
    url: 'https://images.unsplash.com/photo-1548369937-47519962c11a?w=500&q=80',
  },
  {
    match: n => n.includes('truffle mushroom royale'),
    url: 'https://images.unsplash.com/photo-1528137871618-79d2761e3fd5?w=500&q=80',
  },
  {
    match: n => n.includes('tandoori malai boti pizza'),
    url: 'https://images.unsplash.com/photo-1590947132387-155cc02f3212?w=500&q=80',
  },
  {
    match: n => n.includes('golden corn') && n.includes('pizza'),
    url: 'https://images.unsplash.com/photo-1542834291-c514e77b215f?w=500&q=80',
  },

  // ── Chicken Burgers ───────────────────────────────────────────────────────
  // Classic Zinger – crispy fried chicken fillet burger, golden bun
  {
    match: n => n.includes('classic zinger'),
    url: 'https://images.unsplash.com/photo-1513185158878-8d8c2a2a3da3?w=500&q=80',
  },
  // Double Zinger Tower – tall stacked crispy chicken burger
  {
    match: n => n.includes('double zinger tower'),
    url: 'https://images.unsplash.com/photo-1561758033-48d52648ae8b?w=500&q=80',
  },
  // Crispy Afghani Chicken Burger – white creamy chicken burger
  {
    match: n => n.includes('afghani chicken burger') || n.includes('crispy afghani'),
    url: 'https://images.unsplash.com/photo-1550317138-10000687a72b?w=500&q=80',
  },
  // Smoky BBQ Chicken Burger – dark BBQ sauced chicken burger
  {
    match: n => n.includes('smoky bbq chicken burger'),
    url: 'https://images.unsplash.com/photo-1599021456807-9b57ca5d1ced?w=500&q=80',
  },
  // Peri Peri Fiesta Burger – spicy red sauced chicken burger
  {
    match: n => n.includes('peri peri fiesta burger'),
    url: 'https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=500&q=80',
  },

  // ── Beef Burgers ──────────────────────────────────────────────────────────
  // Desi Smash Beef – smashed beef patty burger, brown crust
  {
    match: n => n.includes('desi smash beef'),
    url: 'https://images.unsplash.com/photo-1607013251379-e6eecfffe234?w=500&q=80',
  },
  // Double Patty Angrezi Beef – classic double beef patty tower
  {
    match: n => n.includes('double patty angrezi beef'),
    url: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=500&q=80',
  },
  // Black Pepper Karak Beef – dark peppery beef burger, sesame bun
  {
    match: n => n.includes('black pepper karak beef'),
    url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80',
  },

  // ── Fries ─────────────────────────────────────────────────────────────────
  {
    match: n => n.includes('masala bomb fries'),
    url: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&q=80',
  },
  {
    match: n => n.includes('loaded cheese fries'),
    url: 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=500&q=80',
  },
  {
    match: n => n.includes('crinkle cut classic fries'),
    url: 'https://images.unsplash.com/photo-1576107232684-1279f390859f?w=500&q=80',
  },
  {
    match: n => n.includes('crispy parmesan fries'),
    url: 'https://images.unsplash.com/photo-1518013431117-eb1465fa5752?w=500&q=80',
  },

  // ── Wraps ─────────────────────────────────────────────────────────────────
  {
    match: n => n.includes('chilli garlic twister wrap'),
    url: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=500&q=80',
  },
  {
    match: n => n.includes('smoky tikka sensation wrap'),
    url: 'https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=500&q=80',
  },
  {
    match: n => n.includes('afghani malai wrap'),
    url: 'https://images.unsplash.com/photo-1542528180-1c2803fa048c?w=500&q=80',
  },
  {
    match: n => n.includes('zinger crunch wrap'),
    url: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=500&q=80',
  },
  {
    match: n => n.includes('desi bbq wrap'),
    url: 'https://images.unsplash.com/photo-1511690743698-d9d85f2fbf38?w=500&q=80',
  },

  // ── Shakes ────────────────────────────────────────────────────────────────
  {
    match: n => n.includes('mango bliss'),
    url: 'https://images.unsplash.com/photo-1623065422902-30a2d299bbe4?w=500&q=80',
  },
  {
    match: n => n.includes('oreo dream'),
    url: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&q=80',
  },
  {
    match: n => n.includes('strawberry cloud'),
    url: 'https://images.unsplash.com/photo-1553530979-fbb9e4aee36f?w=500&q=80',
  },
  {
    match: n => n.includes('salted caramel'),
    url: 'https://images.unsplash.com/photo-1541658016709-82535e94bc69?w=500&q=80',
  },
  {
    match: n => n.includes('choco lava thick shake'),
    url: 'https://images.unsplash.com/photo-1577805947697-89e18249d767?w=500&q=80',
  },

  // ── Drinks ────────────────────────────────────────────────────────────────
  {
    match: n => n.includes('lemon mint cooler'),
    url: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80',
  },
  {
    match: n => n.includes('mojito mocktail'),
    url: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=500&q=80',
  },

  // ── Desserts ──────────────────────────────────────────────────────────────
  {
    match: n => n.includes('molten choco lava'),
    url: 'https://images.unsplash.com/photo-1624353365286-3f8d62daad51?w=500&q=80',
  },
  {
    match: n => n.includes('new york cheesecake'),
    url: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=500&q=80',
  },
];

const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=500&q=80';

function getItemImage(name: string): string {
  const lc = name.toLowerCase();
  for (const rule of IMAGE_RULES) {
    if (rule.match(lc)) return rule.url;
  }
  return DEFAULT_IMAGE;
}

// ═══════════════════════════════════════════════════════════════════════════════
// CATEGORY MATCHING
// ═══════════════════════════════════════════════════════════════════════════════
function matchesCategory(name: string, category: string): boolean {
  const n = name.toLowerCase();
  switch (category) {
    case 'All':             return true;
    case 'Pizzas':          return n.includes('pizza');
    case 'Chicken Burgers': return n.includes('zinger') || n.includes('chicken burger') || n.includes('fiesta burger') || n.includes('afghani chicken burger');
    case 'Beef Burgers':    return n.includes('beef burger') || n.includes('beef');
    case 'Wraps':           return n.includes('wrap');
    case 'Fries':           return n.includes('fries');
    case 'Shakes':          return n.includes('shake');
    case 'Drinks':          return n.includes('cooler') || n.includes('mocktail') || n.includes('drink') || n.includes('lemonade');
    case 'Desserts':        return n.includes('cake') || n.includes('lava cake') || n.includes('cheesecake') || n.includes('dessert');
    default:                return true;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// PRICE TIER BADGE
// ═══════════════════════════════════════════════════════════════════════════════
function getPriceTier(price: number): { label: string; cls: string } {
  if (price >= 800)  return { label: 'Premium', cls: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300' };
  if (price >= 400)  return { label: 'Popular', cls: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300' };
  return               { label: 'Value',   cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' };
}

// ═══════════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
export default function MenuTab() {
  const [menuItems, setMenuItems]           = useState<MenuItem[]>([]);
  const [searchQuery, setSearchQuery]       = useState('');
  const [showDropdown, setShowDropdown]     = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedTable, setSelectedTable]   = useState<number | null>(null);
  const [cart, setCart]                     = useState<{ [itemId: number]: number }>({});
  const [loading, setLoading]               = useState(true);
  const [submitting, setSubmitting]         = useState(false);
  const [alertMsg, setAlertMsg]             = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const searchRef = useRef<HTMLDivElement>(null);

  // ── Data fetching ──────────────────────────────────────────────────────────
  const fetchMenu = async () => {
    setLoading(true);
    try {
      const data = await getMenu();
      setMenuItems(data);
    } catch (err) {
      console.error(err);
      showAlert('error', 'Could not connect to backend. Make sure FastAPI is running on port 8000.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenu();
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node))
        setShowDropdown(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ── Derived ────────────────────────────────────────────────────────────────
  const filteredItems = menuItems.filter(item => {
    const catOk    = matchesCategory(item.name, selectedCategory);
    const searchOk = searchQuery.trim() === '' || item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return catOk && searchOk;
  });

  const suggestions = searchQuery.trim() === ''
    ? []
    : menuItems.filter(i => i.name.toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 8);

  // ── Helpers ────────────────────────────────────────────────────────────────
  const showAlert    = (type: 'success' | 'error', text: string) => {
    setAlertMsg({ type, text });
    setTimeout(() => setAlertMsg(null), 4000);
  };
  const getCartQty   = (id: number) => cart[id] || 0;
  const getCartCount = () => Object.values(cart).reduce((s, q) => s + q, 0);
  const getCartTotal = () => Object.entries(cart).reduce((total, [id, qty]) => {
    const item = menuItems.find(m => m.id === parseInt(id));
    return total + (item ? item.price * qty : 0);
  }, 0);

  const updateQty = (id: number, delta: number, maxStock: number) => {
    const current = getCartQty(id);
    const next = current + delta;
    if (next < 0) return;
    if (next > maxStock) { showAlert('error', `Only ${maxStock} items available in stock.`); return; }
    setCart(prev => ({ ...prev, [id]: next }));
  };

  // ── Order submission ───────────────────────────────────────────────────────
  const handlePlaceOrder = async () => {
    if (!selectedTable) { showAlert('error', 'Please select a dining table first.'); return; }
    const items = Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => ({ menu_item_id: parseInt(id), quantity: qty }));
    if (items.length === 0) { showAlert('error', 'Your cart is empty.'); return; }

    setSubmitting(true);
    try {
      await placeOrder(selectedTable, items);
      showAlert('success', `Order sent to kitchen for Table ${selectedTable}!`);
      setCart({});
      fetchMenu();
    } catch (err: any) {
      showAlert('error', err.message || 'Failed to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="flex gap-6 min-h-0" style={{ height: 'calc(100vh - 80px)' }}>

      {/* ── Alert Toast ─────────────────────────────────────────────────────── */}
      {alertMsg && (
        <div className={`fixed top-6 right-6 z-[100] flex items-center gap-3 px-5 py-4 rounded-2xl shadow-2xl font-semibold text-sm text-white animate-fade-in-up ${
          alertMsg.type === 'success' ? 'bg-emerald-500 shadow-emerald-500/30' : 'bg-red-500 shadow-red-500/30'
        }`}>
          {alertMsg.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          {alertMsg.text}
        </div>
      )}

      {/* ══ LEFT: Menu Panel ════════════════════════════════════════════════════ */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* ── Header ──────────────────────────────────────────────────────────── */}
        <div className="mb-4 shrink-0 flex items-center justify-between gap-3">
          {/* Title */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-orange-500 to-amber-400 rounded-xl text-white shadow-lg shadow-orange-500/30">
              <ChefHat size={20} />
            </div>
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
                Dishes Menu
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {menuItems.length} items · Select table → browse → send to kitchen
              </p>
            </div>
          </div>
        </div>

        {/* ── Search ──────────────────────────────────────────────────────── */}
        <div className="relative mb-4 shrink-0" ref={searchRef}>
              <Search className="absolute left-4 top-3.5 text-slate-400 pointer-events-none" size={16} />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setShowDropdown(true)}
                onChange={e => { setSearchQuery(e.target.value); setShowDropdown(true); }}
                placeholder="Search dishes by name…"
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 text-sm shadow-sm transition-all"
              />
              {showDropdown && suggestions.length > 0 && (
                <div className="absolute top-full mt-1 left-0 right-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-h-56 overflow-y-auto z-50 divide-y divide-slate-100 dark:divide-slate-800">
                  {suggestions.map(item => (
                    <button
                      key={item.id}
                      onClick={() => { updateQty(item.id, 1, item.quantity); setSearchQuery(''); setShowDropdown(false); }}
                      className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-orange-50 dark:hover:bg-slate-800 text-left transition-colors"
                    >
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">{item.name}</span>
                      <span className="text-xs font-bold text-orange-500 ml-2 shrink-0">Rs. {item.price.toFixed(0)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* ── Category tabs ───────────────────────────────────────────────── */}
            <div className="flex gap-2 overflow-x-auto pb-2 mb-4 shrink-0" style={{ scrollbarWidth: 'none' }}>
              <AnimatePresence>
                {CATEGORIES.map(cat => {
                  const meta       = CATEGORY_META[cat];
                  const isSelected = selectedCategory === cat;
                  const count      = cat === 'All' ? menuItems.length : menuItems.filter(i => matchesCategory(i.name, cat)).length;
                  return (
                    <motion.button
                      key={cat}
                      layout
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setSelectedCategory(cat)}
                      className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors duration-200 border shrink-0 ${
                        isSelected
                          ? `bg-gradient-to-r ${meta.gradient} text-white border-transparent shadow-md`
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-orange-400 hover:text-orange-500'
                      }`}
                    >
                      <span>{meta.emoji}</span>
                      <span>{cat}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
                        isSelected ? 'bg-white/25 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      }`}>{count}</span>
                    </motion.button>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* ── Count row ───────────────────────────────────────────────────── */}
            <div className="flex items-center justify-between mb-3 shrink-0">
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <span>{selectedCategory === 'All' ? 'All Dishes' : selectedCategory}</span>
                <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                  ({filteredItems.length} item{filteredItems.length !== 1 ? 's' : ''})
                </span>
              </h3>
            </div>

            {/* ── Items grid ──────────────────────────────────────────────────── */}
            <div className="flex-1 overflow-y-auto pr-1" style={{ scrollbarWidth: 'thin' }}>
              {loading ? (
                <div className="flex flex-col items-center justify-center py-24 gap-4">
                  <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                  <p className="text-slate-400 text-sm font-medium">Loading menu…</p>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl">
                  <ShoppingBag size={40} className="text-slate-300 dark:text-slate-700 mb-3" />
                  <p className="text-slate-500 font-semibold">No dishes found</p>
                  <p className="text-slate-400 text-sm mt-1">Try a different category or search term.</p>
                </div>
              ) : (
                <motion.div 
                  initial="hidden"
                  animate="visible"
                  variants={{
                    hidden: { opacity: 0 },
                    visible: {
                      opacity: 1,
                      transition: { staggerChildren: 0.05 }
                    }
                  }}
                  className="grid grid-cols-2 lg:grid-cols-3 gap-4 pb-6"
                >
                  <AnimatePresence>
                    {filteredItems.map(item => {
                      const qty        = getCartQty(item.id);
                      const outOfStock = item.quantity === 0;
                      const imgUrl     = getItemImage(item.name);
                      const tier       = getPriceTier(item.price);
                      return (
                        <motion.div
                          layout
                          key={item.id}
                          variants={{
                            hidden: { opacity: 0, scale: 0.9, y: 20 },
                            visible: { opacity: 1, scale: 1, y: 0 }
                          }}
                          exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                          whileHover={{ y: -5, boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)" }}
                          className={`group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm transition-colors duration-300 flex flex-col ${
                            outOfStock ? 'opacity-50 grayscale' : ''
                          }`}
                        >
                          {/* Photo */}
                          <div className="relative h-36 overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                            <img
                              src={imgUrl}
                              alt={item.name}
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                            />
                            {/* dark gradient */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
  
                            {/* Price – bottom left */}
                            <div className="absolute bottom-2.5 left-2.5 bg-orange-500 text-white text-xs font-extrabold px-2.5 py-1 rounded-lg shadow-lg shadow-black/30 backdrop-blur-sm">
                              Rs. {item.price.toFixed(0)}
                            </div>
  
                            {/* Stock – top right */}
                            <div className={`absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded-full backdrop-blur-sm border ${
                              outOfStock
                                ? 'bg-red-500/90 text-white border-transparent'
                                : 'bg-black/40 text-white border-white/20'
                            }`}>
                              {outOfStock ? 'Out of Stock' : `${item.quantity} left`}
                            </div>
  
                            {/* Tier – top left */}
                            <div className={`absolute top-2 left-2 text-[9px] font-extrabold px-2 py-0.5 rounded-full ${tier.cls} backdrop-blur-sm`}>
                              {tier.label}
                            </div>
                          </div>
  
                          {/* Card body */}
                          <div className="p-3.5 flex flex-col flex-1 justify-between">
                            <h4 className="font-bold text-slate-900 dark:text-white text-sm leading-snug line-clamp-2 mb-3">
                              {item.name}
                            </h4>
  
                            {/* Qty controls */}
                            <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-slate-800">
                              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Qty</span>
                              <div className="flex items-center gap-2">
                                <motion.button
                                  whileTap={{ scale: 0.8 }}
                                  onClick={() => updateQty(item.id, -1, item.quantity)}
                                  disabled={qty === 0}
                                  className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors duration-150 ${
                                    qty > 0
                                      ? 'bg-orange-500 text-white hover:bg-orange-600 shadow-sm shadow-orange-500/30'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400 opacity-40 cursor-not-allowed'
                                  }`}
                                >
                                  <Minus size={11} />
                                </motion.button>
                                <motion.span 
                                  key={qty}
                                  initial={{ scale: 1.5, opacity: 0.5 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  className="font-extrabold text-sm text-slate-800 dark:text-white min-w-[1.5rem] text-center tabular-nums"
                                >
                                  {qty}
                                </motion.span>
                                <motion.button
                                  whileTap={{ scale: 0.8 }}
                                  onClick={() => updateQty(item.id, 1, item.quantity)}
                                  disabled={outOfStock || qty >= item.quantity}
                                  className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors duration-150 ${
                                    outOfStock || qty >= item.quantity
                                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 opacity-40 cursor-not-allowed'
                                      : 'bg-orange-500 text-white hover:bg-orange-600 shadow-sm shadow-orange-500/30'
                                  }`}
                                >
                                  <Plus size={11} />
                                </motion.button>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </motion.div>
              )}
            </div>
      </div>

      {/* ══ RIGHT: Order Cart ════════════════════════════════════════════════════ */}
      <div className="w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm flex flex-col shrink-0 overflow-hidden">

        {/* Cart Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
          <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-base">
            <ShoppingBag size={18} className="text-orange-500" />
            Current Order
            {getCartCount() > 0 && (
              <span className="bg-orange-500 text-white text-[10px] font-extrabold w-5 h-5 rounded-full flex items-center justify-center">
                {getCartCount()}
              </span>
            )}
          </h3>
          {getCartCount() > 0 && (
            <button onClick={() => setCart({})} className="text-xs text-slate-400 hover:text-red-500 font-bold transition-colors">
              Clear
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5" style={{ scrollbarWidth: 'thin' }}>

          {/* Table selector */}
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-2">
              Dining Table
            </p>
            <div className="grid grid-cols-5 gap-1.5">
              {[1,2,3,4,5,6,7,8,9,10].map(t => (
                <button
                  key={t}
                  onClick={() => setSelectedTable(t)}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all duration-150 ${
                    selectedTable === t
                      ? 'bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-500/20 scale-105'
                      : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-orange-400 hover:text-orange-500'
                  }`}
                >
                  T{t}
                </button>
              ))}
            </div>
          </div>

          {/* Cart items */}
          <div className="flex-1">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-2">
              Selected Dishes
            </p>
            {getCartCount() === 0 ? (
              <div className="py-10 text-center border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-2xl">
                <ShoppingBag size={28} className="text-slate-300 dark:text-slate-700 mx-auto mb-2" />
                <p className="text-xs text-slate-400 font-medium">Add dishes from the menu</p>
              </div>
            ) : (
              <div className="space-y-2">
                <AnimatePresence>
                  {Object.entries(cart)
                    .filter(([, qty]) => qty > 0)
                    .map(([id, qty]) => {
                      const item = menuItems.find(m => m.id === parseInt(id));
                      if (!item) return null;
                      return (
                        <motion.div
                          layout
                          key={id}
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -20 }}
                          className="flex items-center gap-2 bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800"
                        >
                          <img
                            src={getItemImage(item.name)}
                            alt={item.name}
                            className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{item.name}</p>
                            <p className="text-[11px] text-orange-500">Rs. {item.price.toFixed(0)} × {qty}</p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Rs. {(item.price * qty).toFixed(0)}</span>
                            <button onClick={() => updateQty(item.id, -qty, item.quantity)} className="text-slate-300 hover:text-red-500 transition-colors">
                              <X size={13} />
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>

        {/* Cart footer */}
        {getCartCount() > 0 && (
          <div className="px-5 pb-5 pt-3 border-t border-slate-100 dark:border-slate-800 shrink-0">
            <div className="flex justify-between items-center mb-3">
              <span className="text-sm text-slate-500 font-medium">Grand Total</span>
              <span className="text-lg font-extrabold text-orange-500">Rs. {getCartTotal().toFixed(0)}</span>
            </div>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handlePlaceOrder}
              disabled={submitting}
              className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:from-slate-300 disabled:to-slate-300 text-white font-bold py-3 rounded-2xl transition-colors duration-200 flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25"
            >
              {submitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <><ChefHat size={16} /><span>Send to Kitchen</span></>
              )}
            </motion.button>
          </div>
        )}
      </div>
    </div>
  );
}

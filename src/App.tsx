/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { 
  Home,
  Receipt,
  Wallet,
  BarChart2,
  Menu,
  Settings as SettingsIcon,
  PackageSearch,
  Store,
  Package,
  Calculator,
  ClipboardList
} from 'lucide-react';
import { db } from './db';
import { INITIAL_ITEMS } from './lib/utils';
import { cn } from './lib/utils';
import { motion, AnimatePresence } from 'motion/react';

// Components
import Dashboard from './components/Dashboard';
import POS from './components/POS';
import InventoryManagement from './components/InventoryManagement';
import ExpenseManagement from './components/ExpenseManagement';
import NormalCalculator from './components/NormalCalculator';
import CalculatorHistory from './components/CalculatorHistory';
import Reports from './components/Reports';
import Settings from './components/Settings';
import BillHistory from './components/BillHistory';
import OrderTaking from './components/OrderTaking';

type Tab = 'dashboard' | 'billing' | 'expenses' | 'reports' | 'more' | 'pos' | 'history' | 'items' | 'calc' | 'calchistory' | 'settings';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [editBillId, setEditBillId] = useState<number | null>(null);

  useEffect(() => {
    // Initialize sample data if needed
    const initData = async () => {
      const count = await db.items.count();
      if (count === 0) {
        await db.items.bulkAdd(INITIAL_ITEMS);
      }
    };
    initData();

    // Request notification permission on first launch (if not asked already)
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  const mainNavItems = [
    { id: 'dashboard', label: 'Home', icon: Home },
    { id: 'billing', label: 'Billing', icon: Receipt },
    { id: 'expenses', label: 'Expenses', icon: Wallet },
    { id: 'reports', label: 'Reports', icon: BarChart2 },
    { id: 'more', label: 'More', icon: Menu },
  ];

  const moreMenuOptions = [
    { id: 'items', label: 'Menu Items', icon: Package },
    { id: 'history', label: 'Bill History', icon: ClipboardList },
    { id: 'calc', label: 'Calculator', icon: Calculator },
    { id: 'calchistory', label: 'Calc History', icon: Receipt },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  const handleEditBill = (billId: number) => {
    setEditBillId(billId);
    setActiveTab('billing');
  };

  return (
    <div className="bg-[#E5E7EB] min-h-screen text-slate-900 font-sans flex justify-center items-center overflow-hidden">
      <div className="w-full max-w-[480px] h-[100dvh] bg-[#F4F6F5] relative shadow-2xl flex flex-col overflow-hidden sm:rounded-[40px] sm:my-4 sm:h-[calc(100vh-32px)] border-x sm:border-8 border-black">
        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden relative bg-[#F4F6F5]">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.15 }}
              className="w-full min-h-full pb-24"
            >
              {activeTab === 'dashboard' && <Dashboard onNavigate={(tab: Tab) => setActiveTab(tab)} />}
              {activeTab === 'billing' && <OrderTaking onComplete={() => { setActiveTab('dashboard'); setEditBillId(null); }} editBillId={editBillId} />}
              {activeTab === 'pos' && <POS />}
              {activeTab === 'history' && <BillHistory onEditBill={handleEditBill} onBack={() => setActiveTab('more')} />}
              {activeTab === 'items' && <InventoryManagement onBack={() => setActiveTab('more')} />}
              {activeTab === 'calc' && <NormalCalculator onBack={() => setActiveTab('more')} />}
              {activeTab === 'calchistory' && <CalculatorHistory onBack={() => setActiveTab('more')} onEdit={() => setActiveTab('calc')} />}
              {activeTab === 'expenses' && <ExpenseManagement />}
              {activeTab === 'reports' && <Reports />}
              {activeTab === 'settings' && <Settings onBack={() => setActiveTab('more')} />}
              {activeTab === 'more' && (
                <div className="p-4">
                  <header className="bg-[#0B5C3D] text-white p-4 rounded-b-3xl -mx-4 -mt-4 mb-6 shadow-md">
                     <h2 className="text-xl font-bold">More Options</h2>
                  </header>
                  <div className="grid grid-cols-2 gap-4">
                    {moreMenuOptions.map(opt => (
                       <button
                         key={opt.id}
                         onClick={() => setActiveTab(opt.id as Tab)}
                         className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center gap-3 justify-center text-slate-700 hover:text-[#0B5C3D] hover:border-[#0B5C3D] transition-colors"
                       >
                         <div className="p-3 bg-slate-50 text-[#0B5C3D] rounded-full">
                           <opt.icon className="w-6 h-6" />
                         </div>
                         <span className="font-semibold text-sm">{opt.label}</span>
                       </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Bottom Navigation */}
        <nav className="absolute bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-4 py-2 z-50 rounded-t-3xl shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
          <div className="flex justify-between items-end pb-safe">
            {mainNavItems.map((item) => {
              const isActive = activeTab === item.id || 
                              (item.id === 'more' && ['settings', 'items', 'history', 'calc', 'calchistory'].includes(activeTab)) ||
                              (item.id === 'billing' && activeTab === 'pos');
              return (
                <button
                  key={item.id}
                  onClick={() => { setActiveTab(item.id as Tab); if (item.id === 'billing') setEditBillId(null); }}
                  className={cn(
                    "flex flex-col items-center justify-center p-2 min-w-[60px] transition-all relative",
                    isActive ? "text-[#0B5C3D] -translate-y-1" : "text-slate-400 hover:text-slate-600"
                  )}
                >
                  {isActive && (
                    <motion.div layoutId="nav-pill" className="absolute -top-1 w-8 h-1 bg-[#0B5C3D] rounded-full" />
                  )}
                  <item.icon className={cn("w-5 h-5 mb-1", isActive ? "fill-[#0B5C3D]/20 stroke-[2px]" : "stroke-[1.5px]")} />
                  <span className={cn("text-[10px] font-bold tracking-tight", isActive ? "text-[#0B5C3D]" : "")}>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}


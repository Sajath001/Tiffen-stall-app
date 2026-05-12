import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { 
  TrendingUp, 
  TrendingDown, 
  IndianRupee, 
  Receipt, 
  Bell,
  Menu,
  MoreVertical,
  CalendarDays,
  Coffee,
  Coins,
  Wallet
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';

interface DashboardProps {
  onNavigate: (tab: any) => void;
}

export default function Dashboard({ onNavigate }: DashboardProps) {
  const today = format(new Date(), 'yyyy-MM-dd');

  const stats = useLiveQuery(async () => {
    const todayBills = await db.bills.where('date').equals(today).toArray();
    const todayExpenses = await db.expenses.where('date').equals(today).toArray();
    
    const income = todayBills.reduce((sum, b) => sum + b.totalAmount, 0);
    const expenses = todayExpenses.reduce((sum, e) => sum + e.amount, 0);
    const profit = income - expenses;
    const billsCount = todayBills.length;
    
    const recentBills = await db.bills.orderBy('date').reverse().limit(3).toArray();
    const recentExpenses = await db.expenses.orderBy('date').reverse().limit(2).toArray();
    
    const combinedRecent = [...recentBills.map(b => ({...b, type: 'bill'})), ...recentExpenses.map(e => ({...e, type: 'expense'}))]
      .sort((a, b) => new Date(`${b.date} ${(b as any).time || '00:00:00'}`).getTime() - new Date(`${a.date} ${(a as any).time || '00:00:00'}`).getTime())
      .slice(0, 4);

    // Chart data 
    const last7Days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return format(d, 'yyyy-MM-dd');
    });

    const chartData = await Promise.all(last7Days.map(async (date) => {
      const bills = await db.bills.where('date').equals(date).toArray();
      return {
        name: format(new Date(date), 'eee'),
        amount: bills.reduce((sum, b) => sum + b.totalAmount, 0)
      };
    }));

    return {
      income,
      expenses,
      profit,
      billsCount,
      recent: combinedRecent,
      chartData
    };
  }, [today]);

  if (!stats) return null;

  return (
    <div className="flex flex-col h-full bg-[#f4f6f5]">
      {/* App Header */}
      <header className="bg-[#0B5C3D] text-white p-4 pb-6 rounded-b-[32px] flex flex-col justify-between shadow-sm relative z-10">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-3">
            <button onClick={() => onNavigate('more')} className="p-1 -ml-1 hover:bg-white/10 rounded-lg transition-colors"><Menu className="w-6 h-6" /></button>
            <h1 className="text-xl font-bold tracking-wide">Dashboard</h1>
          </div>
          <button className="p-1 -mr-1 hover:bg-white/10 rounded-lg transition-colors"><Bell className="w-6 h-6" /></button>
        </div>
      </header>

      {/* Overlapping Content Area */}
      <div className="flex-1 -mt-4 px-4 overflow-y-auto space-y-4 pb-6 pt-4">
        
        {/* Date Row */}
        <div className="flex justify-between items-center bg-white px-4 py-3 rounded-2xl shadow-sm border border-slate-100 mt-2">
          <span className="text-sm font-semibold text-slate-700">
             {format(new Date(), 'dd MMM yyyy, eeee')}
          </span>
          <CalendarDays className="text-slate-400 w-5 h-5" />
        </div>

        {/* 4 Grid Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col gap-1">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                 <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
              </div>
              <span className="text-lg font-bold text-slate-800">₹{stats.income.toLocaleString()}</span>
            </div>
            <p className="text-xs text-slate-500 font-medium">Today Income</p>
          </div>

          <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col gap-1">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center">
                 <Wallet className="w-4 h-4" />
              </div>
              <span className="text-lg font-bold text-slate-800">₹{stats.expenses.toLocaleString()}</span>
            </div>
            <p className="text-xs text-slate-500 font-medium">Today Expense</p>
          </div>

          <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col gap-1">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-500 flex items-center justify-center">
                 <TrendingUp className="w-4 h-4" />
              </div>
              <span className="text-lg font-bold text-slate-800">₹{stats.profit.toLocaleString()}</span>
            </div>
            <p className="text-xs text-slate-500 font-medium">Today Profit</p>
          </div>

          <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col gap-1">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
                 <Receipt className="w-4 h-4" />
              </div>
              <span className="text-lg font-bold text-slate-800">{stats.billsCount}</span>
            </div>
            <p className="text-xs text-slate-500 font-medium">Total Bills</p>
          </div>
        </div>

        {/* Weekly Summary */}
        <div className="bg-white rounded-3xl border border-slate-100 p-4 shadow-sm relative">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold text-slate-800 text-sm">Weekly Summary</h2>
            <button className="p-1"><MoreVertical className="w-4 h-4 text-slate-400" /></button>
          </div>
          <div className="h-32 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.chartData}>
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94A3B8', fontSize: 10 }} 
                  dy={10}
                />
                <Bar dataKey="amount" radius={[4, 4, 4, 4]} barSize={8}>
                  {stats.chartData.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill={'#3B82F6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Small insights row */}
        <div className="grid grid-cols-2 gap-3">
           <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
             <div className="w-10 h-10 shrink-0 rounded-full bg-emerald-50 flex items-center justify-center">
               <Coffee className="w-5 h-5 text-emerald-600" />
             </div>
             <div className="min-w-0">
               <p className="text-[10px] text-slate-400 font-semibold mb-0.5 truncate">Top Selling Item</p>
               <p className="text-sm font-bold text-slate-800 leading-tight truncate">Idly</p>
               <p className="text-[10px] text-slate-400 mt-0.5 truncate">120 Plates</p>
             </div>
           </div>
           <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
             <div className="w-10 h-10 shrink-0 rounded-full bg-rose-50 flex items-center justify-center">
               <div className="w-5 h-5 bg-rose-200 rounded shrink-0" />
             </div>
             <div className="min-w-0">
               <p className="text-[10px] text-slate-400 font-semibold mb-0.5 truncate">Highest Expense</p>
               <p className="text-sm font-bold text-slate-800 leading-tight truncate">Milk</p>
               <p className="text-[10px] text-slate-400 mt-0.5 truncate">₹ 850</p>
             </div>
           </div>
        </div>

        {/* Recent Transactions */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4">
          <h2 className="font-semibold text-slate-800 text-sm mb-4">Recent Transactions</h2>
          <div className="space-y-4">
            {stats.recent.length > 0 ? (
              stats.recent.map((trx: any, idx) => (
                <div key={idx} className="flex justify-between items-center text-sm">
                  <div className="flex items-center gap-3">
                     <div className={cn("w-8 h-8 rounded-full flex items-center justify-center shrink-0", trx.type === 'bill' ? "bg-emerald-100 text-emerald-600" : "bg-rose-100 text-rose-500")}>
                        {trx.type === 'bill' ? <Receipt className="w-4 h-4"/> : <Wallet className="w-4 h-4"/>}
                     </div>
                     <div>
                       <p className="font-semibold text-slate-800 truncate">
                         {trx.type === 'bill' ? `Bill #${trx.billNumber || '----'}` : trx.name}
                       </p>
                       <p className="text-xs text-slate-400">{trx.time || '10:30 AM'}</p>
                     </div>
                  </div>
                  <span className={cn("font-bold whitespace-nowrap", trx.type === 'bill' ? "text-slate-800" : "text-slate-800")}>
                     ₹{trx.type === 'bill' ? trx.totalAmount : trx.amount}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 italic text-center py-4">No transactions today</p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

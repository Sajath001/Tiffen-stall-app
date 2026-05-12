import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { 
  ArrowLeft,
  Menu,
  Pencil,
  Camera,
  Check,
  CalendarDays
} from 'lucide-react';
import { cn } from '../lib/utils';
import { EXPENSE_CATEGORIES } from '../lib/utils';
import { format } from 'date-fns';

export default function ExpenseManagement() {
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [isAddingMode, setIsAddingMode] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);

  const expenses = useLiveQuery(() => db.expenses.orderBy('date').reverse().toArray());

  const filteredExpenses = expenses?.filter(item => {
    return categoryFilter === 'All' || item.category === categoryFilter;
  }) || [];

  const totalExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const newExpense = {
      name: formData.get('name') as string,
      amount: Number(formData.get('amount')),
      category: formData.get('category') as string,
      date: formData.get('date') as string,
      notes: formData.get('notes') as string,
      imageUrl: formData.get('imageUrl') as string || undefined,
    };

    if (editingItem) {
      await db.expenses.update(editingItem.id, newExpense);
    } else {
      await db.expenses.add(newExpense);
    }

    setIsAddingMode(false);
    setEditingItem(null);
  };

  const handleEdit = (item: any) => {
    setEditingItem(item);
    setIsAddingMode(true);
  };

  if (isAddingMode) {
    return (
      <div className="flex flex-col h-full bg-white relative">
        <header className="bg-white text-slate-800 p-4 pb-4 border-b border-slate-100 flex flex-col shrink-0">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => { setIsAddingMode(false); setEditingItem(null); }} 
                className="p-1 -ml-1 hover:bg-slate-50 rounded-lg transition-colors"
                type="button"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>
              <h1 className="text-xl font-bold tracking-tight">{editingItem ? 'Edit Expense' : 'Add Expense'}</h1>
            </div>
            {editingItem && (
               <button 
                 onClick={async () => {
                   if (confirm('Delete this expense?')) {
                     await db.expenses.delete(editingItem.id);
                     setIsAddingMode(false);
                     setEditingItem(null);
                   }
                 }}
                 className="text-red-500 font-semibold text-sm"
               >
                 Delete
               </button>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-6 pb-24">
           <form id="expense-form" onSubmit={handleSave} className="space-y-4 text-sm">
             
             <div className="space-y-1">
               <label className="text-xs font-semibold text-slate-600 pl-1 block">Expense Name</label>
               <input 
                 type="text" 
                 name="name"
                 defaultValue={editingItem?.name}
                 required
                 className="w-full border-b border-slate-200 py-2 bg-transparent text-slate-800 font-bold focus:outline-none focus:border-[#0B5C3D]" 
                 placeholder="Milk Supplier"
               />
             </div>

             <div className="space-y-1">
               <label className="text-xs font-semibold text-slate-600 pl-1 block">Amount (₹)</label>
               <input 
                 type="number" 
                 name="amount"
                 step="0.01"
                 defaultValue={editingItem?.amount}
                 required
                 className="w-full border-b border-slate-200 py-2 bg-transparent text-slate-800 font-bold focus:outline-none focus:border-[#0B5C3D]" 
                 placeholder="850"
               />
             </div>

             <div className="space-y-1">
               <label className="text-xs font-semibold text-slate-600 pl-1 block">Category</label>
               <select 
                 name="category"
                 defaultValue={editingItem?.category || EXPENSE_CATEGORIES[0]}
                 className="w-full border-b border-slate-200 py-2 bg-transparent text-slate-800 font-bold focus:outline-none focus:border-[#0B5C3D] appearance-none"
               >
                 {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
               </select>
             </div>

             <div className="space-y-1 relative">
               <label className="text-xs font-semibold text-slate-600 pl-1 block">Date</label>
               <div className="relative">
                 <input 
                   type="date" 
                   name="date"
                   defaultValue={editingItem?.date || format(new Date(), 'yyyy-MM-dd')}
                   required
                   className="w-full border-b border-slate-200 py-2 bg-transparent text-slate-800 font-bold focus:outline-none focus:border-[#0B5C3D]" 
                 />
                 <CalendarDays className="absolute right-0 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5 pointer-events-none" />
               </div>
             </div>

             <div className="space-y-1">
               <label className="text-xs font-semibold text-slate-600 pl-1 block">Notes</label>
               <input 
                 type="text" 
                 name="notes"
                 defaultValue={editingItem?.notes}
                 className="w-full border-b border-slate-200 py-2 bg-transparent text-slate-800 font-bold focus:outline-none focus:border-[#0B5C3D]" 
                 placeholder="Monthly milk purchase"
               />
             </div>

             <div className="space-y-1 pt-4">
               <label className="text-xs font-semibold text-slate-600 pl-1 block mb-2">Upload Image (Optional)</label>
               <div className="w-16 h-16 bg-slate-100 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 cursor-pointer">
                 <Camera className="w-6 h-6" />
               </div>
             </div>
           </form>
        </div>

        <div className="absolute bottom-6 left-4 right-4 flex gap-4 z-50">
           <button 
             onClick={() => { setIsAddingMode(false); setEditingItem(null); }} 
             className="flex-1 py-4 border border-rose-500 text-rose-500 rounded-2xl font-bold bg-white"
            >
              Cancel
            </button>
           <button 
             form="expense-form" 
             type="submit" 
             className="flex-1 py-4 bg-rose-500 text-white rounded-2xl font-bold shadow-lg shadow-rose-500/30"
            >
              Save Expense
            </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-50 relative">
      {/* Header */}
      <header className="bg-[#0B5C3D] text-white p-4 pb-0 flex flex-col relative z-20 shrink-0">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-3">
            <button className="p-1 -ml-1 hover:bg-white/10 rounded-lg transition-colors"><Menu className="w-6 h-6" /></button>
            <h1 className="text-xl font-bold tracking-wide">Expenses</h1>
          </div>
          <button 
            onClick={() => setIsAddingMode(true)}
            className="text-sm font-semibold hover:text-emerald-200 transition-colors flex items-center gap-1"
          >
            + Add Expense
          </button>
        </div>

        {/* Categories overflow */}
        <div className="flex gap-2 overflow-x-auto scrollbar-none pb-4">
           <button 
             onClick={() => setCategoryFilter('All')} 
             className={cn("px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors border", categoryFilter === 'All' ? "bg-white text-[#0B5C3D] border-white" : "bg-transparent text-white border-white/30")}
           >
             All
           </button>
           {EXPENSE_CATEGORIES.map(c => (
             <button 
               key={c}
               onClick={() => setCategoryFilter(c)}
               className={cn("px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors border", categoryFilter === c ? "bg-white text-[#0B5C3D] border-white" : "bg-transparent text-white border-white/30")}
             >
               {c}
             </button>
           ))}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 pt-4 pb-32">
         <div className="space-y-3">
            {filteredExpenses.map(item => (
              <div key={item.id} className="flex justify-between items-center py-2 border-b border-slate-100 last:border-0 bg-white px-4 rounded-2xl shadow-sm">
                 <div className="flex items-center gap-4 py-2">
                    <div className="w-10 h-10 bg-yellow-50 rounded-xl flex items-center justify-center overflow-hidden shrink-0">
                       <span className="text-xl px-1">🥣</span> {/* Placeholder icon */}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-sm truncate">{item.name}</h3>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">{format(new Date(item.date), 'dd MMM yyyy')}</p>
                    </div>
                 </div>
                 
                 <div className="flex items-center gap-4">
                    <span className="font-bold text-slate-800">₹{item.amount.toLocaleString()}</span>
                    <button onClick={() => handleEdit(item)} className="p-1 -mr-2 text-slate-400 hover:text-slate-700">
                      <Pencil className="w-4 h-4" />
                    </button>
                 </div>
              </div>
            ))}

            {filteredExpenses.length === 0 && (
              <div className="text-center py-12 text-slate-400">
                 <p className="text-sm font-semibold">No expenses found</p>
              </div>
            )}
         </div>
      </div>

      {/* Bottom Total Stick Bar */}
      <div className="absolute bottom-6 left-4 right-4 bg-white border border-rose-200 rounded-3xl p-4 flex justify-between items-center shadow-lg shadow-rose-100 z-50">
         <span className="font-semibold text-rose-500 text-sm">Total Expenses</span>
         <span className="text-xl font-bold text-rose-500 tracking-tight">₹{totalExpenses.toLocaleString()}</span>
      </div>
    </div>
  );
}

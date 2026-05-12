import React, { useState, useMemo, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { 
  ArrowLeft,
  Search,
  Upload,
  Plus,
  Minus,
  Trash2,
  Printer
} from 'lucide-react';
import { db } from '../db';
import { cn, CATEGORIES, sendNotification } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';

interface OrderItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  imageUrl?: string;
}

export default function OrderTaking({ onComplete, editBillId }: { onComplete: () => void, editBillId?: number | null }) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [order, setOrder] = useState<Record<number, OrderItem>>({});
  const [showPreview, setShowPreview] = useState(false);
  const [billNo, setBillNo] = useState(`GR-${Date.now().toString().slice(-4)}`);

  const inventoryItems = useLiveQuery(() => db.items.toArray());

  useEffect(() => {
    if (editBillId && inventoryItems && inventoryItems.length > 0) {
      const loadBill = async () => {
        const bill = await db.bills.get(editBillId);
        if (bill) setBillNo(bill.billNumber);
        
        const bItems = await db.billItems.where('billId').equals(editBillId).toArray();
        const initialOrder: Record<number, OrderItem> = {};
        bItems.forEach(bi => {
          const invItem = inventoryItems.find(i => i.name === bi.itemName);
          if (invItem) {
            initialOrder[invItem.id!] = {
              id: invItem.id!,
              name: invItem.name,
              price: invItem.price,
              quantity: bi.quantity,
              imageUrl: invItem.imageUrl
            };
          }
        });
        setOrder(initialOrder);
      };
      loadBill();
    } else if (!editBillId) {
      setBillNo(`GR-${Date.now().toString().slice(-4)}`);
      setOrder({});
    }
  }, [editBillId, inventoryItems?.length]);

  const filteredItems = useMemo(() => {
    if (!inventoryItems) return [];
    return inventoryItems.filter(item => {
      const matchSearch = item.name.toLowerCase().includes(search.toLowerCase()) || item.category.toLowerCase().includes(search.toLowerCase());
      const matchCategory = categoryFilter === 'All' || item.category === categoryFilter;
      return matchSearch && matchCategory;
    });
  }, [inventoryItems, search, categoryFilter]);

  const updateQuantity = (item: any, delta: number) => {
    setOrder(prev => {
      const current = prev[item.id]?.quantity || 0;
      const next = current + delta;
      
      if (next <= 0) {
        const newOrder = { ...prev };
        delete newOrder[item.id];
        return newOrder;
      }
      
      return {
        ...prev,
        [item.id]: {
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: next,
          imageUrl: item.imageUrl
        }
      };
    });
  };

  const orderItems = Object.values(order) as OrderItem[];
  const totalItems = orderItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const handleSaveBill = async () => {
    if (orderItems.length === 0) {
      alert('Please add items to the bill before saving.');
      return;
    }
    try {
      const now = new Date();

      if (editBillId) {
        const oldItems = await db.billItems.where('billId').equals(editBillId).toArray();
        for (const old of oldItems) {
          const inv = await db.items.where('name').equals(old.itemName).first();
          if (inv) {
            await db.items.update(inv.id!, { stockQuantity: inv.stockQuantity + old.quantity });
          }
        }
        await db.billItems.where('billId').equals(editBillId).delete();
        await db.bills.update(editBillId, {
          totalAmount
        });

        const billItems = orderItems.map(item => ({
          billId: editBillId as number,
          itemName: item.name,
          quantity: item.quantity,
          itemPrice: item.price,
          totalPrice: item.price * item.quantity
        }));
        await db.billItems.bulkAdd(billItems);

      } else {
        const billId = await db.bills.add({
          billNumber: billNo,
          totalAmount,
          date: format(now, 'yyyy-MM-dd'),
          time: format(now, 'hh:mm a'),
          paymentMethod: 'Cash',
          status: 'Paid'
        });

        const billItems = orderItems.map(item => ({
          billId: billId as number,
          itemName: item.name,
          quantity: item.quantity,
          itemPrice: item.price,
          totalPrice: item.price * item.quantity
        }));
        await db.billItems.bulkAdd(billItems);
      }

      for (const item of orderItems) {
        if (item.id !== undefined) {
          const invItem = await db.items.get(Number(item.id));
          if (invItem && invItem.id !== undefined) {
            await db.items.update(invItem.id, {
              stockQuantity: Math.max(0, invItem.stockQuantity - item.quantity)
            });
          }
        }
      }

      sendNotification(editBillId ? `Bill Updated` : `Bill Generated`, {
        body: `Bill ${billNo} has been successfully ${editBillId ? 'updated' : 'created'}.`,
        icon: '/pwa-192x192.png'
      });

      setOrder({});
      setShowPreview(false);
      onComplete(); // Go back to dashboard!
    } catch (err: any) {
      console.error(err);
      alert('Failed to save bill: ' + (err?.message || 'Unknown error'));
    }
  };

  if (showPreview) {
    return (
      <div className="flex flex-col h-full bg-[#f4f6f5]">
        <header className="bg-[#0B5C3D] text-white p-4 pb-6 rounded-b-[32px] flex flex-col justify-between shadow-sm relative z-10">
          <div className="flex justify-between items-center mb-2">
            <div className="flex items-center gap-3">
              <button onClick={() => setShowPreview(false)} className="p-1 -ml-1 hover:bg-white/10 rounded-lg transition-colors"><ArrowLeft className="w-6 h-6" /></button>
              <h1 className="text-xl font-bold tracking-wide">Bill Preview</h1>
            </div>
            <Printer className="w-6 h-6" />
          </div>
        </header>

        <div className="flex-1 px-4 pt-6 pb-6 overflow-y-auto w-full">
           <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center w-full max-w-[400px] mx-auto">
             <h2 className="font-bold text-lg text-slate-800 mb-1">Smart Mart Grocery</h2>
             <p className="text-xs text-slate-500 mb-6">Thank You Visit Again!</p>

             <div className="w-full space-y-1 mb-6 text-sm text-slate-600">
               <div className="flex"><span className="w-16">Bill No</span><span>: {billNo}</span></div>
               <div className="flex"><span className="w-16">Date</span><span>: {format(new Date(), 'dd MMM yyyy')}</span></div>
               <div className="flex"><span className="w-16">Time</span><span>: {format(new Date(), 'hh:mm a')}</span></div>
             </div>

             <div className="w-full">
                <div className="grid grid-cols-12 text-xs font-bold text-slate-500 border-b border-dashed border-slate-300 pb-2 mb-2">
                  <div className="col-span-5">Item</div>
                  <div className="col-span-2 text-center">Qty</div>
                  <div className="col-span-2 text-right">Price</div>
                  <div className="col-span-3 text-right">Total</div>
                </div>
                <div className="space-y-3 mb-6">
                  {orderItems.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 text-sm text-slate-700 items-center">
                      <div className="col-span-5 font-medium pr-2 flex items-center gap-2">
                        {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="w-6 h-6 rounded-md object-cover" /> : null}
                        <span className="truncate">{item.name}</span>
                      </div>
                      <div className="col-span-2 text-center">{item.quantity}</div>
                      <div className="col-span-2 text-right">₹{item.price}</div>
                      <div className="col-span-3 text-right font-semibold">₹{item.price * item.quantity}</div>
                    </div>
                  ))}
                </div>
             </div>

             <div className="w-full border-t border-dashed border-slate-300 pt-4 flex justify-between items-center text-lg font-bold text-slate-800">
               <span>Total Amount</span>
               <span>₹{totalAmount}</span>
             </div>
           </div>
        </div>

        <div className="p-4 flex gap-4 shrink-0 bg-white border-t border-slate-100">
           <button onClick={() => setShowPreview(false)} className="flex-1 py-4 border-2 border-slate-200 text-slate-600 rounded-2xl font-bold bg-white">Cancel</button>
           <button onClick={handleSaveBill} className="flex-1 py-4 bg-[#0B5C3D] text-white rounded-2xl font-bold border-2 border-[#0B5C3D]">{editBillId ? 'Update Bill' : 'Save Bill'}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#f4f6f5] relative">
      <header className="bg-[#0B5C3D] text-white p-4 pb-12 rounded-b-[32px] flex flex-col shadow-sm relative z-10 shrink-0">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <button onClick={() => onComplete()} className="p-1 -ml-1 hover:bg-white/10 rounded-lg transition-colors"><ArrowLeft className="w-6 h-6" /></button>
            <h1 className="text-xl font-bold tracking-wide">{editBillId ? 'Edit Bill' : 'New Bill'}</h1>
          </div>
          <span className="text-sm font-medium">Bill No. #{billNo}</span>
        </div>
        
        <div className="absolute left-4 right-4 -bottom-6">
          <div className="bg-white rounded-2xl p-2 flex items-center shadow-md border border-slate-100">
            <Search className="text-slate-400 w-5 h-5 ml-2" />
            <input 
              type="text" 
              placeholder="Search items..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 bg-transparent border-none focus:ring-0 text-slate-700 px-3 py-1 font-medium placeholder:text-slate-400"
            />
            <button className="p-2 bg-slate-100 rounded-xl"><Upload className="w-4 h-4 text-slate-600"/></button>
          </div>
        </div>
      </header>

      <div className="flex gap-2 overflow-x-auto scrollbar-none px-4 pt-10 pb-2 mt-2 shrink-0">
         <button 
           onClick={() => setCategoryFilter('All')} 
           className={cn("px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors border", categoryFilter === 'All' ? "bg-[#0B5C3D] text-white border-[#0B5C3D]" : "bg-white text-slate-600 border-slate-200")}
         >
           All
         </button>
         {CATEGORIES.map(c => (
           <button 
             key={c}
             onClick={() => setCategoryFilter(c)}
             className={cn("px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors border", categoryFilter === c ? "bg-[#0B5C3D] text-white border-[#0B5C3D]" : "bg-white text-slate-600 border-slate-200")}
           >
             {c}
           </button>
         ))}
      </div>

      <div className="flex-1 px-4 overflow-y-auto pb-48 pt-2">
        <div className="grid grid-cols-3 gap-3">
          {filteredItems.map(item => {
            const qty = order[item.id!]?.quantity || 0;
            return (
            <div key={item.id} className="bg-white rounded-2xl p-3 shadow-sm border border-slate-100 flex flex-col items-center gap-2 cursor-pointer relative" onClick={() => updateQuantity(item, 1)}>
               {qty > 0 && <div className="absolute -top-2 -right-2 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold border-2 border-white z-10">{qty}</div>}
               <div className="w-14 h-14 bg-orange-50 rounded-full flex items-center justify-center overflow-hidden shrink-0">
                 {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" /> : <div className="w-8 h-8 rounded-full bg-orange-200" />}
               </div>
               <div className="text-center w-full">
                 <p className="text-xs font-bold text-slate-800 truncate">{item.name}</p>
                 <p className="text-xs text-slate-500 font-semibold mt-0.5">₹{item.price}</p>
               </div>
            </div>
            )
          })}
        </div>
      </div>

      {orderItems.length > 0 && (
        <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-[32px] shadow-[0_-10px_40px_rgba(0,0,0,0.1)] border-t border-slate-100 flex flex-col max-h-[50vh] z-50 transition-transform">
          <div className="py-3 flex justify-center shrink-0">
             <div className="w-12 h-1.5 bg-slate-200 rounded-full" />
          </div>
          
          <div className="px-4 pb-2">
            <h3 className="font-bold text-sm text-slate-800">Bill Items</h3>
          </div>

          <div className="flex-1 overflow-y-auto px-4 space-y-3 pb-4">
             {orderItems.map(item => (
                <div key={item.id} className="flex justify-between items-center py-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center overflow-hidden shrink-0">
                       {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" /> : <div className="w-5 h-5 rounded-full bg-orange-200" />}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">{item.name}</p>
                      <p className="text-xs text-slate-500 font-semibold">₹{item.price}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                     <div className="flex items-center gap-3 bg-slate-50 rounded-full border border-slate-200 px-3 py-1.5">
                       <button onClick={() => updateQuantity(item, -1)} className="text-slate-500 font-bold"><Minus className="w-3 h-3" /></button>
                       <span className="text-sm font-bold text-slate-800 w-4 text-center">{item.quantity}</span>
                       <button onClick={() => updateQuantity(item, 1)} className="text-[#0B5C3D] font-bold"><Plus className="w-3 h-3" /></button>
                     </div>
                     <span className="text-sm font-bold text-slate-800 w-12 text-right">₹{item.price * item.quantity}</span>
                  </div>
                </div>
             ))}
          </div>

          <div className="p-4 bg-white border-t border-slate-50 shrink-0 pb-safe">
            <div className="flex justify-between items-center mb-4 px-2">
               <span className="text-sm font-semibold text-slate-500">Total Items: {totalItems}</span>
               <div className="text-right">
                  <span className="text-xs font-semibold text-slate-500 mr-2">Total Amount</span>
                  <span className="text-lg font-bold text-slate-800">₹{totalAmount}</span>
               </div>
            </div>
            <div className="flex gap-3">
               <button onClick={() => setShowPreview(true)} className="flex-1 py-3.5 bg-emerald-50 text-[#0B5C3D] border border-emerald-100 rounded-2xl font-bold text-sm">Preview</button>
               <button onClick={handleSaveBill} className="flex-1 py-3.5 bg-[#0B5C3D] text-white rounded-2xl font-bold text-sm">{editBillId ? 'Update Bill' : 'Save Bill'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

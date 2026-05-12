import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type ActiveOrder } from '../db';
import { 
  ShoppingCart, 
  Trash2, 
  CheckCircle2,
  Receipt,
  Hash,
  X,
  Plus,
  Save,
  QrCode,
  Smartphone,
  Banknote
} from 'lucide-react';
import { format } from 'date-fns';
import { cn, sendNotification } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface CartItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  imageUrl?: string;
}

export default function POS() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isSuccess, setIsSuccess] = useState(false);
  const [tableNo, setTableNo] = useState<string>('CUST-1');
  const [activeTableId, setActiveTableId] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Online'>('Cash');
  const [showScanner, setShowScanner] = useState(false);

  // Load active orders (running tables)
  const activeOrders = useLiveQuery(async () => {
    const orders = await db.activeOrders.toArray();
    return orders.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  });

  // Auto-load if coming from Order Taking
  useEffect(() => {
    if (activeOrders && activeOrders.length > 0 && cart.length === 0 && !activeTableId) {
      const mostRecent = activeOrders[0];
      const secondsAgo = (Date.now() - mostRecent.updatedAt) / 1000;
      if (secondsAgo < 15) { // If order was created in last 15 seconds
        loadTable(mostRecent);
      }
    }
  }, [activeOrders, cart.length, activeTableId]);

  const saveToTable = async () => {
    if (cart.length === 0 || !tableNo) return;
    
    const orderData = {
      tableNo,
      items: JSON.stringify(cart),
      updatedAt: Date.now()
    };

    if (activeTableId) {
      await db.activeOrders.update(activeTableId, orderData);
    } else {
      const id = await db.activeOrders.add(orderData);
      setActiveTableId(id as number);
    }
  };

  const loadTable = (order: ActiveOrder) => {
    setCart(JSON.parse(order.items));
    setTableNo(order.tableNo);
    setActiveTableId(order.id!);
  };

  const startNewOrder = () => {
    setCart([]);
    setTableNo('CUST-1');
    setActiveTableId(null);
  };

  const removeFromCart = (index: number) => {
    setCart(prev => prev.filter((_, i) => i !== index));
  };

  const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const handleCheckout = async () => {
    if (cart.length === 0) return;

    try {
      const billNumber = `B-${Date.now().toString().slice(-6)}`;
      const date = format(new Date(), 'yyyy-MM-dd');
      const time = format(new Date(), 'hh:mm a');

      const billId = await db.bills.add({
        billNumber: tableNo ? `${billNumber} (${tableNo})` : billNumber,
        totalAmount,
        date,
        time,
        paymentMethod,
        status: 'Paid'
      });

      await Promise.all(cart.map(async item => {
        // Add to bill items
        await db.billItems.add({
          billId: billId as number,
          itemName: item.name,
          quantity: item.quantity,
          itemPrice: item.price,
          totalPrice: item.price * item.quantity
        });

        // Decrement stock
        const dbItem = await db.items.where('name').equals(item.name).first();
        if (dbItem && dbItem.id) {
          await db.items.update(dbItem.id, {
            stockQuantity: Math.max(0, dbItem.stockQuantity - item.quantity)
          });
        }
      }));

      // Remove from active orders if it was saved
      if (activeTableId) {
        await db.activeOrders.delete(activeTableId);
      }

      sendNotification(`Bill Generated`, {
        body: `Bill ${billNumber} has been successfully created.`,
        icon: '/pwa-192x192.png'
      });

      setIsSuccess(true);
      setCart([]);
      setTableNo('CUST-1');
      setActiveTableId(null);
      setTimeout(() => setIsSuccess(false), 2000);
    } catch (error) {
      console.error("Checkout failed:", error);
    }
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-140px)] gap-4 items-center">
      {/* Top Bar - Running Tables */}
      <div className="flex items-center gap-2 sm:gap-3 bg-white p-2 sm:p-3 rounded-2xl border border-slate-200 overflow-x-auto scrollbar-none w-full max-w-4xl mx-auto shrink-0">
        <button 
          onClick={startNewOrder}
          className="flex items-center gap-1.5 px-3 sm:px-4 py-2 bg-blue-50 text-blue-600 rounded-xl font-black text-[10px] sm:text-xs border border-blue-100 whitespace-nowrap hover:bg-blue-100 transition-colors uppercase tracking-wider"
        >
          <Plus className="w-3 h-3 sm:w-4 sm:h-4" />
          NEW BILL
        </button>
        <div className="h-6 w-px bg-slate-200 shrink-0" />
        {activeOrders?.map(order => (
          <button 
            key={order.id}
            onClick={() => loadTable(order)}
            className={cn(
              "px-3 sm:px-4 py-2 rounded-xl font-bold text-[10px] sm:text-xs border transition-all whitespace-nowrap flex items-center gap-1.5",
              activeTableId === order.id 
                ? "bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-100" 
                : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
            )}
          >
            <Hash className="w-3 h-3 opacity-60" />
            {order.tableNo}
          </button>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 flex-1 w-full max-w-4xl mx-auto pb-4">
        {/* Settlement Content */}
        <div className="flex-[3] bg-white rounded-[32px] sm:rounded-[40px] border border-slate-200 shadow-xl flex flex-col overflow-hidden min-h-[300px]">
          <div className="bg-slate-900 px-4 sm:px-8 py-4 sm:py-6 flex justify-between items-center text-white shrink-0">
             <div className="flex items-center gap-2 sm:gap-3">
               <Receipt className="w-5 h-5 sm:w-6 sm:h-6 text-blue-400" />
               <div>
                 <h2 className="font-black text-[10px] sm:text-xs uppercase tracking-widest leading-none">Summary</h2>
                 <p className="text-[9px] sm:text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-wider">{tableNo ? `BILL: ${tableNo}` : 'No Ref'}</p>
               </div>
             </div>
             <div className="flex gap-1 sm:gap-2">
               <button 
                 onClick={saveToTable}
                 className="flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 bg-slate-800 text-white border border-slate-700 rounded-xl text-[10px] font-black hover:bg-slate-700 transition-colors uppercase"
               >
                 <Save className="w-3 h-3" />
                 HOLD
               </button>
               <button 
                onClick={() => setCart([])}
                className="p-1.5 sm:p-2 text-red-400 hover:bg-red-500/10 rounded-xl transition-colors"
               >
                <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
               </button>
             </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-2 sm:space-y-3 font-mono scrollbar-thin">
            {cart.map((item, idx) => (
              <div 
                key={idx}
                className="flex justify-between items-center p-3 sm:p-4 rounded-2xl bg-slate-50 border border-slate-100"
              >
                <div className="flex items-center gap-3 sm:gap-4">
                  <button 
                    onClick={() => removeFromCart(idx)}
                    className="text-red-300 hover:text-red-500 p-1"
                  >
                    <X className="w-3 h-3 sm:w-4 sm:h-4" />
                  </button>
                  {item.imageUrl && (
                    <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-slate-200">
                      <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div>
                    <span className="font-black text-slate-900 text-xs sm:text-sm block leading-tight">{item.name}</span>
                    <span className="text-[10px] sm:text-[11px] text-slate-500 font-bold">
                      {item.quantity} x ₹{item.price}
                    </span>
                  </div>
                </div>
                <div className="font-black text-slate-900 text-xs sm:text-sm">
                  ₹{(item.price * item.quantity).toFixed(2)}
                </div>
              </div>
            ))}
            {cart.length === 0 && (
              <div className="h-48 flex flex-col items-center justify-center text-slate-200">
                <ShoppingCart className="w-12 h-12 mb-3 opacity-20" />
                <p className="text-[10px] font-black tracking-widest uppercase opacity-40">Cart is Empty</p>
              </div>
            )}
          </div>
        </div>

        {/* Right side: Payment Methods */}
        <div className="flex-[2] flex flex-col gap-4 sm:gap-6 min-w-full lg:min-w-[320px]">
          <div className="bg-slate-50 p-4 sm:p-6 rounded-[32px] sm:rounded-[40px] border border-slate-200 shadow-inner flex flex-col">
             <div className="flex flex-col gap-2 mb-4 sm:mb-8">
               <span className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest">Payment Method</span>
               <div className="grid grid-cols-2 lg:grid-cols-1 gap-2 sm:gap-3">
                 <button 
                    onClick={() => setPaymentMethod('Cash')}
                    className={cn(
                      "flex flex-col lg:flex-row items-center justify-center lg:justify-between p-3 sm:p-4 lg:px-6 lg:py-5 rounded-2xl sm:rounded-[28px] border-2 transition-all gap-2 lg:gap-3",
                      paymentMethod === 'Cash' 
                        ? "bg-white text-blue-600 border-blue-600 shadow-lg" 
                        : "bg-transparent text-slate-500 border-slate-200 hover:bg-white/50"
                    )}
                  >
                    <div className="flex flex-col lg:flex-row items-center gap-1 sm:gap-3">
                      <Banknote className="w-4 h-4 sm:w-5 sm:h-5" />
                      <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider">CASH</span>
                    </div>
                    {paymentMethod === 'Cash' && <CheckCircle2 className="hidden lg:block w-5 h-5 text-blue-600" />}
                  </button>
                  <button 
                    onClick={() => setPaymentMethod('Online')}
                    className={cn(
                      "flex flex-col lg:flex-row items-center justify-center lg:justify-between p-3 sm:p-4 lg:px-6 lg:py-5 rounded-2xl sm:rounded-[28px] border-2 transition-all gap-2 lg:gap-3",
                      paymentMethod === 'Online' 
                        ? "bg-white text-blue-600 border-blue-600 shadow-lg" 
                        : "bg-transparent text-slate-500 border-slate-200 hover:bg-white/50"
                    )}
                  >
                    <div className="flex flex-col lg:flex-row items-center gap-1 sm:gap-3">
                      <Smartphone className="w-4 h-4 sm:w-5 sm:h-5" />
                      <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider">ONLINE</span>
                    </div>
                    {paymentMethod === 'Online' && <CheckCircle2 className="hidden lg:block w-5 h-5 text-blue-600" />}
                  </button>
               </div>
             </div>

             <div className="bg-white p-4 sm:p-6 rounded-3xl sm:rounded-[32px] shadow-sm border border-slate-100 mb-4 sm:mb-6">
               <div className="flex justify-between items-baseline">
                 <span className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest">Total</span>
                 <span className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tighter">₹{totalAmount.toFixed(2)}</span>
               </div>
             </div>

             <button 
                onClick={() => {
                  if (paymentMethod === 'Online') {
                    setShowScanner(true);
                  } else {
                    handleCheckout();
                  }
                }}
                disabled={cart.length === 0}
                className="w-full bg-blue-600 text-white font-black py-4 sm:py-6 rounded-2xl sm:rounded-[32px] shadow-xl shadow-blue-500/20 flex items-center justify-center gap-2 sm:gap-3 active:scale-95 transition-all text-[11px] sm:text-sm uppercase tracking-widest disabled:bg-slate-300 disabled:shadow-none"
              >
                <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6" />
                COMPLETE SETTLEMENT
              </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showScanner && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] bg-slate-900/90 backdrop-blur-xl flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }} 
              animate={{ scale: 1, y: 0 }}
              className="bg-white p-8 rounded-[40px] shadow-2xl text-center max-w-sm w-full relative"
            >
              <button 
                onClick={() => setShowScanner(false)}
                className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-6 h-6" />
              </button>
              
              <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <QrCode className="w-12 h-12" />
              </div>
              
              <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight mb-2">Scan & Pay</h2>
              <p className="text-sm font-bold text-slate-500 mb-8 uppercase tracking-widest opacity-60">UPI / QR PAYMENT</p>
              
              <div className="aspect-square bg-slate-100 rounded-[32px] mb-8 flex items-center justify-center border-4 border-dashed border-slate-200 relative overflow-hidden group">
                {/* Mock QR CODE */}
                <div className="w-48 h-48 bg-white p-4 rounded-xl shadow-inner border border-slate-200 flex flex-col items-center justify-center">
                   <QrCode className="w-full h-full text-slate-800" />
                   <p className="text-[8px] font-black text-slate-400 mt-2 tracking-widest uppercase">ID: PAYMENT_LINK_SECURE</p>
                </div>
                <div className="absolute inset-0 bg-blue-600/5 flex items-center justify-center pointer-events-none">
                   <motion.div 
                     animate={{ y: [0, 200, 0] }}
                     transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                     className="w-full h-1 bg-blue-400 absolute top-0" 
                   />
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl mb-8 flex justify-between items-center">
                 <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Amount to Pay</span>
                 <span className="text-2xl font-black text-slate-800">₹{totalAmount.toFixed(2)}</span>
              </div>

              <button 
                onClick={() => {
                  setShowScanner(false);
                  handleCheckout();
                }}
                className="w-full py-4 bg-blue-600 text-white font-black rounded-2xl shadow-xl shadow-blue-100 uppercase tracking-widest active:scale-95 transition-all"
              >
                Payment Received
              </button>
            </motion.div>
          </motion.div>
        )}

        {isSuccess && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-md flex items-center justify-center"
          >
            <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="bg-white p-12 rounded-[50px] shadow-2xl text-center">
              <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center text-white mx-auto mb-4">
                <CheckCircle2 className="w-12 h-12" />
              </div>
              <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tighter">Bill Settled</h2>
              <p className="text-slate-400 font-bold text-xs mt-2 uppercase tracking-widest">Inventory Updated</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

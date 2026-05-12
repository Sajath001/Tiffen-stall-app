import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { 
  ArrowLeft,
  Search,
  Filter,
  Eye,
  Trash2,
  Share2,
  Printer,
  MoreVertical,
  Pencil
} from 'lucide-react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';
import { ConfirmDialog } from './ConfirmDialog';

import jsPDF from 'jspdf';
import { toPng } from 'html-to-image';

export default function BillHistory({ onEditBill, onBack }: { onEditBill?: (billId: number) => void, onBack?: () => void }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'Daily'|'Weekly'|'Monthly'|'All'>('All');
  const [selectedBill, setSelectedBill] = useState<any>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const bills = useLiveQuery(() => db.bills.orderBy('date').reverse().toArray());
  const billItems = useLiveQuery(
    () => selectedBill ? db.billItems.where('billId').equals(selectedBill.id).toArray() : [],
    [selectedBill]
  );

  const filteredBills = bills?.filter(b => {
    let matchesSearch = b.billNumber.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;

    if (filter === 'All') return true;

    const todayStr = format(new Date(), 'yyyy-MM-dd');
    
    if (filter === 'Daily') {
      return b.date === todayStr;
    } else if (filter === 'Weekly') {
      const billDate = new Date(b.date + 'T00:00:00'); // Parse in local timezone accurately
      const today = new Date();
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      return billDate >= weekAgo && billDate <= today;
    } else if (filter === 'Monthly') {
      const billDate = new Date(b.date + 'T00:00:00');
      const today = new Date();
      return billDate.getMonth() === today.getMonth() && billDate.getFullYear() === today.getFullYear();
    }
    return true;
  }) || [];

  const totalSales = filteredBills.reduce((sum, b) => sum + b.totalAmount, 0);

  const handleDelete = () => {
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (selectedBill) {
      await db.bills.delete(selectedBill.id);
      const itemsToDelete = await db.billItems.where('billId').equals(selectedBill.id).toArray();
      await db.billItems.bulkDelete(itemsToDelete.map(i => i.id!));
      setSelectedBill(null);
      setShowDeleteConfirm(false);
    }
  };

  const handleShare = async () => {
    if (selectedBill) {
      let text = `Bill No: ${selectedBill.billNumber}\nDate: ${format(new Date(selectedBill.date), 'dd MMM yyyy')}\nTime: ${selectedBill.time || '10:45 AM'}\n\n`;
      billItems?.forEach((item: any) => {
        text += `${item.itemName} x ${item.quantity} = ₹${item.itemPrice} -> ₹${item.totalPrice}\n`;
      });
      text += `\nTotal Amount: ₹${selectedBill.totalAmount}\n\nThank you! Visit again.`;
      
      if (navigator.share) {
        try {
          await navigator.share({
            title: `Bill ${selectedBill.billNumber}`,
            text: text,
          });
          return;
        } catch (err: any) {
          if (err.name === 'AbortError' || (err.message && err.message.includes('canceled'))) {
            // User just canceled the share dialog
            return;
          }
          console.error('Share failed', err);
        }
      }
      
      try {
        await navigator.clipboard.writeText(text);
        alert("Bill details copied to clipboard!");
      } catch (err) {
        console.error("Failed to copy", err);
        alert("Sharing is not supported on this device/browser.");
      }
    }
  };

  const handlePrint = async () => {
    if (!selectedBill) return;

    const element = document.getElementById('bill-receipt');
    if (!element) {
      window.print();
      return;
    }

    try {
      const dataUrl = await toPng(element, { 
        cacheBust: true,
        backgroundColor: '#ffffff',
        pixelRatio: 2
      });
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const margin = 10;
      const printWidth = pdfWidth - (margin * 2);
      
      const imgProps = pdf.getImageProperties(dataUrl);
      const printHeight = (imgProps.height * printWidth) / imgProps.width;
      
      let heightLeft = printHeight;
      let position = margin;
      const pageImageHeight = pdfHeight - margin * 2;

      pdf.addImage(dataUrl, 'PNG', margin, position, printWidth, printHeight);
      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, pdfHeight - margin, pdfWidth, margin, 'F');
      
      heightLeft -= pageImageHeight;

      while (heightLeft > 0) {
        position -= pageImageHeight;
        pdf.addPage();
        pdf.addImage(dataUrl, 'PNG', margin, position, printWidth, printHeight);
        pdf.setFillColor(255, 255, 255);
        pdf.rect(0, pdfHeight - margin, pdfWidth, margin, 'F');
        pdf.rect(0, 0, pdfWidth, margin, 'F');
        
        heightLeft -= pageImageHeight;
      }
      
      pdf.save(`Bill_${selectedBill.billNumber}.pdf`);
    } catch (err) {
      console.error('Failed to generate PDF', err);
      // Fallback
      window.print();
    }
  };

  if (selectedBill) {
    return (
      <div className="flex flex-col h-full bg-[#f4f6f5]">
        <header className="bg-white text-slate-800 p-4 pb-4 border-b border-slate-100 flex justify-between items-center z-10">
          <div className="flex items-center gap-3">
            <button onClick={() => setSelectedBill(null)} className="p-1 -ml-1 hover:bg-slate-50 rounded-lg transition-colors"><ArrowLeft className="w-6 h-6" /></button>
            <h1 className="text-xl font-bold tracking-tight">Bill Details</h1>
          </div>
          <div className="flex items-center gap-2">
            {onEditBill && (
              <button onClick={() => onEditBill(selectedBill.id)} className="flex items-center gap-1 p-2 bg-[#0B5C3D]/10 text-[#0B5C3D] hover:bg-[#0B5C3D]/20 rounded-xl transition-colors">
                <Pencil className="w-4 h-4" />
                <span className="text-sm font-bold">Edit</span>
              </button>
            )}
            <button className="p-1 -mr-1 hover:bg-slate-50 rounded-lg transition-colors"><MoreVertical className="w-5 h-5 text-slate-600" /></button>
          </div>
        </header>

        <div className="flex-1 px-4 pt-6 pb-32 overflow-y-auto w-full mx-auto">
           <div id="bill-receipt" className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center">
             <div className="w-full text-center mb-6">
                <h2 className="text-xl font-bold text-slate-800 tracking-tight">SJS Tiffen Stall</h2>
                <p className="text-xs text-slate-500 font-medium mt-1">Thank You Visit Again!</p>
             </div>
             <div className="w-full space-y-1 mb-6 text-sm text-slate-600">
               <div className="flex"><span className="w-16">Bill No</span><span className="font-bold text-slate-800">: {selectedBill.billNumber}</span></div>
               <div className="flex"><span className="w-16">Date</span><span>: {format(new Date(selectedBill.date), 'dd MMM yyyy')}</span></div>
               <div className="flex"><span className="w-16">Time</span><span>: {selectedBill.time || '10:45 AM'}</span></div>
             </div>

             <div className="w-full">
                <div className="grid grid-cols-12 text-xs font-bold text-slate-500 border-b border-dashed border-slate-300 pb-2 mb-2">
                  <div className="col-span-5">Item</div>
                  <div className="col-span-2 text-center">Qty</div>
                  <div className="col-span-2 text-right">Price</div>
                  <div className="col-span-3 text-right">Total</div>
                </div>
                <div className="space-y-3 mb-6">
                  {billItems?.map((item: any, idx: number) => (
                    <div key={idx} className="grid grid-cols-12 text-sm text-slate-700">
                      <div className="col-span-5 font-medium pr-2 truncate">{item.itemName}</div>
                      <div className="col-span-2 text-center">{item.quantity}</div>
                      <div className="col-span-2 text-right">₹{item.itemPrice}</div>
                      <div className="col-span-3 text-right font-semibold">₹{item.totalPrice}</div>
                    </div>
                  ))}
                  {(!billItems || billItems.length === 0) && (
                    <div className="text-center text-slate-400 py-4 text-xs italic">Loading items...</div>
                  )}
                </div>
             </div>

             <div className="w-full border-t border-dashed border-slate-300 pt-4 flex justify-between items-center text-lg font-bold text-slate-800">
               <span>Total Amount</span>
               <span>₹{selectedBill.totalAmount}</span>
             </div>
           </div>

           <div className="flex gap-3 mt-6 mb-8">
             <button onClick={handleDelete} className="flex-1 py-3.5 bg-rose-500 text-white rounded-2xl font-bold flex flex-col items-center justify-center gap-1">
               <Trash2 className="w-4 h-4" />
               <span className="text-[10px] uppercase tracking-wider">Delete</span>
             </button>
             <button onClick={handleShare} className="flex-1 py-3.5 border border-emerald-100 bg-emerald-50 text-[#0B5C3D] rounded-2xl font-bold flex flex-col items-center justify-center gap-1">
               <Share2 className="w-4 h-4" />
               <span className="text-[10px] uppercase tracking-wider">Share</span>
             </button>
             <button onClick={handlePrint} className="flex-[1.5] py-3.5 bg-[#0B5C3D] text-white rounded-2xl font-bold flex items-center justify-center gap-2">
               <Printer className="w-5 h-5" />
               <span className="text-sm">Print PDF</span>
             </button>
           </div>
        </div>

        <ConfirmDialog
          isOpen={showDeleteConfirm}
          title="Delete Bill"
          message={`Are you sure you want to delete Bill #${selectedBill.billNumber}? This action cannot be undone.`}
          confirmText="Delete"
          onConfirm={confirmDelete}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-50 relative">
      <header className="bg-[#0B5C3D] text-white p-4 pb-6 flex flex-col relative z-20 shrink-0">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="p-1 -ml-1 hover:bg-white/10 rounded-lg transition-colors"><ArrowLeft className="w-6 h-6" /></button>
            <h1 className="text-xl font-bold tracking-wide">Bill History</h1>
          </div>
          <button className="p-1 -mr-1 hover:bg-white/10 rounded-lg transition-colors"><Filter className="w-5 h-5" /></button>
        </div>

        <div className="bg-white rounded-xl p-1 flex items-center shadow-sm relative mb-4">
           <Search className="text-slate-400 w-5 h-5 ml-2 absolute left-2" />
           <input 
             type="text" 
             placeholder="Search bill no..." 
             value={search}
             onChange={(e) => setSearch(e.target.value)}
             className="w-full pl-9 pr-3 py-2 bg-transparent border-none focus:ring-0 text-slate-700 text-sm font-medium placeholder:text-slate-400"
           />
        </div>
        
        <div className="flex justify-between bg-white/10 p-1 rounded-xl">
           {['Daily', 'Weekly', 'Monthly', 'All'].map(f => (
             <button 
               key={f}
               onClick={() => setFilter(f as any)}
               className={cn("flex-1 py-1.5 rounded-lg text-xs font-bold transition-colors", filter === f ? "bg-white text-[#0B5C3D]" : "text-white hover:bg-white/10")}
             >
               {f}
             </button>
           ))}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 pt-4 pb-32">
         <div className="space-y-0 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden divide-y divide-slate-100">
            {filteredBills.map(bill => (
              <div key={bill.id} className="flex justify-between items-center py-4 px-4 hover:bg-slate-50 transition-colors">
                 <div className="flex flex-col">
                    <span className="font-bold text-slate-800 text-sm">#{bill.billNumber}</span>
                    <span className="text-slate-400 font-medium text-xs mt-1">{format(new Date(bill.date), 'dd MMM yyyy')}</span>
                 </div>
                 <div className="flex items-center gap-4 text-sm">
                    <span className="font-bold text-slate-800 w-12 text-right mr-2">₹{bill.totalAmount}</span>
                    <button 
                      onClick={() => setSelectedBill(bill)} 
                      className="p-2 -mr-2 bg-[#0B5C3D]/10 text-[#0B5C3D] hover:bg-[#0B5C3D]/20 rounded-xl transition-colors"
                    >
                      <Eye className="w-5 h-5" />
                    </button>
                 </div>
              </div>
            ))}

            {filteredBills.length === 0 && (
              <div className="text-center py-12 text-slate-400">
                 <p className="text-sm font-semibold">No bills found</p>
              </div>
            )}
         </div>
      </div>

      <div className="absolute bottom-6 left-4 right-4 bg-[#0B5C3D] rounded-3xl p-4 flex justify-between items-center shadow-lg z-50 text-white">
         <span className="font-semibold text-sm">Total Sales</span>
         <span className="text-xl font-bold tracking-tight">₹{totalSales.toLocaleString()}</span>
      </div>
    </div>
  );
}

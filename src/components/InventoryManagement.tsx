import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { 
  ArrowLeft,
  Search,
  Bell,
  MoreVertical,
  Camera,
  Check,
  Trash2
} from 'lucide-react';
import { cn } from '../lib/utils';
import { CATEGORIES } from '../lib/utils';
import { ConfirmDialog } from './ConfirmDialog';

interface AppProps {
  onBack?: () => void;
}

export default function InventoryManagement({ onBack }: AppProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [isAddingMode, setIsAddingMode] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [imageUrl, setImageUrl] = useState<string>('');
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);

  const items = useLiveQuery(() => db.items.toArray());

  const filteredItems = items?.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter;
    return matchesSearch && matchesCategory;
  }) || [];

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const newItem = {
      name: formData.get('name') as string,
      category: formData.get('category') as string,
      price: Number(formData.get('price')),
      stockQuantity: Number(formData.get('stockQuantity')),
      lowStockAlert: Number(formData.get('lowStockAlert') || 10),
      imageUrl: imageUrl || undefined,
    };

    if (editingItem) {
      await db.items.update(editingItem.id, newItem);
    } else {
      await db.items.add(newItem as any);
    }

    setIsAddingMode(false);
    setEditingItem(null);
    setImageUrl('');
  };

  const handleEdit = (item: any) => {
    setEditingItem(item);
    setImageUrl(item.imageUrl || '');
    setIsAddingMode(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDelete = async (id: number) => {
    setItemToDelete(id);
  };

  const confirmDelete = async () => {
    if (itemToDelete) {
      await db.items.delete(itemToDelete);
      setItemToDelete(null);
      
      // If we are editing the item that was just deleted, close the edit mode
      if (editingItem && editingItem.id === itemToDelete) {
        setIsAddingMode(false);
        setEditingItem(null);
        setImageUrl('');
      }
    }
  };

  if (isAddingMode) {
    return (
      <>
      <div className="flex flex-col h-full bg-white">
        <header className="bg-[#0B5C3D] text-white p-4 pb-6 rounded-b-[32px] flex flex-col shadow-sm relative z-10 shrink-0">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => { setIsAddingMode(false); setEditingItem(null); setImageUrl(''); }} 
                className="p-1 -ml-1 hover:bg-white/10 rounded-lg transition-colors"
                type="button"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>
              <h1 className="text-xl font-bold tracking-wide">{editingItem ? 'Edit Item' : 'Add New Item'}</h1>
            </div>
            <button className="p-1 -mr-1 hover:bg-white/10 rounded-lg transition-colors"><Check className="w-6 h-6" /></button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-6 pb-24">
           <form id="item-form" onSubmit={handleSave} className="space-y-5">
             <div className="flex justify-center mb-6">
                <label htmlFor="image-upload" className="w-24 h-24 bg-slate-100 rounded-3xl border border-slate-200 border-dashed flex flex-col items-center justify-center text-slate-400 gap-1 cursor-pointer overflow-hidden relative">
                   {imageUrl ? (
                     <img src={imageUrl} alt="Upload preview" className="w-full h-full object-cover" />
                   ) : (
                     <>
                       <Camera className="w-8 h-8" />
                       <span className="text-[10px] font-semibold">Tap to upload</span>
                     </>
                   )}
                   <input id="image-upload" type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                </label>
             </div>

             <div className="space-y-1">
               <label className="text-xs font-semibold text-slate-600 block pl-1">Item Name</label>
               <input 
                 type="text" 
                 name="name"
                 defaultValue={editingItem?.name}
                 required
                 className="w-full border border-slate-200 rounded-2xl px-4 py-3 bg-white text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-[#0B5C3D]" 
                 placeholder="Idly"
               />
             </div>

             <div className="space-y-1">
               <label className="text-xs font-semibold text-slate-600 block pl-1">Category</label>
               <select 
                 name="category"
                 defaultValue={editingItem?.category || CATEGORIES[0]}
                 className="w-full border border-slate-200 rounded-2xl px-4 py-3 bg-white text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-[#0B5C3D] appearance-none"
               >
                 {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
               </select>
             </div>

             <div className="space-y-1">
               <label className="text-xs font-semibold text-slate-600 block pl-1">Price (₹)</label>
               <input 
                 type="number" 
                 name="price"
                 step="0.01"
                 defaultValue={editingItem?.price}
                 required
                 className="w-full border border-slate-200 rounded-2xl px-4 py-3 bg-white text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-[#0B5C3D]" 
                 placeholder="10"
               />
             </div>

             <div className="space-y-1">
               <label className="text-xs font-semibold text-slate-600 block pl-1">Stock Quantity</label>
               <input 
                 type="number" 
                 name="stockQuantity"
                 defaultValue={editingItem?.stockQuantity}
                 required
                 className="w-full border border-slate-200 rounded-2xl px-4 py-3 bg-white text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-[#0B5C3D]" 
                 placeholder="50"
               />
             </div>
           </form>
        </div>

        <div className="absolute bottom-6 left-4 right-4 flex gap-4 z-50">
           {editingItem && (
             <button 
               onClick={(e) => { e.preventDefault(); handleDelete(editingItem.id); }} 
               className="w-14 py-4 border border-rose-200 text-rose-500 rounded-2xl font-bold bg-rose-50 flex items-center justify-center shrink-0"
               type="button"
             >
               <Trash2 className="w-5 h-5" />
             </button>
           )}
           <button 
             onClick={() => { setIsAddingMode(false); setEditingItem(null); setImageUrl(''); }} 
             className="flex-1 py-4 border border-emerald-600 text-emerald-700 rounded-2xl font-bold bg-white"
            >
              Cancel
            </button>
           <button 
             form="item-form" 
             type="submit" 
             className="flex-1 py-4 bg-[#0B5C3D] text-white rounded-2xl font-bold shadow-lg shadow-[#0B5C3D]/30"
            >
              Save Item
            </button>
        </div>
      </div>
      <ConfirmDialog
        isOpen={itemToDelete !== null}
        title="Delete Item"
        message="Are you sure you want to delete this menu item? This action cannot be undone."
        confirmText="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setItemToDelete(null)}
      />
    </>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-50 relative">
      {/* Header */}
      <header className="bg-[#0B5C3D] text-white p-4 pb-6 flex flex-col relative z-20 shrink-0">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="p-1 -ml-1 hover:bg-white/10 rounded-lg transition-colors"><ArrowLeft className="w-6 h-6" /></button>
            <h1 className="text-xl font-bold tracking-wide">Menu Items</h1>
          </div>
          <button className="p-1 -mr-1 hover:bg-white/10 rounded-lg transition-colors"><Bell className="w-6 h-6" /></button>
        </div>

        <div className="flex gap-2">
          <div className="flex-1 bg-white rounded-xl p-1 flex items-center shadow-sm relative">
             <Search className="text-slate-400 w-5 h-5 ml-2 absolute left-2" />
             <input 
               type="text" 
               placeholder="Search items..." 
               value={search}
               onChange={(e) => setSearch(e.target.value)}
               className="w-full pl-9 pr-3 py-2 bg-transparent border-none focus:ring-0 text-slate-700 text-sm font-medium placeholder:text-slate-400"
             />
          </div>
          <button 
            onClick={() => setIsAddingMode(true)}
            className="px-4 bg-[#0B5C3D] text-white border border-white/20 rounded-xl font-semibold text-xs whitespace-nowrap shadow-sm hover:bg-[#094A31] transition-colors"
          >
            + Add Item
          </button>
        </div>
      </header>

      <div className="bg-white shadow-sm border-b border-slate-100 z-10 sticky top-0 pb-2">
         {/* Categories overflow */}
         <div className="flex gap-2 overflow-x-auto scrollbar-none px-4 pt-4 pb-2">
           <button 
             onClick={() => setCategoryFilter('All')} 
             className={cn("px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors", categoryFilter === 'All' ? "bg-[#0B5C3D] text-white shadow-sm" : "bg-slate-100 text-slate-500")}
           >
             All
           </button>
           {CATEGORIES.map(c => (
             <button 
               key={c}
               onClick={() => setCategoryFilter(c)}
               className={cn("px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors", categoryFilter === c ? "bg-[#0B5C3D] text-white shadow-sm" : "bg-slate-100 text-slate-500")}
             >
               {c}
             </button>
           ))}
         </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 pb-20 pt-2 px-4">
         <div className="space-y-3">
            {filteredItems.map(item => (
              <div key={item.id} className="bg-white rounded-2xl p-3 shadow-sm border border-slate-100 flex items-center gap-4">
                 <div className="w-14 h-14 bg-orange-50 rounded-xl flex items-center justify-center overflow-hidden shrink-0">
                    {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" /> : <div className="w-10 h-10 rounded-full bg-orange-200" />}
                 </div>
                 <div className="flex-1 min-w-0">
                   <h3 className="font-bold text-slate-800 text-sm truncate">{item.name}</h3>
                   <p className="font-bold text-slate-800 text-sm mt-1">₹ {item.price}</p>
                 </div>
                 <div className="flex items-center gap-4 shrink-0">
                   <span className="text-xs text-slate-400 font-semibold">Stock: {item.stockQuantity}</span>
                   <button 
                     onClick={() => handleEdit(item)}
                     className="p-2 -mr-2 text-slate-400 hover:text-slate-700"
                    >
                     <MoreVertical className="w-5 h-5" />
                   </button>
                 </div>
              </div>
            ))}

            {filteredItems.length === 0 && (
              <div className="text-center py-12 text-slate-400">
                 <p className="text-sm font-semibold">No items found</p>
              </div>
            )}
         </div>
      </div>

      <ConfirmDialog
        isOpen={itemToDelete !== null}
        title="Delete Item"
        message="Are you sure you want to delete this menu item? This action cannot be undone."
        confirmText="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setItemToDelete(null)}
      />
    </div>
  );
}

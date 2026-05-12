import React, { useState } from 'react';
import { db } from '../db';
import { 
  Database, 
  Upload, 
  Download, 
  Trash2, 
  Info, 
  Settings as SettingsIcon,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Moon,
  Sun,
  ArrowLeft
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { ConfirmDialog } from './ConfirmDialog';

interface AppProps {
  onBack?: () => void;
}

export default function Settings({ onBack }: AppProps) {
  const [isSuccess, setIsSuccess] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [showImportConfirm, setShowImportConfirm] = useState<File | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setIsSuccess(true);
    setTimeout(() => setIsSuccess(false), 3000);
  };

  const handleExport = async () => {
    const items = await db.items.toArray();
    const bills = await db.bills.toArray();
    const billItems = await db.billItems.toArray();
    const expenses = await db.expenses.toArray();

    const data = {
      items,
      bills,
      billItems,
      expenses,
      exportDate: new Date().toISOString(),
      version: "1.0"
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Tiffen_Backup_${format(new Date(), 'yyyyMMdd_HHmm')}.json`;
    a.click();
    showSuccess('Database backup exported successfully');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setShowImportConfirm(file);
    e.target.value = ''; // Reset input so same file can be selected again
  };

  const performImport = () => {
    if (!showImportConfirm) return;
    const file = showImportConfirm;
    
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        
        // Use a transaction for safety
        await db.transaction('rw', [db.items, db.bills, db.billItems, db.expenses], async () => {
          if (data.items) {
             await db.items.clear();
             await db.items.bulkAdd(data.items);
          }
          if (data.bills) {
             await db.bills.clear();
             await db.bills.bulkAdd(data.bills);
          }
          if (data.billItems) {
             await db.billItems.clear();
             await db.billItems.bulkAdd(data.billItems);
          }
          if (data.expenses) {
             await db.expenses.clear();
             await db.expenses.bulkAdd(data.expenses);
          }
        });

        showSuccess('Database restored successfully');
      } catch (error) {
        alert('Invalid backup file');
      } finally {
        setShowImportConfirm(null);
      }
    };
    reader.readAsText(file);
  };

  const handleReset = async () => {
    setShowResetConfirm(true);
  };

  const performReset = async () => {
    await db.items.clear();
    await db.bills.clear();
    await db.billItems.clear();
    await db.expenses.clear();
    window.location.reload(); 
  };

  return (
    <div className="space-y-6 pb-20 max-w-3xl mx-auto px-4 pt-4">
      <div className="flex items-center gap-3">
        {onBack && (
          <button onClick={onBack} className="p-2 -ml-2 hover:bg-slate-100 rounded-xl transition-colors">
            <ArrowLeft className="w-6 h-6 text-slate-700" />
          </button>
        )}
        <div>
          <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tight">System Settings</h1>
          <p className="text-sm font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
            <SettingsIcon className="w-4 h-4" />
            Maintenance & Data Control
          </p>
        </div>
      </div>

      {/* Data Management Section */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm divide-y divide-slate-100">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-black text-slate-800 uppercase tracking-tight text-sm">Backup & Recovery</h2>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Local Storage Operations</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button 
              onClick={handleExport}
              className="flex items-center gap-4 p-4 bg-slate-50 hover:bg-slate-100 rounded-2xl border border-slate-200 transition-all text-left"
            >
              <div className="p-3 bg-white rounded-xl shadow-sm text-blue-600">
                <Download className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-slate-800 text-sm">Export Backup</p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Save database as JSON file</p>
              </div>
            </button>

            <label className="flex items-center gap-4 p-4 bg-slate-50 hover:bg-slate-100 rounded-2xl border border-slate-200 transition-all text-left cursor-pointer">
              <div className="p-3 bg-white rounded-xl shadow-sm text-purple-600">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-slate-800 text-sm">Restore Data</p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Upload JSON backup file</p>
              </div>
              <input type="file" accept=".json" onChange={handleImport} className="hidden" />
            </label>
          </div>
        </div>

        <div className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-50 text-red-600 rounded-xl flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-black text-slate-800 uppercase tracking-tight text-sm">Factory Reset</h2>
                <p className="text-[10px] font-bold text-red-400 uppercase tracking-widest">Permanent Data Wipe</p>
              </div>
            </div>
            <button 
              onClick={handleReset}
              className="px-6 py-3 bg-red-50 text-red-600 border border-red-200 rounded-xl font-black text-xs hover:bg-red-100 active:scale-95 transition-all"
            >
              RESET ALL DATA
            </button>
          </div>
        </div>
      </div>

      {/* App Preferences */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-6">
        <div className="flex items-center gap-3">
           <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
            <Info className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-black text-slate-800 uppercase tracking-tight text-sm">App Information</h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Build v1.0.0 (POS System)</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
            <div className="flex items-center gap-3">
              <Lock className="w-5 h-5 text-slate-400" />
              <span className="font-bold text-sm text-slate-700">Display Bill Numbers</span>
            </div>
            <div className="w-10 h-5 bg-blue-600 rounded-full relative">
              <div className="absolute right-1 top-1 w-3 h-3 bg-white rounded-full"></div>
            </div>
          </div>
          
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
            <div className="flex items-center gap-3">
              <Moon className="w-5 h-5 text-slate-400" />
              <span className="font-bold text-sm text-slate-700">Dark Mode Support (Coming Soon)</span>
            </div>
            <div className="w-10 h-5 bg-slate-300 rounded-full relative">
              <div className="absolute left-1 top-1 w-3 h-3 bg-white rounded-full"></div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex gap-3">
           <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
           <p className="text-xs font-bold text-amber-700">
             This application works entirely offline. All your data is stored securely in your browser's private database. Clearing your browser cache or cookies for this site may delete your records. Always perform regular backups.
           </p>
        </div>
      </div>

      {/* Success Notification */}
      {isSuccess && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 bg-green-600 text-white rounded-2xl shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-black text-xs uppercase tracking-widest">{successMsg}</span>
        </div>
      )}

      <ConfirmDialog
        isOpen={showImportConfirm !== null}
        title="Import Database"
        message="Importing will overwrite current data if keys match. It is recommended to reset before import. Do you want to continue?"
        confirmText="Yes, Import"
        onConfirm={performImport}
        onCancel={() => setShowImportConfirm(null)}
        isDestructive={false}
      />

      <ConfirmDialog
        isOpen={showResetConfirm}
        title="Factory Reset"
        message="CRITICAL: This will PERMANENTLY delete all sales, expenses, and items. This CANNOT be undone. Are you absolutely sure?"
        confirmText="Yes, Reset Everything"
        onConfirm={performReset}
        onCancel={() => setShowResetConfirm(false)}
      />
    </div>
  );
}

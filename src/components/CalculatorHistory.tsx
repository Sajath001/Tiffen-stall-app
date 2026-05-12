import React, { useState, useEffect } from 'react';
import { ArrowLeft, Trash2, Receipt, Edit3 } from 'lucide-react';
import { format } from 'date-fns';

interface HistoryItem {
  equation: string;
  result: string;
  timestamp: string;
}

interface AppProps {
  onBack?: () => void;
  onEdit?: () => void;
}

export default function CalculatorHistory({ onBack, onEdit }: AppProps) {
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    const data = JSON.parse(localStorage.getItem('calcHistory') || '[]');
    setHistory(data);
  }, []);

  const clearHistory = () => {
    localStorage.removeItem('calcHistory');
    setHistory([]);
  };

  const removeEntry = (index: number) => {
    const newHistory = [...history];
    newHistory.splice(index, 1);
    localStorage.setItem('calcHistory', JSON.stringify(newHistory));
    setHistory(newHistory);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] sm:h-[calc(100vh-160px)] px-4">
      <div className="flex items-center justify-between pt-6 mb-6 shrink-0">
        <div className="flex items-center gap-3">
          {onBack && (
            <button onClick={onBack} className="p-2 -ml-2 hover:bg-slate-200 rounded-xl transition-colors">
              <ArrowLeft className="w-6 h-6 text-slate-700" />
            </button>
          )}
          <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">Calc History</h2>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest block">Calculation logs</p>
          </div>
        </div>
        
        {history.length > 0 && (
          <button 
            onClick={clearHistory}
            className="text-xs font-bold text-red-500 hover:text-red-700 uppercase tracking-wider"
          >
            Clear All
          </button>
        )}
      </div>

      <div className="flex-1 bg-white rounded-3xl p-4 shadow-sm border border-slate-200 overflow-y-auto mb-4">
        {history.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 opacity-60">
            <Receipt className="w-16 h-16 mb-4 opacity-50" />
            <p className="font-bold uppercase tracking-wider text-sm">No calculations yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((item, idx) => (
              <div key={idx} className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group">
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-sm font-bold text-slate-500 font-mono tracking-tighter break-all">{item.equation} =</span>
                  <span className="text-2xl font-black text-slate-800 tracking-tighter truncate">{item.result}</span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                    {format(new Date(item.timestamp), 'dd MMM yyyy, hh:mm a')}
                  </span>
                </div>
                <div className="flex items-center justify-end gap-2 shrink-0">
                  <button 
                    onClick={() => {
                      localStorage.setItem('editCalc', item.equation);
                      if (onEdit) onEdit();
                    }}
                    className="p-2 text-slate-400 hover:text-blue-500 bg-white rounded-xl shadow-sm transition-all border border-slate-100"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => removeEntry(idx)}
                    className="p-2 text-slate-400 hover:text-red-500 bg-white rounded-xl shadow-sm transition-all border border-slate-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

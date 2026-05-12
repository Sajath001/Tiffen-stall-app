import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Calculator, Delete } from 'lucide-react';
import { cn } from '../lib/utils';

interface AppProps {
  onBack?: () => void;
}

export default function NormalCalculator({ onBack }: AppProps) {
  const [exp, setExp] = useState('0');
  const [isCalculated, setIsCalculated] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const toEdit = localStorage.getItem('editCalc');
    if (toEdit) {
      setExp(toEdit);
      setIsCalculated(true);
      localStorage.removeItem('editCalc');
    }
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [exp]);

  const safeEval = (str: string) => {
    try {
      let toEval = str.replace(/[+\-*/]+$/, '');
      if (!toEval) return '0';
      const val = new Function('return ' + toEval)();
      // Round to prevent long decimals like 0.1+0.2=0.30000000000000004
      return String(Math.round(val * 100000000) / 100000000);
    } catch (e) {
      return '';
    }
  };

  const handleNum = (num: string) => {
    if (isCalculated) {
      setExp(num);
      setIsCalculated(false);
    } else {
      setExp(exp === '0' ? num : exp + num);
    }
  };

  const handleOp = (op: string) => {
    if (isCalculated) setIsCalculated(false);
    
    if (['+', '-', '*', '/'].includes(exp.slice(-1))) {
      setExp(exp.slice(0, -1) + op);
    } else {
      setExp(exp + op);
    }
  };

  const calculate = () => {
    if (!exp || exp === '0') return;
    const total = safeEval(exp);
    if (!total) return;

    const historyData = JSON.parse(localStorage.getItem('calcHistory') || '[]');
    historyData.unshift({
      equation: exp,
      result: total,
      timestamp: new Date().toISOString()
    });
    localStorage.setItem('calcHistory', JSON.stringify(historyData));
    
    setExp(total);
    setIsCalculated(true);
  };

  const liveTotal = safeEval(exp);
  const showLiveTotal = exp !== liveTotal && /[+\-*/]/.test(exp);

  const formatExp = (str: string) => {
    return str.replace(/\*/g, '×').replace(/\//g, '÷');
  };

  const buttonClass = "flex-1 py-4 text-2xl font-black rounded-2xl transition-all active:scale-95 flex items-center justify-center select-none";

  return (
    <div className="flex flex-col h-full px-4 pb-4">
      <div className="flex items-center gap-3 pt-4 mb-4 shrink-0">
        {onBack && (
          <button onClick={onBack} className="p-2 -ml-2 hover:bg-slate-200 rounded-xl transition-colors">
            <ArrowLeft className="w-6 h-6 text-slate-700" />
          </button>
        )}
        <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center shrink-0">
          <Calculator className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">Calculator</h2>
          <p className="text-xs font-bold text-slate-500 uppercase tracking-widest hidden sm:block">Emergency calculate purpose</p>
        </div>
      </div>

      <div className="flex-1 flex flex-col bg-slate-900 rounded-[32px] p-5 shadow-xl overflow-hidden relative">
        <div className="flex-1 flex flex-col items-end justify-end space-y-2 mb-4">
          <div className="text-slate-400 text-2xl md:text-3xl font-mono h-10 w-full text-right overflow-hidden whitespace-nowrap text-ellipsis px-2">
            {showLiveTotal ? `= ${liveTotal}` : ''}
          </div>
          <div 
            ref={scrollRef}
            className="text-white text-5xl md:text-6xl tracking-tighter font-mono overflow-x-auto whitespace-nowrap w-full text-right pb-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
          >
            {formatExp(exp) || '0'}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 md:gap-3 shrink-0 h-3/5 min-h-[320px]">
          <button onClick={() => { setExp('0'); setIsCalculated(false); }} className={cn(buttonClass, "bg-slate-300 text-slate-900")}>C</button>
          <button onClick={() => setExp(exp.length > 1 ? exp.slice(0, -1) : '0')} className={cn(buttonClass, "bg-slate-300 text-slate-900")}><Delete className="w-6 h-6" /></button>
          <button onClick={() => handleOp('/')} className={cn(buttonClass, "bg-blue-500 text-white")}>÷</button>
          <button onClick={() => handleOp('*')} className={cn(buttonClass, "bg-blue-500 text-white")}>×</button>

          <button onClick={() => handleNum('7')} className={cn(buttonClass, "bg-slate-800 text-white hover:bg-slate-700")}>7</button>
          <button onClick={() => handleNum('8')} className={cn(buttonClass, "bg-slate-800 text-white hover:bg-slate-700")}>8</button>
          <button onClick={() => handleNum('9')} className={cn(buttonClass, "bg-slate-800 text-white hover:bg-slate-700")}>9</button>
          <button onClick={() => handleOp('-')} className={cn(buttonClass, "bg-blue-500 text-white")}>-</button>

          <button onClick={() => handleNum('4')} className={cn(buttonClass, "bg-slate-800 text-white hover:bg-slate-700")}>4</button>
          <button onClick={() => handleNum('5')} className={cn(buttonClass, "bg-slate-800 text-white hover:bg-slate-700")}>5</button>
          <button onClick={() => handleNum('6')} className={cn(buttonClass, "bg-slate-800 text-white hover:bg-slate-700")}>6</button>
          <button onClick={() => handleOp('+')} className={cn(buttonClass, "bg-blue-500 text-white")}>+</button>

          <button onClick={() => handleNum('1')} className={cn(buttonClass, "bg-slate-800 text-white hover:bg-slate-700")}>1</button>
          <button onClick={() => handleNum('2')} className={cn(buttonClass, "bg-slate-800 text-white hover:bg-slate-700")}>2</button>
          <button onClick={() => handleNum('3')} className={cn(buttonClass, "bg-slate-800 text-white hover:bg-slate-700")}>3</button>
          <button onClick={calculate} className={cn(buttonClass, "bg-rose-500 text-white row-span-2 shadow-rose-500/40")}>=</button>

          <button onClick={() => handleNum('0')} className={cn(buttonClass, "bg-slate-800 text-white hover:bg-slate-700 col-span-2")}>0</button>
          <button onClick={() => { 
            const parts = exp.split(/[+\-*/]/);
            if(!parts[parts.length - 1].includes('.')) handleNum('.'); 
          }} className={cn(buttonClass, "bg-slate-800 text-white hover:bg-slate-700")}>.</button>
        </div>
      </div>
    </div>
  );
}

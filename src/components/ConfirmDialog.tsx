import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { cn } from '../lib/utils';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDestructive?: boolean;
}

export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  isDestructive = true
}: ConfirmDialogProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="p-6 text-center">
          <div className={cn(
            "w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4",
            isDestructive ? "bg-red-50 text-red-500" : "bg-blue-50 text-blue-500"
          )}>
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-black text-slate-800 tracking-tight mb-2">{title}</h3>
          <p className="text-sm font-medium text-slate-500 leading-relaxed">
            {message}
          </p>
        </div>
        <div className="flex border-t border-slate-100">
          <button
            onClick={onCancel}
            className="flex-1 py-4 text-sm font-bold text-slate-500 hover:bg-slate-50 transition-colors"
          >
            {cancelText}
          </button>
          <div className="w-px bg-slate-100"></div>
          <button
            onClick={onConfirm}
            className={cn(
              "flex-1 py-4 text-sm font-black transition-colors",
              isDestructive ? "text-red-600 hover:bg-red-50" : "text-blue-600 hover:bg-blue-50"
            )}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

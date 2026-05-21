/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  text: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (text: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((text: string, type: ToastType = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      
      {/* Container is fixed top-right or left depending on RTL/LTR but standard top-left to avoid blocking buttons */}
      <div 
        id="toast-notifications-container"
        className="fixed top-6 left-6 z-50 flex flex-col gap-3 pointer-events-none max-w-sm w-full"
        dir="rtl"
      >
        <AnimatePresence>
          {toasts.map((toast) => {
            let bgClass = 'bg-white text-gray-800 border-gray-100 dark:bg-zinc-900 dark:text-zinc-100 dark:border-zinc-800 shadow-xl';
            let Icon = Info;
            let iconColor = 'text-blue-500';

            switch (toast.type) {
              case 'success':
                Icon = CheckCircle2;
                iconColor = 'text-emerald-500';
                break;
              case 'error':
                Icon = AlertCircle;
                iconColor = 'text-rose-500';
                break;
              case 'warning':
                Icon = AlertTriangle;
                iconColor = 'text-amber-500';
                break;
              case 'info':
                Icon = Info;
                iconColor = 'text-indigo-500';
                break;
            }

            return (
              <motion.div
                key={toast.id}
                id={`toast-${toast.id}`}
                layout
                initial={{ opacity: 0, x: -100, scale: 0.9 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -50, scale: 0.9, transition: { duration: 0.2 } }}
                className={`flex items-start gap-3 p-4 rounded-xl border pointer-events-auto ${bgClass}`}
              >
                <div className={`mt-0.5 shrink-0 ${iconColor}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 text-sm font-medium leading-relaxed">
                  {toast.text}
                </div>
                <button
                  type="button"
                  id={`toast-close-${toast.id}`}
                  onClick={() => removeToast(toast.id)}
                  className="shrink-0 p-1 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg text-gray-400 hover:text-gray-600 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastProps> = ({ toasts, onDismiss }) => {
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.14 }}
            className={`pointer-events-auto flex items-start gap-2.5 px-3 py-2 rounded-[4px] border text-[12px] font-medium bg-[#FFFFFF] dark:bg-[#1B1B1B] ${
              t.type === 'success'
                ? 'border-[#5BB98C]/40 text-[#1F5A3F] dark:text-[#7FD1A8]'
                : t.type === 'error'
                  ? 'border-[#E06C75]/40 text-[#8B2B33] dark:text-[#EC8F96]'
                  : 'border-[#DCDCDC] dark:border-[#303030] text-[#141414] dark:text-[#F5F5F5]'
            }`}
          >
            {t.type === 'success' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#5BB98C] mt-0.5" />}
            {t.type === 'error' && <AlertCircle className="w-3.5 h-3.5 shrink-0 text-[#E06C75] mt-0.5" />}
            {t.type === 'info' && <Info className="w-3.5 h-3.5 shrink-0 text-[#FF7849] mt-0.5" />}
            <span className="flex-1 leading-snug">{t.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="opacity-50 hover:opacity-100 transition-opacity"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

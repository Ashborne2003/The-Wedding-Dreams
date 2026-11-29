'use client';

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: 'danger' | 'gold';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm Delete',
  tone = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onCancel}
          className="fixed inset-0 z-[70] bg-[#1E1614]/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#FFFDF9] border border-[#C59B27]/50 p-6 sm:p-7 space-y-5 shadow-[0_24px_60px_-24px_rgba(30,22,20,0.45)]"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 border border-[#C59B27]/45 bg-[#F3EBE0] flex items-center justify-center shrink-0 mt-0.5">
                  <AlertTriangle
                    className="w-4 h-4 text-[#9E1B24]"
                    strokeWidth={1.7}
                  />
                </div>
                <div className="space-y-1">
                  <h3 className="font-serif text-2xl text-[#1E1614] leading-snug">
                    {title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5C4F47] leading-relaxed">
                    {description}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCancel}
                aria-label="Close confirmation dialog"
                className="p-1 text-[#5C4F47] hover:text-[#1E1614] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#C59B27]/25">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2.5 border border-[#C59B27]/45 bg-[#FBF7F0] text-xs font-medium text-[#1E1614] hover:border-[#9E1B24] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={`px-5 py-2.5 text-xs font-medium tracking-wide cursor-pointer ${
                  tone === 'danger'
                    ? 'bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9]'
                    : 'bg-[#C59B27] hover:bg-[#ad861e] text-[#FFFDF9]'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

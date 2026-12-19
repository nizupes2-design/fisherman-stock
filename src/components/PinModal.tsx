import { useEffect, useState } from 'react';
import { Delete, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface PinModalProps {
  open: boolean;
  expectedPin: string;
  onClose: () => void;
  onUnlock: () => void;
}

export function PinModal({ open, expectedPin, onClose, onUnlock }: PinModalProps) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    if (open) {
      setDigits('');
      setError('');
      setShaking(false);
    }
  }, [open]);

  const handleVerify = (code: string) => {
    if (code === expectedPin) {
      setDigits('');
      setError('');
      onUnlock();
    } else {
      setShaking(true);
      setError('Incorrect PIN. Please try again.');
      setTimeout(() => {
        setDigits('');
        setShaking(false);
      }, 360);
    }
  };

  const pressDigit = (d: string) => {
    if (digits.length >= 4 || shaking) return;
    const next = digits + d;
    setDigits(next);
    setError('');
    if (next.length === 4) {
      setTimeout(() => handleVerify(next), 120);
    }
  };

  const backspace = () => {
    if (shaking) return;
    setDigits((prev) => prev.slice(0, -1));
    setError('');
  };

  const clear = () => {
    if (shaking) return;
    setDigits('');
    setError('');
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        pressDigit(e.key);
      } else if (e.key === 'Backspace') {
        backspace();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/35 backdrop-blur-md p-4 animate-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="liquid-glass-strong animate-modal relative w-full max-w-[360px] rounded-[28px] px-6 py-7 text-center">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close PIN prompt"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-neutral-900/5 hover:bg-neutral-900/10 text-neutral-700 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex justify-center mb-3">
          <BrandLogo size="lg" />
        </div>

        <h2 id="pin-modal-title" className="text-lg font-bold text-neutral-900 tracking-tight">
          Admin Access
        </h2>
        <p className="text-xs text-neutral-500 mt-1">Enter 4-digit PIN (Default: 1234)</p>

        <div className={`flex justify-center gap-3.5 mt-5 mb-2 ${shaking ? 'animate-pin-shake' : ''}`}>
          {[0, 1, 2, 3].map((i) => {
            const filled = i < digits.length;
            return (
              <div
                key={i}
                className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                  filled
                    ? 'bg-amber-500 border-amber-500 scale-110 shadow-[0_0_12px_rgba(245,158,11,0.45)]'
                    : 'bg-transparent border-amber-500/45'
                }`}
              />
            );
          })}
        </div>

        <p className="min-h-[18px] text-xs font-medium text-red-600" role="alert">
          {error}
        </p>

        <div className="grid grid-cols-3 gap-2.5 mt-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => pressDigit(num)}
              className="h-14 rounded-2xl border border-neutral-900/8 bg-white/85 hover:bg-white hover:border-amber-500/50 active:scale-95 active:bg-amber-50 font-mono-num text-xl font-semibold text-neutral-900 transition-all cursor-pointer select-none"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={clear}
            className="h-14 rounded-2xl border border-neutral-900/8 bg-white/75 hover:bg-white hover:border-amber-500/40 active:scale-95 text-xs font-semibold text-neutral-600 transition-all cursor-pointer select-none"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => pressDigit('0')}
            className="h-14 rounded-2xl border border-neutral-900/8 bg-white/85 hover:bg-white hover:border-amber-500/50 active:scale-95 active:bg-amber-50 font-mono-num text-xl font-semibold text-neutral-900 transition-all cursor-pointer select-none"
          >
            0
          </button>
          <button
            type="button"
            onClick={backspace}
            aria-label="Backspace"
            className="h-14 rounded-2xl border border-neutral-900/8 bg-white/75 hover:bg-white hover:border-amber-500/40 active:scale-95 text-neutral-700 flex items-center justify-center transition-all cursor-pointer select-none"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

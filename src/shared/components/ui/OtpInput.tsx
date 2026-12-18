import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { cn } from '@/shared/utils/cn';

export type OtpInputStatus = 'idle' | 'verifying' | 'success' | 'error';

export interface OtpInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onComplete?: (code: string) => void;
  length?: number;
  error?: boolean;
  status?: OtpInputStatus;
  shakeKey?: number;
  autoFocusFirst?: boolean;
  disabled?: boolean;
  className?: string;
}

export function OtpInput({
  id,
  value,
  onChange,
  onComplete,
  length = 6,
  error = false,
  status = 'idle',
  shakeKey = 0,
  autoFocusFirst = false,
  disabled = false,
  className,
}: OtpInputProps) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const [isShaking, setIsShaking] = useState(false);
  const digits = Array.from({ length }, (_, idx) => value[idx] ?? '');

  useEffect(() => {
    if (shakeKey <= 0) return;
    setIsShaking(true);
    const timer = window.setTimeout(() => setIsShaking(false), 400);
    return () => window.clearTimeout(timer);
  }, [shakeKey]);

  useEffect(() => {
    if (!autoFocusFirst || disabled) return;
    const timer = window.setTimeout(() => {
      inputsRef.current[0]?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [autoFocusFirst, disabled]);

  const emitChange = (nextValue: string) => {
    const sliced = nextValue.slice(0, length);
    onChange(sliced);
    if (sliced.length === length && /^\d+$/.test(sliced)) {
      onComplete?.(sliced);
    }
  };

  const updateDigitAt = (idx: number, char: string) => {
    const next = [...digits];
    next[idx] = char;
    emitChange(next.join(''));
  };

  const focusIndex = (idx: number) => {
    const clamped = Math.max(0, Math.min(length - 1, idx));
    inputsRef.current[clamped]?.focus();
    inputsRef.current[clamped]?.select();
  };

  const handleChange = (idx: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      updateDigitAt(idx, '');
      return;
    }

    if (clean.length > 1) {
      const next = [...digits];
      for (let i = 0; i < clean.length && idx + i < length; i++) {
        next[idx + i] = clean[i];
      }
      emitChange(next.join(''));
      focusIndex(Math.min(length - 1, idx + clean.length));
      return;
    }

    updateDigitAt(idx, clean);
    if (idx < length - 1) {
      focusIndex(idx + 1);
    }
  };

  const handleKeyDown = (idx: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (digits[idx]) {
        e.preventDefault();
        updateDigitAt(idx, '');
      } else if (idx > 0) {
        e.preventDefault();
        updateDigitAt(idx - 1, '');
        focusIndex(idx - 1);
      }
      return;
    }

    if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      focusIndex(idx - 1);
    } else if (e.key === 'ArrowRight' && idx < length - 1) {
      e.preventDefault();
      focusIndex(idx + 1);
    }
  };

  const handlePaste = (idx: number, e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '');
    if (!pasted) return;
    e.preventDefault();

    const startIdx = pasted.length >= length ? 0 : idx;
    const next = [...digits];
    for (let i = 0; i < pasted.length && startIdx + i < length; i++) {
      next[startIdx + i] = pasted[i];
    }
    emitChange(next.join(''));
    focusIndex(Math.min(length - 1, startIdx + pasted.length - 1));
  };

  const isError = status === 'error' || error;
  const isSuccess = status === 'success';
  const isVerifying = status === 'verifying';
  const isLocked = disabled || isVerifying || isSuccess;

  return (
    <div
      className={cn(
        'flex items-center justify-between gap-2',
        isShaking && 'otp-container-shake',
        className
      )}
    >
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputsRef.current[idx] = el;
          }}
          id={idx === 0 ? id : undefined}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
          maxLength={length}
          disabled={isLocked}
          aria-label={`Chữ số OTP thứ ${idx + 1}`}
          value={digit}
          onChange={(e) => handleChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={(e) => handlePaste(idx, e)}
          onFocus={(e) => e.currentTarget.select()}
          style={isSuccess ? { animationDelay: `${idx * 35}ms` } : undefined}
          className={cn(
            'otp-cell-input h-11 w-11 sm:h-12 sm:w-12 rounded-[8px] border text-center text-[18px] font-semibold transition-all duration-150 outline-none',
            isSuccess
              ? 'border-[#10B981] bg-[#ECFDF5] text-[#065F46] ring-2 ring-[#10B981]/25 dark:border-[#34D399] dark:bg-[#064E3B]/50 dark:text-[#A7F3D0] otp-cell-success'
              : isError
                ? 'border-[#DC2626] bg-[#FEF2F2] text-[#DC2626] focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/20 dark:border-[#F87171] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]'
                : 'bg-white text-[#171329] dark:bg-[#1A1033] dark:text-[#F8FAFC] border-[#E5E1EF] dark:border-[#362666] focus:border-[#6D28D9] dark:focus:border-[#A855F7] focus:ring-2 focus:ring-[#6D28D9]/20',
            isVerifying && 'opacity-75 cursor-wait',
            disabled && !isSuccess && !isVerifying && 'opacity-60 cursor-not-allowed'
          )}
        />
      ))}
    </div>
  );
}

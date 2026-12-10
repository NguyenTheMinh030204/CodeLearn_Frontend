import { CheckCircle2, Loader2 } from 'lucide-react';
import type { LoginSubmitPhase } from '@/features/auth/hooks/useLoginTransition';
import { cn } from '@/shared/utils/cn';

export interface LoginSubmitButtonProps {
  phase: LoginSubmitPhase;
  disabled?: boolean;
  idleLabel?: string;
  loadingLabel?: string;
  successLabel?: string;
  className?: string;
}

const phaseClasses: Record<LoginSubmitPhase, string> = {
  idle: [
    'w-full h-10 px-4 text-[14px] rounded-[8px] cursor-pointer',
    'bg-[#6D28D9] text-white border border-[#6D28D9] shadow-xs',
    'hover:bg-[#7C3AED] hover:border-[#7C3AED] hover:shadow-sm active:scale-[0.98]',
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
  ].join(' '),
  loading: [
    'w-full h-10 px-4 text-[14px] rounded-[8px] cursor-wait',
    'bg-[#6D28D9] text-white border border-[#6D28D9] shadow-sm',
  ].join(' '),
  checkmark: [
    'w-10 h-10 p-0 rounded-full cursor-default',
    'bg-[#10B981] text-white border border-[#10B981]',
    'shadow-[0_6px_18px_-4px_rgba(16,185,129,0.55)]',
  ].join(' '),
  message: [
    'w-full h-10 px-3.5 text-[13.5px] font-semibold rounded-[8px] cursor-default',
    'bg-[#ECFDF5] text-[#065F46] border border-[#6EE7B7]',
    'dark:bg-[#064E3B]/75 dark:text-[#A7F3D0] dark:border-[#10B981]/60',
    'shadow-[0_4px_14px_-4px_rgba(16,185,129,0.22)]',
  ].join(' '),
};

export function LoginSubmitButton({
  phase,
  disabled = false,
  idleLabel = 'Đăng nhập',
  loadingLabel = 'Đang đăng nhập...',
  successLabel = 'Chúc mừng! Đăng nhập thành công',
  className,
}: LoginSubmitButtonProps) {
  const isBusy = phase !== 'idle';

  return (
    <div className="flex justify-center w-full">
      <button
        type="submit"
        disabled={disabled || isBusy}
        aria-busy={phase === 'loading'}
        className={cn(
          'relative inline-flex items-center justify-center overflow-hidden font-medium select-none whitespace-nowrap',
          'transition-[width,border-radius,background-color,border-color,color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          phaseClasses[phase],
          className
        )}
      >
        {phase === 'idle' && <span>{idleLabel}</span>}

        {phase === 'loading' && (
          <span className="inline-flex items-center justify-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
            <span>{loadingLabel}</span>
          </span>
        )}

        {phase === 'checkmark' && (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5 login-check-svg shrink-0"
            aria-hidden="true"
          >
            <path d="M5 13l4 4L19 7" className="login-check-path" />
          </svg>
        )}

        {phase === 'message' && (
          <span
            role="status"
            aria-live="polite"
            className="inline-flex items-center justify-center gap-2 login-success-msg-enter min-w-0"
          >
            <CheckCircle2
              className="h-4 w-4 text-[#059669] dark:text-[#34D399] shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">{successLabel}</span>
          </span>
        )}
      </button>
    </div>
  );
}

import { cn } from '@/shared/utils/cn';

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  id?: string;
}

export function Switch({ checked, onChange, label, disabled, id }: SwitchProps) {
  return (
    <label
      htmlFor={id}
      className={cn(
        'inline-flex items-center gap-2.5 text-[14px] text-[#1C1C1E] select-none',
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      )}
    >
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 rounded-full border border-transparent transition-colors duration-150',
          checked ? 'bg-[#00B48A]' : 'bg-[#D4D4D8]'
        )}
      >
        <span
          className={cn(
            'pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-xs transform transition-transform duration-150 mt-[1px]',
            checked ? 'translate-x-4 ml-[1px]' : 'translate-x-[1px]'
          )}
        />
      </button>
      {label && <span>{label}</span>}
    </label>
  );
}

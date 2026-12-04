import { Search, X } from 'lucide-react';
import { Input } from './Input';
import { cn } from '@/shared/utils/cn';

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Tìm kiếm...',
  className,
  ariaLabel = 'Tìm kiếm',
}: SearchInputProps) {
  return (
    <Input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={cn(className)}
      leftAddon={<Search className="h-4 w-4" />}
      rightAddon={
        value ? (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Xóa từ khóa tìm kiếm"
            className="text-[#888888] hover:text-[#0A0A0A] p-0.5 rounded"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : undefined
      }
    />
  );
}

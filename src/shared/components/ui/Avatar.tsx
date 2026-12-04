import { cn } from '@/shared/utils/cn';
import { getInitials } from '@/shared/utils/format';

export interface AvatarProps {
  name: string;
  src?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeClasses = {
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-9 w-9 text-[13px]',
  lg: 'h-14 w-14 text-[18px]',
};

export function Avatar({ name, src, size = 'md', className }: AvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn('rounded-full object-cover border border-[#E5E5E5] shrink-0', sizeClasses[size], className)}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={cn(
        'rounded-full bg-[#1C1C1E] text-white font-semibold flex items-center justify-center shrink-0 select-none',
        sizeClasses[size],
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}

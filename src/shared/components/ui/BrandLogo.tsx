import { cn } from '@/shared/utils/cn';

export interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  textClassName?: string;
  className?: string;
}

const sizeClasses = {
  sm: 'h-8 w-8 rounded-[8px]',
  md: 'h-10 w-10 rounded-[10px]',
  lg: 'h-12 w-12 rounded-[12px]',
  xl: 'h-16 w-16 rounded-[14px]',
};

export function BrandLogo({
  size = 'md',
  showText = true,
  textClassName,
  className,
}: BrandLogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 shrink-0', className)}>
      <img
        src="/logo-codelearn.jpg"
        alt="CodeLearn"
        className={cn(
          'object-contain bg-white border border-[#E2E8F0] p-0.5 shrink-0 shadow-xs',
          sizeClasses[size]
        )}
      />
      {showText && (
        <span className={cn('text-[18px] font-bold tracking-tight', textClassName)}>
          CodeLearn
        </span>
      )}
    </span>
  );
}

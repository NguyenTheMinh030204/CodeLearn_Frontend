import { cn } from '@/shared/utils/cn';

export interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  textClassName?: string;
  className?: string;
}

const iconSizeClasses = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
  xl: 'h-16 w-16',
};

const textSizeClasses = {
  sm: 'text-[17px]',
  md: 'text-[19px]',
  lg: 'text-[22px]',
  xl: 'text-[26px]',
};

export function OwlLogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect width="64" height="64" rx="16" fill="#FFFFFF" />
      <rect x="1.5" y="1.5" width="61" height="61" rx="14.5" stroke="#E2E8F0" strokeWidth="2" />
      {/* Owl head & ear tufts (Black / Ink) */}
      <path
        d="M16 9L23.5 13C26.1 11.9 29 11.3 32 11.3C35 11.3 37.9 11.9 40.5 13L48 9L46.7 18.5C48.7 21.2 49.8 24.5 49.8 28C49.8 36.2 41.9 41.5 32 41.5C22.1 41.5 14.2 36.2 14.2 28C14.2 24.5 15.3 21.2 17.3 18.5L16 9Z"
        fill="#0F172A"
      />
      {/* Owl chest accent (Primary blue) */}
      <path
        d="M22 32.5C22 28.8 26.5 26.5 32 26.5C37.5 26.5 42 28.8 42 32.5C42 37.1 37.5 40 32 40C26.5 40 22 37.1 22 32.5Z"
        fill="#2563EB"
      />
      {/* Owl eye rings (Primary blue) */}
      <circle cx="24.5" cy="21.5" r="6.5" fill="#2563EB" />
      <circle cx="39.5" cy="21.5" r="6.5" fill="#2563EB" />
      {/* Owl eye sclera */}
      <circle cx="24.5" cy="21.5" r="4.3" fill="#FFFFFF" />
      <circle cx="39.5" cy="21.5" r="4.3" fill="#FFFFFF" />
      {/* Owl pupils (Black) */}
      <circle cx="25" cy="21.5" r="2.2" fill="#0F172A" />
      <circle cx="39" cy="21.5" r="2.2" fill="#0F172A" />
      {/* Eye glints */}
      <circle cx="25.9" cy="20.4" r="0.9" fill="#FFFFFF" />
      <circle cx="39.9" cy="20.4" r="0.9" fill="#FFFFFF" />
      {/* Owl beak */}
      <path
        d="M32 22.8L34.7 26L32 28.8L29.3 26L32 22.8Z"
        fill="#3B82F6"
        stroke="#0F172A"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {/* Brand text inside icon: CoLe */}
      <text
        x="32"
        y="55.5"
        textAnchor="middle"
        fontFamily="Inter, ui-sans-serif, system-ui, sans-serif"
        fontSize="13.5"
        fontWeight="800"
        letterSpacing="-0.4"
      >
        <tspan fill="#0F172A">Co</tspan>
        <tspan fill="#2563EB">Le</tspan>
      </text>
    </svg>
  );
}

export function BrandLogo({
  size = 'md',
  showText = true,
  textClassName,
  className,
}: BrandLogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 shrink-0', className)} aria-label="CodeLearn">
      <OwlLogoMark className={cn('shrink-0 shadow-xs rounded-[10px]', iconSizeClasses[size])} />
      {showText && (
        <span
          className={cn(
            'font-bold tracking-tight leading-none select-none',
            textSizeClasses[size],
            textClassName
          )}
        >
          <span>Code</span>
          <span className="text-[#2563EB] dark:text-[#3B82F6]">Learn</span>
        </span>
      )}
    </span>
  );
}

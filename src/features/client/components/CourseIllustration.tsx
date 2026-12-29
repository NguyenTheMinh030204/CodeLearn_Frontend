import { useState } from 'react';
import {
  Braces,
  Cpu,
  Database,
  GitBranch,
  Layers,
  Layout,
  Server,
  Terminal,
} from 'lucide-react';
import type { CategoryCode } from '@/shared/types/learning.types';
import { cn } from '@/shared/utils/cn';

interface IllustrationConfig {
  label: string;
  tag: string;
  bgClass: string;
  accentClass: string;
  strokeClass: string;
  icon: typeof Braces;
}

const ILLUSTRATION_MAP: Record<string, IllustrationConfig> = {
  PROGRAMMING: {
    label: 'C / C++ / C#',
    tag: 'Nền tảng',
    bgClass: 'bg-[#F8FAFC] dark:bg-[#161E2E]',
    accentClass:
'text-[#334155] border-[#CBD5E1] bg-white dark:bg-[#1E293B] dark:text-[#F1F5F9] dark:border-[#334155]',
    strokeClass: 'text-[#CBD5E1] dark:text-[#334155]',
    icon: Terminal,
  },
  DSA: {
    label: 'Thuật toán & CTDL',
    tag: 'Big-O',
    bgClass: 'bg-[#FAF8FF] dark:bg-[#1A162B]',
    accentClass:
'text-[#6D28D9] border-[#DDD6FE] bg-white dark:bg-[#1E293B] dark:text-[#A855F7] dark:border-[#334155]',
    strokeClass: 'text-[#DDD6FE] dark:text-[#4C1D95]',
    icon: GitBranch,
  },
  LANGUAGES: {
    label: 'Java / JS / Python',
    tag: 'Ngôn ngữ',
    bgClass: 'bg-[#FFFDF7] dark:bg-[#231C11]',
    accentClass:
'text-[#B45309] border-[#FDE68A] bg-white dark:bg-[#1E293B] dark:text-[#FBBF24] dark:border-[#334155]',
    strokeClass: 'text-[#FDE68A] dark:text-[#78350F]',
    icon: Braces,
  },
  FRONTEND: {
    label: 'HTML / CSS / React',
    tag: 'Giao diện',
    bgClass: 'bg-[#F5FDFC] dark:bg-[#0F2425]',
    accentClass:
'text-[#0D9488] border-[#99F6E4] bg-white dark:bg-[#1E293B] dark:text-[#2DD4BF] dark:border-[#334155]',
    strokeClass: 'text-[#CCFBF1] dark:text-[#115E59]',
    icon: Layout,
  },
  BACKEND: {
    label: 'ASP.NET Core API',
    tag: 'Máy chủ',
    bgClass: 'bg-[#FAF8FF] dark:bg-[#241747]/70',
    accentClass:
'text-[#6D28D9] border-[#DDD6FE] bg-white dark:bg-[#241747] dark:text-[#A855F7] dark:border-[#5B21B6]',
    strokeClass: 'text-[#DDD6FE] dark:text-[#5B21B6]',
    icon: Server,
  },
  DATABASE: {
    label: 'PostgreSQL / SQL',
    tag: 'Dữ liệu',
    bgClass: 'bg-[#F6FDF8] dark:bg-[#112419]',
    accentClass:
'text-[#15803D] border-[#BBF7D0] bg-white dark:bg-[#1E293B] dark:text-[#4ADE80] dark:border-[#334155]',
    strokeClass: 'text-[#BBF7D0] dark:text-[#166534]',
    icon: Database,
  },
  DEVTOOLS: {
    label: 'Git / Docker / Bash',
    tag: 'Môi trường',
    bgClass: 'bg-[#F8FAFC] dark:bg-[#181E29]',
    accentClass:
'text-[#334155] border-[#CBD5E1] bg-white dark:bg-[#1E293B] dark:text-[#CBD5E1] dark:border-[#334155]',
    strokeClass: 'text-[#CBD5E1] dark:text-[#334155]',
    icon: Cpu,
  },
};

function TopicSchematic({ categoryCode, className }: { categoryCode: string; className?: string }) {
  switch (categoryCode) {
    case 'DSA':
      return (
        <svg viewBox="0 0 180 110" fill="none" className={className} aria-hidden="true">
          <line x1="90" y1="22" x2="48" y2="54" stroke="currentColor" strokeWidth="1.5" />
          <line x1="90" y1="22" x2="132" y2="54" stroke="currentColor" strokeWidth="1.5" />
          <line x1="48" y1="54" x2="26" y2="88" stroke="currentColor" strokeWidth="1.5" />
          <line x1="48" y1="54" x2="70" y2="88" stroke="currentColor" strokeWidth="1.5" />
          <line x1="132" y1="54" x2="112" y2="88" stroke="currentColor" strokeWidth="1.5" />
          <line x1="132" y1="54" x2="154" y2="88" stroke="currentColor" strokeWidth="1.5" />
          {[
            [90, 22],
            [48, 54],
            [132, 54],
            [26, 88],
            [70, 88],
            [112, 88],
            [154, 88],
          ].map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={idx === 0 ? 10 : 8}
              fill="white"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          ))}
        </svg>
      );
    case 'FRONTEND':
      return (
        <svg viewBox="0 0 180 110" fill="none" className={className} aria-hidden="true">
          <rect x="16" y="14" width="148" height="82" rx="6" stroke="currentColor" strokeWidth="1.5" />
          <line x1="16" y1="30" x2="164" y2="30" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="26" cy="22" r="2.2" fill="currentColor" />
          <circle cx="34" cy="22" r="2.2" fill="currentColor" />
          <circle cx="42" cy="22" r="2.2" fill="currentColor" />
          <rect x="26" y="40" width="40" height="46" rx="4" stroke="currentColor" strokeWidth="1.5" />
          <rect x="74" y="40" width="80" height="20" rx="4" stroke="currentColor" strokeWidth="1.5" />
          <rect x="74" y="66" width="37" height="20" rx="4" stroke="currentColor" strokeWidth="1.5" />
          <rect x="117" y="66" width="37" height="20" rx="4" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'BACKEND':
      return (
        <svg viewBox="0 0 180 110" fill="none" className={className} aria-hidden="true">
          <rect x="14" y="34" width="44" height="42" rx="6" stroke="currentColor" strokeWidth="1.5" />
          <rect x="72" y="20" width="44" height="70" rx="6" stroke="currentColor" strokeWidth="1.5" />
          <rect x="130" y="34" width="36" height="42" rx="6" stroke="currentColor" strokeWidth="1.5" />
          <line x1="58" y1="48" x2="72" y2="48" stroke="currentColor" strokeWidth="1.5" />
          <line x1="58" y1="62" x2="72" y2="62" stroke="currentColor" strokeWidth="1.5" />
          <line x1="116" y1="55" x2="130" y2="55" stroke="currentColor" strokeWidth="1.5" />
          <line x1="82" y1="38" x2="106" y2="38" stroke="currentColor" strokeWidth="1.5" />
          <line x1="82" y1="52" x2="106" y2="52" stroke="currentColor" strokeWidth="1.5" />
          <line x1="82" y1="66" x2="98" y2="66" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'DATABASE':
      return (
        <svg viewBox="0 0 180 110" fill="none" className={className} aria-hidden="true">
          <rect x="18" y="18" width="58" height="74" rx="5" stroke="currentColor" strokeWidth="1.5" />
          <line x1="18" y1="34" x2="76" y2="34" stroke="currentColor" strokeWidth="1.5" />
          <line x1="26" y1="48" x2="66" y2="48" stroke="currentColor" strokeWidth="1.5" />
          <line x1="26" y1="62" x2="58" y2="62" stroke="currentColor" strokeWidth="1.5" />
          <line x1="26" y1="76" x2="64" y2="76" stroke="currentColor" strokeWidth="1.5" />
          <rect x="104" y="28" width="58" height="58" rx="5" stroke="currentColor" strokeWidth="1.5" />
          <line x1="104" y1="44" x2="162" y2="44" stroke="currentColor" strokeWidth="1.5" />
          <line x1="112" y1="58" x2="150" y2="58" stroke="currentColor" strokeWidth="1.5" />
          <line x1="112" y1="72" x2="144" y2="72" stroke="currentColor" strokeWidth="1.5" />
          <path d="M76 52 H90 V58 H104" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'DEVTOOLS':
      return (
        <svg viewBox="0 0 180 110" fill="none" className={className} aria-hidden="true">
          <line x1="28" y1="34" x2="152" y2="34" stroke="currentColor" strokeWidth="1.5" />
          <path d="M62 34 C76 34 76 74 92 74 H132" stroke="currentColor" strokeWidth="1.5" />
          {[
            [36, 34],
            [62, 34],
            [106, 34],
            [144, 34],
            [92, 74],
            [132, 74],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="6.5" fill="white" stroke="currentColor" strokeWidth="1.5" />
          ))}
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 180 110" fill="none" className={className} aria-hidden="true">
          <rect x="18" y="16" width="144" height="78" rx="6" stroke="currentColor" strokeWidth="1.5" />
          <line x1="32" y1="36" x2="84" y2="36" stroke="currentColor" strokeWidth="1.5" />
          <line x1="44" y1="50" x2="128" y2="50" stroke="currentColor" strokeWidth="1.5" />
          <line x1="44" y1="64" x2="108" y2="64" stroke="currentColor" strokeWidth="1.5" />
          <line x1="32" y1="78" x2="72" y2="78" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
  }
}

export function CourseIllustration({
  categoryCode,
  thumbnailUrl,
  title,
  compact = false,
  inset = true,
  className,
}: {
  categoryCode: string;
  thumbnailUrl?: string | null;
  title?: string;
  compact?: boolean;
  inset?: boolean;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);

  if (thumbnailUrl && !imgError) {
    const content = (
      <div
        className={cn(
          'relative overflow-hidden bg-[#F5F7FA] dark:bg-[#17152F] select-none',
          inset && 'rounded-[9px] ring-1 ring-black/5 dark:ring-white/10',
          compact ? 'h-24' : 'h-36',
          className
        )}
      >
        <img
          src={thumbnailUrl}
          alt={title ?? categoryCode}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );

    return inset ? <div className="p-2.5 pb-0">{content}</div> : content;
  }

  const cfg =
    ILLUSTRATION_MAP[categoryCode as CategoryCode] ?? {
      label: 'Lập trình',
      tag: 'Khóa học',
      bgClass: 'bg-[#FAFAFA]',
      accentClass: 'text-[#0A0A0A] border-[#E5E5E5] bg-white',
      strokeClass: 'text-[#E5E7EB]',
      icon: Layers,
    };
  const Icon = cfg.icon;

  const fallback = (
    <div
      className={cn(
        'relative overflow-hidden flex items-center justify-between px-5 select-none',
        inset
          ? 'rounded-[9px] ring-1 ring-black/5 dark:ring-white/10'
          : 'border-b border-[#E5E7EB]',
        cfg.bgClass,
        compact ? 'h-24' : 'h-36',
        className
      )}
    >
      <TopicSchematic
        categoryCode={categoryCode}
        className={cn(
          'pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-80',
          compact ? 'hidden' : 'h-28 w-44',
          cfg.strokeClass
        )}
      />

      <div className={cn('space-y-1.5 z-10', compact ? 'max-w-full' : 'max-w-[65%]')}>
        <span className="inline-block text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
          {cfg.tag}
        </span>
        <p className="text-[14px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight leading-snug">
          {cfg.label}
        </p>
      </div>

      {!compact && (
        <div
          className={cn(
            'z-10 h-11 w-11 rounded-[10px] border flex items-center justify-center shrink-0 shadow-xs',
            cfg.accentClass
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  );

  return inset ? <div className="p-2.5 pb-0">{fallback}</div> : fallback;
}

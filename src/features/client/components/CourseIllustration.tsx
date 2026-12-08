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
  icon: typeof Braces;
}

const ILLUSTRATION_MAP: Record<CategoryCode, IllustrationConfig> = {
  PROGRAMMING: {
    label: 'C / C++ / C#',
    tag: 'Nền tảng',
    bgClass: 'bg-[#F1F5F9] dark:bg-[#161E2E]',
    accentClass: 'text-[#1E293B] border-[#CBD5E1] bg-white dark:bg-[#1E293B] dark:text-[#F1F5F9] dark:border-[#334155]',
    icon: Terminal,
  },
  DSA: {
    label: 'Thuật toán & CTDL',
    tag: 'Big-O',
    bgClass: 'bg-[#F5F3FF] dark:bg-[#1A162B]',
    accentClass: 'text-[#6D28D9] border-[#DDD6FE] bg-white dark:bg-[#1E293B] dark:text-[#A855F7] dark:border-[#334155]',
    icon: GitBranch,
  },
  LANGUAGES: {
    label: 'Java / JS / Python',
    tag: 'Ngôn ngữ',
    bgClass: 'bg-[#FFFBEB] dark:bg-[#231C11]',
    accentClass: 'text-[#B45309] border-[#FDE68A] bg-white dark:bg-[#1E293B] dark:text-[#FBBF24] dark:border-[#334155]',
    icon: Braces,
  },
  FRONTEND: {
    label: 'HTML / CSS / React',
    tag: 'Giao diện',
    bgClass: 'bg-[#F0FDFA] dark:bg-[#0F2425]',
    accentClass: 'text-[#0D9488] border-[#99F6E4] bg-white dark:bg-[#1E293B] dark:text-[#2DD4BF] dark:border-[#334155]',
    icon: Layout,
  },
  BACKEND: {
    label: 'ASP.NET Core API',
    tag: 'Máy chủ',
    bgClass: 'bg-[#F3E8FF] dark:bg-[#2E1F59]/70',
    accentClass: 'text-[#6D28D9] border-[#DDD6FE] bg-white dark:bg-[#241747] dark:text-[#A855F7] dark:border-[#5B21B6]',
    icon: Server,
  },
  DATABASE: {
    label: 'PostgreSQL / SQL',
    tag: 'Dữ liệu',
    bgClass: 'bg-[#F0FDF4] dark:bg-[#112419]',
    accentClass: 'text-[#15803D] border-[#BBF7D0] bg-white dark:bg-[#1E293B] dark:text-[#4ADE80] dark:border-[#334155]',
    icon: Database,
  },
  DEVTOOLS: {
    label: 'Git / Docker / Bash',
    tag: 'Môi trường',
    bgClass: 'bg-[#F8FAFC] dark:bg-[#181E29]',
    accentClass: 'text-[#334155] border-[#CBD5E1] bg-white dark:bg-[#1E293B] dark:text-[#CBD5E1] dark:border-[#334155]',
    icon: Cpu,
  },
};

export function CourseIllustration({
  categoryCode,
  thumbnailUrl,
  title,
  compact = false,
  className,
}: {
  categoryCode: string;
  thumbnailUrl?: string | null;
  title?: string;
  compact?: boolean;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);

  if (thumbnailUrl && !imgError) {
    return (
      <div
        className={cn(
          'relative overflow-hidden border-b border-[#EDEDED] bg-[#F5F7FA] select-none',
          compact ? 'h-24' : 'h-32',
          className
        )}
      >
        <img
          src={thumbnailUrl}
          alt={title ?? categoryCode}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  const cfg =
    ILLUSTRATION_MAP[categoryCode as CategoryCode] ?? {
      label: 'Lập trình',
      tag: 'Khóa học',
      bgClass: 'bg-[#FAFAFA]',
      accentClass: 'text-[#0A0A0A] border-[#E5E5E5] bg-white',
      icon: Layers,
    };
  const Icon = cfg.icon;

  return (
    <div
      className={cn(
        'relative overflow-hidden border-b border-[#EDEDED] flex items-center justify-between px-5 select-none',
        cfg.bgClass,
        compact ? 'h-24' : 'h-32',
        className
      )}
    >
      <div className="space-y-1.5 z-10">
        <span className="inline-block text-[11px] font-mono font-medium uppercase tracking-wider text-[#5A5A5C]">
          {cfg.tag}
        </span>
        <p className="text-[14px] font-semibold text-[#0A0A0A] tracking-tight">{cfg.label}</p>
      </div>
      <div
        className={cn(
          'h-12 w-12 rounded-[10px] border flex items-center justify-center shrink-0 shadow-xs',
          cfg.accentClass
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
    </div>
  );
}

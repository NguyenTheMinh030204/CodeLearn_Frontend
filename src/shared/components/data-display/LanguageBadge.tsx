import { cn } from '@/shared/utils/cn';

const LANGUAGE_DOT_COLORS: Array<{ match: RegExp; color: string }> = [
  { match: /c#|csharp|dotnet/i, color: '#7C3AED' },
  { match: /c\+\+|cpp|\bc\b/i, color: '#0284C7' },
  { match: /python/i, color: '#0D9488' },
  { match: /java(?!script)/i, color: '#EA580C' },
  { match: /sql/i, color: '#D97706' },
  { match: /typescript|ts/i, color: '#2563EB' },
  { match: /javascript|js/i, color: '#EAB308' },
  { match: /react/i, color: '#06B6D4' },
  { match: /html|css/i, color: '#E11D48' },
];

export function getLanguageDotColor(languageName: string): string {
  const found = LANGUAGE_DOT_COLORS.find((item) => item.match.test(languageName));
  return found?.color ?? '#6D28D9';
}

export function LanguageBadge({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--color-charcoal)] whitespace-nowrap',
        className
      )}
    >
      <span
        aria-hidden="true"
        className="h-2 w-2 rounded-full shrink-0"
        style={{ backgroundColor: getLanguageDotColor(name) }}
      />
      <span>{name}</span>
    </span>
  );
}

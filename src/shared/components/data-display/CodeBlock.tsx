import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

export interface CodeBlockProps {
  code: string;
  language?: string;
  className?: string;
}

export function CodeBlock({ code, language, className }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className={cn('rounded-[8px] border border-[#1F1F1F] bg-[#1C1C1E] overflow-hidden', className)}>
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-[#2C2C2E] text-[12px] text-[#B3B3B3]">
        <span className="font-mono uppercase tracking-wide">{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-[#B3B3B3] hover:text-white transition-colors"
          aria-label="Sao chép mã nguồn"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-[#00D4A4]" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Đã sao chép' : 'Sao chép'}</span>
        </button>
      </div>
      <pre className="p-3.5 overflow-x-auto text-[13px] leading-relaxed text-white font-mono m-0">
        <code>{code}</code>
      </pre>
    </div>
  );
}

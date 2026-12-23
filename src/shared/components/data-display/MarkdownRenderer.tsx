import { useState, type ComponentPropsWithoutRef } from 'react';
import { Check, Copy } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '@/shared/utils/cn';

export interface MarkdownHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export function extractMarkdownHeadings(markdown: string): MarkdownHeading[] {
  const lines = markdown.split(/\r?\n/);
  const headings: MarkdownHeading[] = [];
  let inFence = false;

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = /^(#{2,3})\s+(.+)$/.exec(line.trim());
    if (match) {
      const level = match[1].length as 2 | 3;
      const text = match[2].replace(/[`*_]/g, '').trim();
      const id = slugifyHeading(text);
      headings.push({ id, text, level });
    }
  }
  return headings;
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function PreWithCopy({ children, ...props }: ComponentPropsWithoutRef<'pre'>) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const codeText =
      typeof children === 'object' &&
      children !== null &&
      'props' in children &&
      typeof (children as { props?: { children?: unknown } }).props?.children === 'string'
        ? (children as { props: { children: string } }).props.children
        : '';
    if (!codeText) return;
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Trình duyệt không hỗ trợ Clipboard API
    }
  };

  return (
    <div className="relative group">
      <button
        type="button"
        onClick={handleCopy}
        aria-label="Sao chép đoạn mã"
        className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 px-2 py-1 rounded-[5px] text-[11px] font-medium bg-[#1E293B] text-[#E2E8F0] border border-[#334155] opacity-80 hover:opacity-100 transition-opacity"
      >
        {copied ? (
          <>
            <Check className="h-3 w-3 text-[#22C55E]" />
            <span>Đã chép</span>
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" />
            <span>Sao chép</span>
          </>
        )}
      </button>
      <pre {...props}>{children}</pre>
    </div>
  );
}

export interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export function MarkdownRenderer({ content, className }: MarkdownRendererProps) {
  return (
    <div className={cn('markdown-prose break-words', className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre: PreWithCopy,
          a: ({ children, ...props }) => (
            <a
              className="text-[#6D28D9] dark:text-[#C084FC] font-medium underline underline-offset-2 hover:opacity-80"
              {...props}
            >
              {children}
            </a>
          ),
          h2: ({ children, ...props }) => {
            const text = String(children ?? '');
            return (
              <h2 id={slugifyHeading(text)} className="scroll-mt-24" {...props}>
                {children}
              </h2>
            );
          },
          h3: ({ children, ...props }) => {
            const text = String(children ?? '');
            return (
              <h3 id={slugifyHeading(text)} className="scroll-mt-24" {...props}>
                {children}
              </h3>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

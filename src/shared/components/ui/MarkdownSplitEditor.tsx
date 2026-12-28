import { useState } from 'react';
import { Columns2, Eye, FileEdit } from 'lucide-react';
import { MarkdownRenderer } from '@/shared/components/data-display/MarkdownRenderer';
import { Textarea } from '@/shared/components/ui/Textarea';
import { cn } from '@/shared/utils/cn';

type ViewMode = 'edit' | 'split' | 'preview';

interface MarkdownSplitEditorProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  minHeightClass?: string;
}

export function MarkdownSplitEditor({
  id,
  value,
  onChange,
  placeholder = 'Nhập nội dung Markdown...',
  rows = 10,
  minHeightClass = 'min-h-[260px]',
}: MarkdownSplitEditorProps) {
  const [mode, setMode] = useState<ViewMode>('split');

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] text-[var(--color-stone)]">
          Hỗ trợ Markdown, code block và bảng biểu
        </span>
        <div className="inline-flex items-center rounded-[7px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] p-0.5 text-[12px]">
          <button
            type="button"
            onClick={() => setMode('edit')}
            className={cn(
              'inline-flex items-center gap-1 px-2.5 py-1 rounded-[5px] transition-colors cursor-pointer',
              mode === 'edit'
                ? 'bg-[var(--color-surface)] text-[var(--color-ink)] font-medium shadow-2xs'
                : 'text-[var(--color-stone)] hover:text-[var(--color-ink)]'
            )}
          >
            <FileEdit className="h-3.5 w-3.5" />
            <span>Soạn</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('split')}
            className={cn(
              'hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-[5px] transition-colors cursor-pointer',
              mode === 'split'
                ? 'bg-[var(--color-surface)] text-[var(--color-ink)] font-medium shadow-2xs'
                : 'text-[var(--color-stone)] hover:text-[var(--color-ink)]'
            )}
          >
            <Columns2 className="h-3.5 w-3.5" />
            <span>Chia đôi</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={cn(
              'inline-flex items-center gap-1 px-2.5 py-1 rounded-[5px] transition-colors cursor-pointer',
              mode === 'preview'
                ? 'bg-[var(--color-surface)] text-[var(--color-ink)] font-medium shadow-2xs'
                : 'text-[var(--color-stone)] hover:text-[var(--color-ink)]'
            )}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Xem trước</span>
          </button>
        </div>
      </div>

      <div
        className={cn(
          'grid gap-3',
          mode === 'split' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
        )}
      >
        {mode !== 'preview' && (
          <Textarea
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            rows={rows}
            placeholder={placeholder}
            className={cn('font-mono text-[13px]', minHeightClass)}
          />
        )}

        {mode !== 'edit' && (
          <div
            className={cn(
              'rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-3.5 overflow-y-auto max-h-[380px]',
              minHeightClass
            )}
          >
            {value.trim() ? (
              <MarkdownRenderer content={value} />
            ) : (
              <p className="text-[13px] text-[var(--color-muted)] italic">
                Chưa có nội dung để xem trước.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

import { Check, Eye } from 'lucide-react';
import { Badge } from '@/shared/components/ui/Badge';
import { cn } from '@/shared/utils/cn';
import type { CvTemplateDefinition } from './registry';
import type { CvDocumentData, CvThemeColors } from './types';

export interface CvTemplatePreviewCardProps {
  template: CvTemplateDefinition;
  previewData: CvDocumentData;
  previewTheme: CvThemeColors;
  selected: boolean;
  onSelect: () => void;
  onQuickPreview: () => void;
}

export function CvTemplatePreviewCard({
  template,
  previewData,
  previewTheme,
  selected,
  onSelect,
  onQuickPreview,
}: CvTemplatePreviewCardProps) {
  const TemplateComponent = template.component;

  return (
    <div
      className={cn(
        'group rounded-[10px] border bg-white dark:bg-[#111827] transition-all flex flex-col overflow-hidden',
        selected
          ? 'border-[#6D28D9] ring-2 ring-[#6D28D9]/20 shadow-sm'
          : 'border-[#E8E7EF] dark:border-[#1E293B] hover:border-[#C4B5FD] dark:hover:border-[#5B21B6]'
      )}
    >
      {/* Real Scaled A4 Live Preview Thumbnail */}
      <button
        type="button"
        onClick={onSelect}
        className="relative w-full h-[220px] bg-[#F8F8FC] dark:bg-[#0F172A] border-b border-[#E8E7EF] dark:border-[#1E293B] overflow-hidden text-left cursor-pointer"
        aria-label={`Chọn mẫu ${template.name}`}
      >
        <div
          className="pointer-events-none select-none origin-top-left bg-white shadow-xs"
          style={{
            width: '794px',
            transform: 'scale(0.32)',
            transformOrigin: 'top left',
            marginLeft: 'calc((100% - 254px) / 2)',
            marginTop: '10px',
          }}
        >
          <TemplateComponent data={previewData} theme={previewTheme} />
        </div>

        {selected && (
          <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-[#6D28D9] text-white px-2 py-0.5 text-[11px] font-medium shadow-xs">
            <Check className="h-3 w-3" />
            Đang chọn
          </span>
        )}
      </button>

      {/* Metadata & Actions */}
      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14px] font-semibold text-[#202033] dark:text-[#F1F5F9] truncate">
              {template.name}
            </h3>
            <Badge tone={selected ? 'brand' : 'neutral'} className="shrink-0 text-[11px]">
              {template.categoryLabel}
            </Badge>
          </div>
          <p className="mt-1 text-[12px] text-[#777789] dark:text-[#94A3B8] line-clamp-2 leading-relaxed">
            {template.description}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1F0F6] dark:border-[#1E293B]">
          <span className="text-[11px] text-[#777789] dark:text-[#94A3B8] truncate">
            {template.license} • {template.originalSource}
          </span>
          <button
            type="button"
            onClick={onQuickPreview}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#6D28D9] dark:text-[#A855F7] hover:underline shrink-0 cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" />
            Xem thử
          </button>
        </div>
      </div>
    </div>
  );
}

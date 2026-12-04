import { AlertCircle } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button';
import { cn } from '@/shared/utils/cn';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'Không thể tải dữ liệu',
  message,
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center text-center py-10 px-6 border border-[#FECACA] rounded-[8px] bg-[#FEF2F2]/60',
        className
      )}
    >
      <div className="h-10 w-10 rounded-full bg-white border border-[#FECACA] text-[#D45656] flex items-center justify-center mb-3">
        <AlertCircle className="h-5 w-5" />
      </div>
      <h3 className="text-[15px] font-semibold text-[#0A0A0A]">{title}</h3>
      <p className="text-[13px] text-[#5A5A5C] mt-1 max-w-md">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          Thử lại
        </Button>
      )}
    </div>
  );
}

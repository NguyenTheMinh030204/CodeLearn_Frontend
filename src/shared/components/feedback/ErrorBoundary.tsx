import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, Home, RotateCw } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  isChunkError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    isChunkError: false,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const message = error?.message ?? '';
    const isChunkError =
      error?.name === 'ChunkLoadError' ||
      message.includes('Failed to fetch dynamically imported module') ||
      message.includes('Importing a module script failed') ||
      message.includes('Loading chunk');

    return { hasError: true, isChunkError };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught an error:', error, info);
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-[var(--color-canvas)] text-[var(--color-ink)] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-[16px] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-6 sm:p-8 text-center space-y-5 shadow-sm">
          <div className="mx-auto h-12 w-12 rounded-full bg-[#FEF2F2] dark:bg-[#450A0A]/60 text-[#DC2626] dark:text-[#F87171] flex items-center justify-center">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-[19px] font-bold text-[var(--color-ink)]">
              {this.state.isChunkError
                ? 'Ứng dụng vừa có bản cập nhật mới'
                : 'Đã xảy ra sự cố hiển thị'}
            </h1>
            <p className="text-[14px] text-[var(--color-stone)] leading-relaxed">
              {this.state.isChunkError
                ? 'Phiên làm việc hiện tại cần tải lại tài nguyên mới nhất để tiếp tục ổn định.'
                : 'Trang gặp lỗi ngoài dự kiến. Bạn có thể tải lại trang hoặc quay về trang chủ.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button
              leftIcon={<RotateCw className="h-4 w-4" />}
              onClick={() => window.location.reload()}
            >
              Tải lại trang
            </Button>
            <Button
              variant="outline"
              leftIcon={<Home className="h-4 w-4" />}
              onClick={() => {
                window.location.href = '/app/home';
              }}
            >
              Về trang chủ
            </Button>
          </div>
        </div>
      </div>
    );
  }
}

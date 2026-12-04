import { useState } from 'react';
import { AlertCircle, Clock, ExternalLink, PlayCircle, Tv } from 'lucide-react';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';

export interface VideoPlayerProps {
  videoUrl: string | null | undefined;
  title?: string;
  channel?: string;
  durationLabel?: string;
  summary?: string;
  watchUrl?: string;
}

export function normalizeEmbedUrl(rawUrl: string): { embedUrl: string; externalUrl: string } | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '');

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname.startsWith('/embed/')) {
        const videoId = parsed.pathname.split('/embed/')[1]?.split('/')[0];
        if (!videoId) return null;
        return {
          embedUrl: `https://www.youtube.com/embed/${videoId}${parsed.search}`,
          externalUrl: `https://www.youtube.com/watch?v=${videoId}`,
        };
      }
      const v = parsed.searchParams.get('v');
      if (v) {
        return {
          embedUrl: `https://www.youtube.com/embed/${v}`,
          externalUrl: trimmed,
        };
      }
    }

    if (host === 'youtu.be') {
      const videoId = parsed.pathname.replace(/^\//, '');
      if (!videoId) return null;
      return {
        embedUrl: `https://www.youtube.com/embed/${videoId}`,
        externalUrl: `https://www.youtube.com/watch?v=${videoId}`,
      };
    }

    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return { embedUrl: trimmed, externalUrl: trimmed };
    }
    return null;
  } catch {
    return null;
  }
}

export function VideoPlayer({
  videoUrl,
  title,
  channel,
  durationLabel,
  summary,
  watchUrl,
}: VideoPlayerProps) {
  const [embedError, setEmbedError] = useState(false);

  if (!videoUrl || !videoUrl.trim()) {
    return (
      <div className="rounded-[10px] border border-dashed border-[#CBD5E1] bg-[#F7F9FC] p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="h-10 w-10 rounded-[8px] bg-[#EAF3FF] text-[#1769D2] flex items-center justify-center shrink-0">
            <PlayCircle className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[14px] font-semibold text-[#17243A]">Bài học này chưa có video</p>
            <p className="text-[13px] text-[#637189]">
              Bạn có thể học trực tiếp qua giáo trình Markdown, ví dụ mã nguồn và tài liệu đính kèm bên dưới.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const normalized = normalizeEmbedUrl(videoUrl);
  const resolvedWatchUrl = watchUrl ?? normalized?.externalUrl ?? videoUrl;

  if (!normalized || embedError) {
    return (
      <div className="rounded-[10px] border border-[#FAD0AD] bg-[#FFF0E3] p-5 space-y-3">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-[#E87524] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-[14px] font-semibold text-[#17243A]">
              Không thể nhúng trình phát video trực tiếp
            </p>
            <p className="text-[13px] text-[#475569]">
              Liên kết video có thể bị hạn chế nhúng hoặc không hợp lệ. Bạn vẫn có thể mở video gốc trong tab mới.
            </p>
          </div>
        </div>
        <a href={resolvedWatchUrl} target="_blank" rel="noopener noreferrer" className="inline-block">
          <Button variant="accent" size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
            Mở video gốc
          </Button>
        </a>
      </div>
    );
  }

  return (
    <div className="rounded-[12px] border border-[#E3E9F2] bg-[#F7F9FC] overflow-hidden shadow-xs">
      <div className="relative w-full aspect-video bg-[#0F172A]">
        <iframe
          src={normalized.embedUrl}
          title={title ?? 'Video bài giảng CodeLearn'}
          className="absolute inset-0 w-full h-full border-0"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
          onError={() => setEmbedError(true)}
        />
      </div>

      <div className="p-4 bg-white border-t border-[#E3E9F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="info" icon={<Tv className="h-3 w-3" />}>
              {channel ?? 'Video bài giảng'}
            </Badge>
            {durationLabel && (
              <Badge tone="neutral" icon={<Clock className="h-3 w-3" />}>
                {durationLabel}
              </Badge>
            )}
          </div>
          {title && <p className="text-[14px] font-semibold text-[#17243A] truncate">{title}</p>}
          {summary && <p className="text-[13px] text-[#637189]">{summary}</p>}
        </div>

        <a
          href={resolvedWatchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0"
        >
          <Button variant="outline" size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
            Mở video gốc
          </Button>
        </a>
      </div>
    </div>
  );
}

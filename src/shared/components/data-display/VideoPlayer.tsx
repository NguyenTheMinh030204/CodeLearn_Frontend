import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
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
  initialTime?: number | null;
}

export interface VideoPlayerHandle {
  getCurrentTime: () => number | null;
  seekTo: (seconds: number) => void;
  pause: () => void;
  play: () => void;
  supportsTimestamps: boolean;
}

interface YouTubePlayerInstance {
  getCurrentTime: () => number;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  pauseVideo: () => void;
  playVideo: () => void;
  destroy: () => void;
}

interface YouTubeNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onError?: () => void;
      };
    }
  ) => YouTubePlayerInstance;
}

declare global {
  interface Window {
    YT?: YouTubeNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YouTubeNamespace | null> | null = null;

function loadYouTubeIframeApi(): Promise<YouTubeNamespace | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );

    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      resolve(window.YT ?? null);
    };

    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        resolve(null);
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

export function normalizeEmbedUrl(
  rawUrl: string
): { embedUrl: string; externalUrl: string; youtubeId: string | null } | null {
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
          youtubeId: videoId,
        };
      }
      const v = parsed.searchParams.get('v');
      if (v) {
        return {
          embedUrl: `https://www.youtube.com/embed/${v}`,
          externalUrl: trimmed,
          youtubeId: v,
        };
      }
    }

    if (host === 'youtu.be') {
      const videoId = parsed.pathname.replace(/^\//, '');
      if (!videoId) return null;
      return {
        embedUrl: `https://www.youtube.com/embed/${videoId}`,
        externalUrl: `https://www.youtube.com/watch?v=${videoId}`,
        youtubeId: videoId,
      };
    }

    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return { embedUrl: trimmed, externalUrl: trimmed, youtubeId: null };
    }
    return null;
  } catch {
    return null;
  }
}

export const VideoPlayer = forwardRef<VideoPlayerHandle, VideoPlayerProps>(function VideoPlayer(
  { videoUrl, title, channel, durationLabel, summary, watchUrl, initialTime },
  ref
) {
  const [embedError, setEmbedError] = useState(false);
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YouTubePlayerInstance | null>(null);
  const ytReadyRef = useRef(false);
  const pendingSeekRef = useRef<number | null>(
    typeof initialTime === 'number' && initialTime > 0 ? Math.floor(initialTime) : null
  );

  const normalized = videoUrl ? normalizeEmbedUrl(videoUrl) : null;
  const youtubeId = normalized?.youtubeId ?? null;

  useEffect(() => {
    setEmbedError(false);
  }, [videoUrl]);

  useEffect(() => {
    if (typeof initialTime !== 'number' || initialTime < 0) return;
    const target = Math.floor(initialTime);
    pendingSeekRef.current = target;
    if (ytReadyRef.current && ytPlayerRef.current) {
      ytPlayerRef.current.seekTo(target, true);
      pendingSeekRef.current = null;
    }
  }, [initialTime]);

  useEffect(() => {
    if (!youtubeId || !ytContainerRef.current) return;

    let cancelled = false;
    ytReadyRef.current = false;

    void loadYouTubeIframeApi().then((YT) => {
      if (cancelled || !YT?.Player || !ytContainerRef.current) return;

      ytContainerRef.current.innerHTML = '';
      const mountEl = document.createElement('div');
      mountEl.className = 'w-full h-full';
      ytContainerRef.current.appendChild(mountEl);

      const startSec =
        pendingSeekRef.current !== null && pendingSeekRef.current > 0
          ? pendingSeekRef.current
          : undefined;

      const player = new YT.Player(mountEl, {
        videoId: youtubeId,
        width: '100%',
        height: '100%',
        playerVars: {
          rel: 0,
          modestbranding: 1,
          ...(startSec !== undefined ? { start: startSec } : {}),
        },
        events: {
          onReady: () => {
            if (cancelled) return;
            ytReadyRef.current = true;
            if (pendingSeekRef.current !== null && pendingSeekRef.current > 0) {
              player.seekTo(pendingSeekRef.current, true);
              pendingSeekRef.current = null;
            }
          },
          onError: () => {
            if (!cancelled) setEmbedError(true);
          },
        },
      });

      ytPlayerRef.current = player;
    });

    return () => {
      cancelled = true;
      ytReadyRef.current = false;
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // Bỏ qua lỗi khi iframe đã bị gỡ khỏi DOM.
        }
        ytPlayerRef.current = null;
      }
    };
  }, [youtubeId]);

  useImperativeHandle(
    ref,
    () => ({
      supportsTimestamps: Boolean(youtubeId),
      getCurrentTime: () => {
        if (!ytReadyRef.current || !ytPlayerRef.current) return null;
        try {
          const current = ytPlayerRef.current.getCurrentTime();
          return Number.isFinite(current) ? Math.max(0, Math.floor(current)) : null;
        } catch {
          return null;
        }
      },
      seekTo: (seconds: number) => {
        const clamped = Math.max(0, Math.floor(seconds));
        if (!ytReadyRef.current || !ytPlayerRef.current) {
          pendingSeekRef.current = clamped;
          return;
        }
        ytPlayerRef.current.seekTo(clamped, true);
        ytPlayerRef.current.playVideo();
      },
      pause: () => {
        if (ytReadyRef.current && ytPlayerRef.current) {
          ytPlayerRef.current.pauseVideo();
        }
      },
      play: () => {
        if (ytReadyRef.current && ytPlayerRef.current) {
          ytPlayerRef.current.playVideo();
        }
      },
    }),
    [youtubeId]
  );

  if (!videoUrl || !videoUrl.trim()) {
    return (
      <div className="rounded-[10px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="h-10 w-10 rounded-[8px] bg-[#F3E8FF] text-[#6D28D9] flex items-center justify-center shrink-0">
            <PlayCircle className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[14px] font-semibold text-[#111827]">Bài học này chưa có video</p>
            <p className="text-[13px] text-[#64748B]">
              Bạn có thể học trực tiếp qua giáo trình Markdown, ví dụ mã nguồn và tài liệu đính kèm bên dưới.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const resolvedWatchUrl = watchUrl ?? normalized?.externalUrl ?? videoUrl;

  if (!normalized || embedError) {
    return (
      <div className="rounded-[10px] border border-[#FAD0AD] bg-[#FFF0E3] p-5 space-y-3">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-[#E87524] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-[14px] font-semibold text-[#111827]">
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
    <div className="relative z-0 isolate rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] overflow-hidden shadow-xs">
      <div className="relative w-full aspect-video bg-[#0F172A]">
        {youtubeId ? (
          <div ref={ytContainerRef} className="absolute inset-0 w-full h-full" />
        ) : (
          <iframe
            src={normalized.embedUrl}
            title={title ?? 'Video bài giảng CodeLearn'}
            className="absolute inset-0 w-full h-full border-0"
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
            onError={() => setEmbedError(true)}
          />
        )}
      </div>

      <div className="p-4 bg-[var(--color-surface)] border-t border-[var(--color-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
          {title && <p className="text-[14px] font-semibold text-[var(--color-ink)] truncate">{title}</p>}
          {summary && <p className="text-[13px] text-[var(--color-stone)]">{summary}</p>}
        </div>

        <a href={resolvedWatchUrl} target="_blank" rel="noopener noreferrer" className="shrink-0">
          <Button variant="outline" size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
            Mở video gốc
          </Button>
        </a>
      </div>
    </div>
  );
});

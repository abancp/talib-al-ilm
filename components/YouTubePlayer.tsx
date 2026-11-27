'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export interface YouTubePlayerHandle {
  seekTo: (seconds: number) => void;
  getCurrentTime: () => number;
}

interface YTPlayerInstance {
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTGlobal {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (event: { data: number }) => void;
      };
    },
  ) => YTPlayerInstance;
  PlayerState: {
    CUED?: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
  };
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YouTubePlayerProps {
  videoId: string;
  startSeconds?: number;
  isAvailable?: boolean;
  onSavePosition: (seconds: number, options?: { force?: boolean }) => void;
  onDurationReady?: (seconds: number) => void;
  onAutoComplete: () => void;
}

export const YouTubePlayer = forwardRef<YouTubePlayerHandle, YouTubePlayerProps>(
  function YouTubePlayer(
    {
      videoId,
      startSeconds = 0,
      isAvailable = true,
      onSavePosition,
      onDurationReady,
      onAutoComplete,
    },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const playerRef = useRef<YTPlayerInstance | null>(null);
    const completedTriggeredRef = useRef(false);
    const callbacksRef = useRef({ onSavePosition, onDurationReady, onAutoComplete });

    useEffect(() => {
      callbacksRef.current = { onSavePosition, onDurationReady, onAutoComplete };
    }, [onSavePosition, onDurationReady, onAutoComplete]);

    useImperativeHandle(ref, () => ({
      seekTo(seconds: number) {
        playerRef.current?.seekTo(Math.max(0, Math.floor(seconds)), true);
      },
      getCurrentTime() {
        return Math.floor(playerRef.current?.getCurrentTime() ?? 0);
      },
    }));

    useEffect(() => {
      completedTriggeredRef.current = false;
      if (!isAvailable) return;

      let intervalId: ReturnType<typeof setInterval> | null = null;
      let cancelled = false;
      let reportedDuration = 0;

      function reportDuration(player: YTPlayerInstance | null) {
        if (!player) return;
        const duration = Math.floor(player.getDuration());
        if (duration > 0 && duration !== reportedDuration) {
          reportedDuration = duration;
          callbacksRef.current.onDurationReady?.(duration);
        }
      }

      function initPlayer() {
        if (cancelled || !containerRef.current || !window.YT?.Player) return;
        containerRef.current.innerHTML = '';
        const mountEl = document.createElement('div');
        containerRef.current.appendChild(mountEl);

        playerRef.current = new window.YT.Player(mountEl, {
          videoId,
          playerVars: {
            start: Math.max(0, Math.floor(startSeconds)),
            rel: 0,
            modestbranding: 1,
          },
          events: {
            onReady() {
              reportDuration(playerRef.current);
            },
            onStateChange(event) {
              const states = window.YT?.PlayerState;
              if (!states) return;

              if (event.data === states.PLAYING || event.data === states.CUED) {
                reportDuration(playerRef.current);
              }

              if (event.data === states.PAUSED || event.data === states.ENDED) {
                const pos = Math.floor(playerRef.current?.getCurrentTime() ?? 0);
                callbacksRef.current.onSavePosition(pos, { force: true });
              }

              if (event.data === states.ENDED && !completedTriggeredRef.current) {
                completedTriggeredRef.current = true;
                callbacksRef.current.onAutoComplete();
              }
            },
          },
        });

        intervalId = setInterval(() => {
          const player = playerRef.current;
          const states = window.YT?.PlayerState;
          if (!player || !states) return;
          reportDuration(player);
          if (player.getPlayerState() === states.PLAYING) {
            const current = Math.floor(player.getCurrentTime());
            const duration = player.getDuration();
            callbacksRef.current.onSavePosition(current);
            if (duration > 0 && current / duration >= 0.9 && !completedTriggeredRef.current) {
              completedTriggeredRef.current = true;
              callbacksRef.current.onAutoComplete();
            }
          }
        }, 3_000);
      }

      if (window.YT?.Player) {
        initPlayer();
      } else {
        const existingScript = document.querySelector(
          'script[src="https://www.youtube.com/iframe_api"]',
        );
        if (!existingScript) {
          const tag = document.createElement('script');
          tag.src = 'https://www.youtube.com/iframe_api';
          document.head.appendChild(tag);
        }
        const prevReady = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          prevReady?.();
          initPlayer();
        };
      }

      return () => {
        cancelled = true;
        if (intervalId) clearInterval(intervalId);
        const player = playerRef.current;
        if (player) {
          const pos = Math.floor(player.getCurrentTime());
          if (pos > 0) callbacksRef.current.onSavePosition(pos, { force: true });
          player.destroy();
        }
        playerRef.current = null;
      };
    }, [videoId, startSeconds, isAvailable]);

    if (!isAvailable) {
      return (
        <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-[var(--radius)] border border-line bg-surface p-6 text-center">
          <p className="text-sm font-medium text-ink">This video is currently unavailable on YouTube.</p>
          <a
            href={`https://www.youtube.com/watch?v=${videoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-green hover:underline"
          >
            Check original YouTube link ↗
          </a>
        </div>
      );
    }

    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-[var(--radius)] border border-line bg-black [&_iframe]:h-full [&_iframe]:w-full">
        <div ref={containerRef} className="h-full w-full" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[var(--radius)] border-[3px] border-white"
        />
      </div>
    );
  },
);

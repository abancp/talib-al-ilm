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
  onWatchedSeconds?: (seconds: number) => void;
  onPlaybackStopped?: () => void;
}

function safeCurrentTime(player: YTPlayerInstance | null): number {
  try {
    if (!player || typeof player.getCurrentTime !== 'function') return 0;
    return Math.floor(player.getCurrentTime());
  } catch {
    // The player can already be disposed during navigation.
    return 0;
  }
}

function safeDestroy(player: YTPlayerInstance | null): void {
  try {
    player?.destroy();
  } catch {
    // The iframe API may have torn the player down already.
  }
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
      onWatchedSeconds,
      onPlaybackStopped,
    },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const playerRef = useRef<YTPlayerInstance | null>(null);
    const completedTriggeredRef = useRef(false);
    const callbacksRef = useRef({
      onSavePosition,
      onDurationReady,
      onAutoComplete,
      onWatchedSeconds,
      onPlaybackStopped,
    });

    useEffect(() => {
      callbacksRef.current = {
        onSavePosition,
        onDurationReady,
        onAutoComplete,
        onWatchedSeconds,
        onPlaybackStopped,
      };
    }, [onSavePosition, onDurationReady, onAutoComplete, onWatchedSeconds, onPlaybackStopped]);

    useImperativeHandle(ref, () => ({
      seekTo(seconds: number) {
        try {
          playerRef.current?.seekTo(Math.max(0, Math.floor(seconds)), true);
        } catch {
          // Ignore seek requests after the player has been disposed.
        }
      },
      getCurrentTime() {
        return safeCurrentTime(playerRef.current);
      },
    }));

    useEffect(() => {
      completedTriggeredRef.current = false;
      if (!isAvailable) return;

      let intervalId: ReturnType<typeof setInterval> | null = null;
      let cancelled = false;
      let reportedDuration = 0;
      let lastWatchSample: number | null = null;

      function reportDuration(player: YTPlayerInstance | null) {
        if (!player) return;
        try {
          const duration = Math.floor(player.getDuration());
          if (duration > 0 && duration !== reportedDuration) {
            reportedDuration = duration;
            callbacksRef.current.onDurationReady?.(duration);
          }
        } catch {
          // Duration is not available until the iframe is ready.
        }
      }

      function sampleWatchTime(player: YTPlayerInstance | null, states: YTGlobal['PlayerState']) {
        if (!player || player.getPlayerState() !== states.PLAYING) {
          lastWatchSample = null;
          return;
        }
        const current = safeCurrentTime(player);
        if (lastWatchSample !== null) {
          const delta = current - lastWatchSample;
          // Only accept real forward playback. Seeks and rewinds earn nothing.
          if (delta > 0 && delta <= 5) {
            callbacksRef.current.onWatchedSeconds?.(delta);
          }
        }
        lastWatchSample = current;
      }

      function stopWatchTracking() {
        if (lastWatchSample !== null) {
          callbacksRef.current.onPlaybackStopped?.();
        }
        lastWatchSample = null;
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
                const pos = safeCurrentTime(playerRef.current);
                callbacksRef.current.onSavePosition(pos, { force: true });
                stopWatchTracking();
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
          try {
            reportDuration(player);
            if (player.getPlayerState() === states.PLAYING) {
              const current = safeCurrentTime(player);
              const duration = player.getDuration();
              callbacksRef.current.onSavePosition(current);
              sampleWatchTime(player, states);
              if (duration > 0 && current / duration >= 0.9 && !completedTriggeredRef.current) {
                completedTriggeredRef.current = true;
                callbacksRef.current.onAutoComplete();
              }
            }
          } catch {
            // The player may be disposed while the interval is running.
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
        playerRef.current = null;
        stopWatchTracking();
        if (player) {
          const pos = safeCurrentTime(player);
          if (pos > 0) callbacksRef.current.onSavePosition(pos, { force: true });
          safeDestroy(player);
        }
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
      <div className="relative aspect-video w-full overflow-hidden rounded-[var(--radius)] border border-line bg-surface [&_iframe]:h-full [&_iframe]:w-full">
        <div ref={containerRef} className="h-full w-full" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[var(--radius)] border-[3px] border-surface"
        />
      </div>
    );
  },
);

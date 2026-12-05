import React, { useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import { Volume2, RefreshCw, Play, AlertCircle } from 'lucide-react';
import { extractYouTubeId } from '../utils/youtube';

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: Record<string, unknown>
      ) => YTPlayerInstance;
      PlayerState?: {
        UNSTARTED: number;
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
    __auraYtApiPromise?: Promise<void>;
  }
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setVolume: (volume: number) => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  loadVideoById: (videoId: string) => void;
  destroy: () => void;
}

export interface StandardVideoPlayerProps {
  src?: string;
  youtubeId?: string;
  poster?: string;
  title?: string;
  channelName?: string;
  youtubeApiKey?: string;
  isPlaying: boolean;
  isMuted?: boolean;
  volume?: number; // 0 to 100
  loop?: boolean;
  controls?: boolean;
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  className?: string;
}

const isYouTubeIdString = (val?: string | null): boolean =>
  Boolean(val && /^[a-zA-Z0-9_-]{11}$/.test(val.trim()));

const isHlsSource = (url?: string): boolean =>
  Boolean(
    url &&
      (/\.m3u8(\?|$|#)/i.test(url) ||
        url.includes('/api/geotv/stream') ||
        url.includes('/api/hls-proxy') ||
        url.includes('/api/hls-144p'))
  );

const isDirectMediaSource = (url?: string): boolean =>
  Boolean(
    url &&
      (/\.(mp4|webm|ogg|mov|m4v|mp3|wav|aac)(\?|$|#)/i.test(url) ||
        url.startsWith('blob:') ||
        url.startsWith('data:video/') ||
        url.startsWith('data:audio/'))
  );

function loadYouTubeIframeAPI(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve();
  }
  if (window.__auraYtApiPromise) {
    return window.__auraYtApiPromise;
  }

  window.__auraYtApiPromise = new Promise<void>((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      try {
        prevReady?.();
      } catch {
        // ignore
      }
      resolve();
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src*="youtube.com/iframe_api"]'
    );
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }

    // Safety poll in case API already finished loading before callback attached
    const poll = window.setInterval(() => {
      if (window.YT && typeof window.YT.Player === 'function') {
        window.clearInterval(poll);
        resolve();
      }
    }, 120);

    window.setTimeout(() => {
      window.clearInterval(poll);
      resolve();
    }, 7000);
  });

  return window.__auraYtApiPromise;
}

/**
 * Simple Standard Real-Time Original Video Player
 * - Uses official YouTube IFrame Player API (YT.Player) for real-time original YouTube playback
 *   with automatic mobile autoplay recovery (muted fallback + one-tap Unmute pill) and embed error recovery.
 * - Uses standard native HTML5 <video controls playsInline> (+ hls.js for .m3u8) for direct video/HLS streams.
 */
export const StandardVideoPlayer: React.FC<StandardVideoPlayerProps> = ({
  src,
  youtubeId,
  poster,
  title = 'Video Player',
  channelName = '',
  youtubeApiKey,
  isPlaying,
  isMuted = false,
  volume = 100,
  loop = false,
  controls = true,
  onPlay,
  onPause,
  onEnded,
  onTimeUpdate,
  className = '',
}) => {
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef<boolean>(false);
  const fallbackAttemptedRef = useRef<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [autoplayMuted, setAutoplayMuted] = useState(false);
  const [embedFallbackUrl, setEmbedFallbackUrl] = useState<string | null>(null);
  const [activeYtId, setActiveYtId] = useState<string>('');
  const [isRecovering, setIsRecovering] = useState(false);
  const [html5Error, setHtml5Error] = useState<string | null>(null);

  const onPlayRef = useRef(onPlay);
  const onPauseRef = useRef(onPause);
  const onEndedRef = useRef(onEnded);
  const onTimeUpdateRef = useRef(onTimeUpdate);
  const isPlayingRef = useRef(isPlaying);
  const isMutedRef = useRef(isMuted);
  const volumeRef = useRef(volume);
  const loopRef = useRef(loop);
  const titleRef = useRef(title);
  const channelRef = useRef(channelName);
  const apiKeyRef = useRef(youtubeApiKey);

  onPlayRef.current = onPlay;
  onPauseRef.current = onPause;
  onEndedRef.current = onEnded;
  onTimeUpdateRef.current = onTimeUpdate;
  isPlayingRef.current = isPlaying;
  isMutedRef.current = isMuted;
  volumeRef.current = volume;
  loopRef.current = loop;
  titleRef.current = title;
  channelRef.current = channelName;
  apiKeyRef.current = youtubeApiKey;

  // Determine playback mode: direct HTML5/HLS vs original YouTube video
  const resolvedSource = useMemo(() => {
    const cleanSrc = (src || '').trim();
    if (cleanSrc && (isDirectMediaSource(cleanSrc) || isHlsSource(cleanSrc))) {
      return { mode: 'html5' as const, url: cleanSrc, ytId: '' };
    }

    const fromProp = isYouTubeIdString(youtubeId) ? youtubeId!.trim() : '';
    const fromSrc = cleanSrc ? extractYouTubeId(cleanSrc) : '';
    const ytId = fromProp || (isYouTubeIdString(fromSrc) ? fromSrc : '');

    if (ytId) {
      return { mode: 'youtube' as const, url: '', ytId };
    }

    if (cleanSrc) {
      return { mode: 'html5' as const, url: cleanSrc, ytId: '' };
    }

    return { mode: 'empty' as const, url: '', ytId: '' };
  }, [src, youtubeId]);

  useEffect(() => {
    setActiveYtId(resolvedSource.ytId);
    setEmbedFallbackUrl(null);
    setAutoplayMuted(false);
    setIsRecovering(false);
    setHtml5Error(null);
    fallbackAttemptedRef.current = false;
  }, [resolvedSource.ytId, resolvedSource.url]);

  // Official YouTube IFrame Player API lifecycle (real-time original playback!)
  useEffect(() => {
    if (resolvedSource.mode !== 'youtube' || !activeYtId || embedFallbackUrl) return;

    let cancelled = false;
    let progressTimer: number | null = null;
    let autoplayGuardTimer: number | null = null;

    const cleanupPlayer = () => {
      if (progressTimer !== null) {
        window.clearInterval(progressTimer);
        progressTimer = null;
      }
      if (autoplayGuardTimer !== null) {
        window.clearTimeout(autoplayGuardTimer);
        autoplayGuardTimer = null;
      }
      ytReadyRef.current = false;
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore teardown errors
        }
        ytPlayerRef.current = null;
      }
    };

    const handleEmbedRecovery = async (failedId: string) => {
      if (cancelled || fallbackAttemptedRef.current) {
        // Last resort: clean direct nocookie iframe with native YouTube UI
        if (!cancelled) {
          setIsRecovering(false);
          setEmbedFallbackUrl(
            `https://www.youtube-nocookie.com/embed/${failedId}?autoplay=1&playsinline=1&controls=1&rel=0&fs=1`
          );
        }
        return;
      }
      fallbackAttemptedRef.current = true;
      setIsRecovering(true);

      // Try resolving a fresh real playable video ID for this title via backend search
      try {
        const query = `${titleRef.current} ${channelRef.current}`.trim();
        if (query) {
          const res = await fetch('/api/music/search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query, youtubeApiKey: apiKeyRef.current }),
          });
          if (res.ok) {
            const data = await res.json();
            const items: Array<{ id?: string }> = data.tracks || data.results || [];
            const alt = items.find(
              (item) =>
                item.id &&
                isYouTubeIdString(item.id) &&
                item.id !== failedId
            );
            if (!cancelled && alt?.id) {
              setIsRecovering(false);
              setActiveYtId(alt.id);
              return;
            }
          }
        }
      } catch {
        // Fall through to nocookie embed
      }

      if (!cancelled) {
        setIsRecovering(false);
        setEmbedFallbackUrl(
          `https://www.youtube-nocookie.com/embed/${failedId}?autoplay=1&playsinline=1&controls=1&rel=0&fs=1`
        );
      }
    };

    loadYouTubeIframeAPI().then(() => {
      if (cancelled) return;
      const hostEl = ytContainerRef.current;
      if (!hostEl) return;

      // If YT script failed to initialize (e.g. strict adblocker), render direct standard iframe immediately
      if (!window.YT || typeof window.YT.Player !== 'function') {
        setEmbedFallbackUrl(
          `https://www.youtube.com/embed/${activeYtId}?autoplay=1&playsinline=1&controls=1&rel=0&fs=1`
        );
        return;
      }

      cleanupPlayer();
      hostEl.innerHTML = '';
      const mountNode = document.createElement('div');
      mountNode.style.width = '100%';
      mountNode.style.height = '100%';
      hostEl.appendChild(mountNode);

      try {
        const playerVars: Record<string, string | number> = {
          autoplay: isPlayingRef.current ? 1 : 0,
          playsinline: 1,
          controls: 1,
          rel: 0,
          fs: 1,
          modestbranding: 1,
          iv_load_policy: 3,
          enablejsapi: 1,
        };
        if (typeof window !== 'undefined' && window.location?.origin?.startsWith('http')) {
          playerVars.origin = window.location.origin;
        }

        const player = new window.YT.Player(mountNode, {
          videoId: activeYtId,
          width: '100%',
          height: '100%',
          playerVars,
          events: {
            onReady: (event: { target: YTPlayerInstance }) => {
              if (cancelled) return;
              ytReadyRef.current = true;
              const p = event.target;

              try {
                if (isMutedRef.current) {
                  p.mute();
                } else {
                  p.setVolume(Math.max(0, Math.min(100, Math.round(volumeRef.current))));
                }
                if (isPlayingRef.current) {
                  p.playVideo();
                }
              } catch {
                // ignore
              }

              // Mobile Chrome/Safari autoplay guard: if unmuted autoplay was blocked,
              // immediately start muted so real video plays right away + show Unmute pill!
              autoplayGuardTimer = window.setTimeout(() => {
                if (cancelled || !isPlayingRef.current) return;
                try {
                  const st = p.getPlayerState();
                  if (st !== 1 && st !== 3) {
                    p.mute();
                    p.playVideo();
                    setAutoplayMuted(true);
                  }
                } catch {
                  // ignore
                }
              }, 1150);

              // Real-time progress ticker for iPhone YouTube red mini-player bar
              progressTimer = window.setInterval(() => {
                if (cancelled || !ytReadyRef.current) return;
                try {
                  const cur = p.getCurrentTime();
                  const dur = p.getDuration();
                  if (Number.isFinite(cur) && Number.isFinite(dur) && dur > 0) {
                    onTimeUpdateRef.current?.(cur, dur);
                  }
                } catch {
                  // ignore
                }
              }, 500);
            },
            onStateChange: (event: { data: number; target: YTPlayerInstance }) => {
              if (cancelled) return;
              const state = event.data;
              if (state === 1) {
                // PLAYING
                onPlayRef.current?.();
                try {
                  if (!event.target.isMuted()) {
                    setAutoplayMuted(false);
                  }
                } catch {
                  // ignore
                }
              } else if (state === 2) {
                // PAUSED
                onPauseRef.current?.();
              } else if (state === 0) {
                // ENDED
                if (loopRef.current) {
                  try {
                    event.target.seekTo(0, true);
                    event.target.playVideo();
                  } catch {
                    // ignore
                  }
                } else {
                  onEndedRef.current?.();
                }
              }
            },
            onError: () => {
              if (cancelled) return;
              void handleEmbedRecovery(activeYtId);
            },
          },
        });

        ytPlayerRef.current = player;
      } catch {
        setEmbedFallbackUrl(
          `https://www.youtube.com/embed/${activeYtId}?autoplay=1&playsinline=1&controls=1&rel=0&fs=1`
        );
      }
    });

    return () => {
      cancelled = true;
      cleanupPlayer();
    };
  }, [resolvedSource.mode, activeYtId, embedFallbackUrl]);

  // Sync play/pause into live YT.Player instance
  useEffect(() => {
    if (resolvedSource.mode !== 'youtube' || !ytReadyRef.current || !ytPlayerRef.current) return;
    try {
      const state = ytPlayerRef.current.getPlayerState();
      if (isPlaying && state !== 1 && state !== 3) {
        ytPlayerRef.current.playVideo();
      } else if (!isPlaying && state === 1) {
        ytPlayerRef.current.pauseVideo();
      }
    } catch {
      // ignore
    }
  }, [isPlaying, resolvedSource.mode]);

  // Sync mute & volume into live YT.Player instance
  useEffect(() => {
    if (resolvedSource.mode !== 'youtube' || !ytReadyRef.current || !ytPlayerRef.current) return;
    try {
      if (isMuted) {
        ytPlayerRef.current.mute();
      } else if (!autoplayMuted) {
        ytPlayerRef.current.unMute();
        ytPlayerRef.current.setVolume(Math.max(0, Math.min(100, Math.round(volume))));
      }
    } catch {
      // ignore
    }
  }, [isMuted, volume, autoplayMuted, resolvedSource.mode]);

  // Standard HTML5 / HLS Video Setup (original real-time adaptive quality)
  useEffect(() => {
    if (resolvedSource.mode !== 'html5' || !resolvedSource.url) return;
    const videoEl = videoRef.current;
    if (!videoEl) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const attemptPlay = async () => {
      if (!isPlayingRef.current) return;
      videoEl.muted = isMutedRef.current;
      try {
        await videoEl.play();
        if (!videoEl.muted) setAutoplayMuted(false);
      } catch {
        // Mobile browser blocked unmuted autoplay: play muted right away + show Unmute pill
        videoEl.muted = true;
        setAutoplayMuted(true);
        videoEl.play().catch(() => {});
      }
    };

    const mediaUrl = resolvedSource.url;
    if (isHlsSource(mediaUrl)) {
      if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
        videoEl.src = mediaUrl;
        void attemptPlay();
      } else if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
        });
        hls.loadSource(mediaUrl);
        hls.attachMedia(videoEl);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          void attemptPlay();
        });
        hlsRef.current = hls;
      } else {
        videoEl.src = mediaUrl;
        void attemptPlay();
      }
    } else {
      videoEl.src = mediaUrl;
      void attemptPlay();
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [resolvedSource.mode, resolvedSource.url]);

  // Sync play/pause for HTML5 <video>
  useEffect(() => {
    if (resolvedSource.mode !== 'html5') return;
    const videoEl = videoRef.current;
    if (!videoEl) return;
    if (isPlaying) {
      if (videoEl.paused) {
        videoEl.play().catch(() => {
          videoEl.muted = true;
          setAutoplayMuted(true);
          videoEl.play().catch(() => {});
        });
      }
    } else if (!videoEl.paused) {
      videoEl.pause();
    }
  }, [isPlaying, resolvedSource.mode]);

  // Sync mute & volume for HTML5 <video>
  useEffect(() => {
    if (resolvedSource.mode !== 'html5') return;
    const videoEl = videoRef.current;
    if (!videoEl) return;
    if (isMuted) {
      videoEl.muted = true;
    } else if (!autoplayMuted) {
      videoEl.muted = false;
      videoEl.volume = Math.max(0, Math.min(1, volume / 100));
    }
  }, [isMuted, volume, autoplayMuted, resolvedSource.mode]);

  const handleExplicitUnmute = (e: React.MouseEvent) => {
    e.stopPropagation();
    setAutoplayMuted(false);
    if (resolvedSource.mode === 'youtube' && ytPlayerRef.current) {
      try {
        ytPlayerRef.current.unMute();
        ytPlayerRef.current.setVolume(Math.max(10, Math.min(100, Math.round(volume))));
        ytPlayerRef.current.playVideo();
      } catch {
        // ignore
      }
    } else if (videoRef.current) {
      videoRef.current.muted = false;
      videoRef.current.volume = Math.max(0.1, Math.min(1, volume / 100));
      videoRef.current.play().catch(() => {});
    }
  };

  if (resolvedSource.mode === 'youtube' && activeYtId) {
    return (
      <div className={`relative w-full h-full bg-black overflow-hidden ${className}`}>
        {embedFallbackUrl ? (
          <iframe
            key={`std-fb-${activeYtId}`}
            src={embedFallbackUrl}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className={`w-full h-full border-0 block bg-black ${!controls ? 'pointer-events-none' : ''}`}
          />
        ) : (
          <div
            ref={ytContainerRef}
            className={`w-full h-full bg-black ${!controls ? 'pointer-events-none' : ''}`}
          />
        )}

        {isRecovering && (
          <div className="absolute inset-0 z-20 bg-black/75 flex items-center justify-center gap-2 text-white text-xs font-semibold">
            <RefreshCw size={15} className="animate-spin" />
            <span>Loading video...</span>
          </div>
        )}

        {autoplayMuted && controls && (
          <button
            type="button"
            onClick={handleExplicitUnmute}
            className="absolute bottom-14 left-1/2 -translate-x-1/2 z-20 h-9 px-4 rounded-full bg-black/85 hover:bg-black text-white border border-white/20 backdrop-blur-md text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg cursor-pointer transition-transform active:scale-95 whitespace-nowrap"
          >
            <Volume2 size={14} className="text-[#FF0000]" />
            <span>Tap for sound</span>
          </button>
        )}
      </div>
    );
  }

  if (resolvedSource.mode === 'html5' && resolvedSource.url) {
    return (
      <div className={`relative w-full h-full bg-black overflow-hidden ${className}`}>
        <video
          ref={videoRef}
          poster={poster}
          controls={controls}
          playsInline
          autoPlay={isPlaying}
          loop={loop}
          muted={isMuted || autoplayMuted}
          preload="metadata"
          onPlay={() => {
            setHtml5Error(null);
            onPlayRef.current?.();
          }}
          onPause={() => onPauseRef.current?.()}
          onEnded={() => onEndedRef.current?.()}
          onError={() => setHtml5Error('Unable to play this video stream.')}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            if (el.duration && Number.isFinite(el.duration)) {
              onTimeUpdateRef.current?.(el.currentTime, el.duration);
            }
          }}
          className="w-full h-full object-contain bg-black block"
        />

        {html5Error && controls && (
          <div className="absolute inset-0 z-20 bg-black/80 flex flex-col items-center justify-center gap-2.5 p-4 text-center text-white">
            <AlertCircle size={22} className="text-rose-400" />
            <p className="text-xs font-medium text-white/90 max-w-xs">{html5Error}</p>
            <button
              type="button"
              onClick={() => {
                setHtml5Error(null);
                videoRef.current?.load();
                videoRef.current?.play().catch(() => {});
              }}
              className="h-8 px-3.5 rounded-full bg-white text-black text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Play size={12} className="fill-current" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {autoplayMuted && controls && !html5Error && (
          <button
            type="button"
            onClick={handleExplicitUnmute}
            className="absolute bottom-14 left-1/2 -translate-x-1/2 z-20 h-9 px-4 rounded-full bg-black/85 hover:bg-black text-white border border-white/20 backdrop-blur-md text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg cursor-pointer transition-transform active:scale-95 whitespace-nowrap"
          >
            <Volume2 size={14} className="text-[#FF0000]" />
            <span>Tap for sound</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full bg-black flex items-center justify-center ${className}`}>
      {poster ? (
        <img
          src={poster}
          alt={title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-70"
        />
      ) : (
        <span className="text-xs text-white/60">No video selected</span>
      )}
    </div>
  );
};

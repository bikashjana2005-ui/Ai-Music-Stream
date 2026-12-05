import React, { useEffect, useRef, useState, useCallback } from 'react';
import Hls from 'hls.js';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  PictureInPicture2,
  RotateCcw,
  RotateCw,
  SkipForward,
  SlidersHorizontal,
  Gauge,
  Repeat,
  ChevronDown,
  Loader2,
  AlertCircle,
  RefreshCw,
  Check,
  Tv,
  FolderOpen,
} from 'lucide-react';

export interface Html5VideoPlayerProps {
  videoId: string;
  title: string;
  channel: string;
  posterUrl?: string;
  directMediaUrl?: string;
  isPlaying: boolean;
  isMuted: boolean;
  volume: number; // 0..100
  isLooping?: boolean;
  isFullMode: boolean;
  isDockedMini?: boolean;
  isVerticalShort?: boolean;
  hideOverlayControls?: boolean;
  onSetPlaying?: (playing: boolean) => void;
  onToggleMute?: () => void;
  onVolumeChange?: (vol: number) => void;
  onTimeUpdate?: (currentSeconds: number, durationSeconds: number) => void;
  onEnded?: () => void;
  onNextTrack?: () => void;
  onMinimize?: (e?: React.MouseEvent) => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
  fallbackEmbedUrl?: string;
}

interface ResolvedHtml5Stream {
  found: boolean;
  videoId?: string;
  title?: string;
  durationSec?: number;
  hlsUrl?: string;
  hls144pUrl?: string;
  posterUrl?: string;
}

interface QualityLevelOption {
  id: string;
  label: string;
  hlsLevelIndex?: number; // -1 for auto
  is144pRelay?: boolean;
}

const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const Html5VideoPlayer: React.FC<Html5VideoPlayerProps> = ({
  videoId,
  title,
  channel,
  posterUrl,
  directMediaUrl,
  isPlaying,
  isMuted,
  volume,
  isLooping = false,
  isFullMode,
  isDockedMini = false,
  isVerticalShort = false,
  hideOverlayControls = false,
  onSetPlaying,
  onToggleMute,
  onVolumeChange,
  onTimeUpdate,
  onEnded,
  onNextTrack,
  onMinimize,
  onShowToast,
  fallbackEmbedUrl,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hideControlsTimerRef = useRef<number | null>(null);
  const seekIndicatorTimerRef = useRef<number | null>(null);

  // Refs to avoid stale closures inside HLS / video event callbacks
  const isPlayingRef = useRef<boolean>(isPlaying);
  isPlayingRef.current = isPlaying;
  const isMutedRef = useRef<boolean>(isMuted);
  isMutedRef.current = isMuted;
  const volumeRef = useRef<number>(volume);
  volumeRef.current = volume;
  const isSourceLoadingRef = useRef<boolean>(true);
  const localObjectUrlRef = useRef<string | null>(null);

  const [resolved, setResolved] = useState<ResolvedHtml5Stream | null>(null);
  const [localFileUrl, setLocalFileUrl] = useState<string | null>(null);
  const [localFileName, setLocalFileName] = useState<string | null>(null);
  const [resolving, setResolving] = useState<boolean>(true);
  const [buffering, setBuffering] = useState<boolean>(true);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [useEmbedFallback, setUseEmbedFallback] = useState<boolean>(false);
  const [autoMutedForPolicy, setAutoMutedForPolicy] = useState<boolean>(false);
  const [retryCounter, setRetryCounter] = useState<number>(0);

  // Playback state
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [bufferedPct, setBufferedPct] = useState<number>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [localLoop, setLocalLoop] = useState<boolean>(isLooping);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Quality controls
  const [qualityOptions, setQualityOptions] = useState<QualityLevelOption[]>([
    { id: 'auto', label: 'Auto HD', hlsLevelIndex: -1 },
  ]);
  const [selectedQualityId, setSelectedQualityId] = useState<string>('auto');
  const [activeResLabel, setActiveResLabel] = useState<string>('HTML5');

  // HUD state
  const [controlsVisible, setControlsVisible] = useState<boolean>(true);
  const [activeMenu, setActiveMenu] = useState<null | 'quality' | 'speed'>(null);
  const [seekBadge, setSeekBadge] = useState<null | { dir: 'back' | 'fwd'; secs: number }>(null);
  const [isDraggingSeek, setIsDraggingSeek] = useState<boolean>(false);

  useEffect(() => {
    setLocalLoop(isLooping);
  }, [isLooping]);

  // Clean up any local file ObjectURL on unmount or track change
  useEffect(() => {
    return () => {
      if (localObjectUrlRef.current) {
        URL.revokeObjectURL(localObjectUrlRef.current);
        localObjectUrlRef.current = null;
      }
    };
  }, []);

  // 1. Resolve native HTML5 HLS/MP4 stream whenever track changes
  useEffect(() => {
    let cancelled = false;
    isSourceLoadingRef.current = true;
    setResolving(true);
    setBuffering(true);
    setStreamError(null);
    setUseEmbedFallback(false);
    setAutoMutedForPolicy(false);
    setResolved(null);
    setLocalFileUrl(null);
    setLocalFileName(null);
    setCurrentTime(0);
    setDuration(0);
    setBufferedPct(0);
    setSelectedQualityId('auto');
    setActiveMenu(null);

    if (directMediaUrl) {
      setResolved({
        found: true,
        hlsUrl: directMediaUrl,
        title,
        posterUrl,
      });
      setResolving(false);
      return;
    }

    const params = new URLSearchParams();
    if (videoId) params.set('videoId', videoId);
    if (title) params.set('title', title);
    if (channel) params.set('channel', channel);

    fetch(`/api/html5-video/resolve?${params.toString()}`)
      .then((r) => r.json())
      .then((data: ResolvedHtml5Stream) => {
        if (cancelled) return;
        if (data && data.found && data.hlsUrl) {
          setResolved(data);
          setResolving(false);
        } else {
          setResolved({ found: false });
          setResolving(false);
          setBuffering(false);
          isSourceLoadingRef.current = false;
          setStreamError('Direct HTML5 stream unavailable for this clip.');
        }
      })
      .catch(() => {
        if (cancelled) return;
        setResolved({ found: false });
        setResolving(false);
        setBuffering(false);
        isSourceLoadingRef.current = false;
        setStreamError('Could not resolve HTML5 video stream.');
      });

    return () => {
      cancelled = true;
    };
  }, [videoId, title, channel, directMediaUrl, retryCounter]);

  // Determine active media source URL (Local File > 144p Relay > Adaptive HLS/MP4)
  const activeSourceUrl = localFileUrl
    ? localFileUrl
    : selectedQualityId === '144p-relay' && resolved?.hls144pUrl
      ? resolved.hls144pUrl
      : resolved?.hlsUrl || '';

  // Helper to reliably start HTML5 <video> playback with autoplay policy fallback
  const attemptPlay = useCallback((video: HTMLVideoElement) => {
    if (!isPlayingRef.current) return;
    video.volume = Math.max(0, Math.min(1, volumeRef.current / 100));
    video.muted = isMutedRef.current;

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise
        .then(() => {
          isSourceLoadingRef.current = false;
          setAutoMutedForPolicy(false);
        })
        .catch(() => {
          // Browser autoplay policy blocked unmuted play -> start muted and show "Tap for Sound"
          video.muted = true;
          setAutoMutedForPolicy(true);
          video
            .play()
            .then(() => {
              isSourceLoadingRef.current = false;
            })
            .catch(() => {
              isSourceLoadingRef.current = false;
              onSetPlaying?.(false);
            });
        });
    } else {
      isSourceLoadingRef.current = false;
    }
  }, [onSetPlaying]);

  // 2. Attach active source to native HTML5 <video> element via hls.js or native src
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeSourceUrl || useEmbedFallback) return;

    isSourceLoadingRef.current = true;
    setStreamError(null);
    setBuffering(true);
    setAutoMutedForPolicy(false);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const isM3u8 =
      !activeSourceUrl.startsWith('blob:') &&
      (activeSourceUrl.includes('.m3u8') ||
        activeSourceUrl.includes('/api/hls-proxy') ||
        activeSourceUrl.includes('/api/music-video-144p'));

    if (isM3u8 && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        maxBufferLength: 20,
        maxMaxBufferLength: 45,
        backBufferLength: 15,
        fragLoadingTimeOut: 14000,
        manifestLoadingTimeOut: 14000,
        levelLoadingTimeOut: 14000,
      });

      hlsRef.current = hls;
      hls.loadSource(activeSourceUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        setBuffering(false);
        const opts: QualityLevelOption[] = [
          { id: 'auto', label: 'Auto HD', hlsLevelIndex: -1 },
        ];
        const seenHeights = new Set<number>();
        if (Array.isArray(data.levels)) {
          data.levels.forEach((lvl, idx) => {
            const h = lvl.height || 0;
            if (h > 0 && !seenHeights.has(h)) {
              seenHeights.add(h);
              opts.push({
                id: `lvl-${idx}`,
                label: `${h}p`,
                hlsLevelIndex: idx,
              });
            }
          });
        }
        if (resolved?.hls144pUrl) {
          opts.push({
            id: '144p-relay',
            label: '144p Saver',
            is144pRelay: true,
          });
        }
        setQualityOptions(opts);

        const initialLvl = data.levels?.[0];
        if (selectedQualityId === '144p-relay') {
          setActiveResLabel('144p');
        } else if (initialLvl?.height) {
          setActiveResLabel(`${initialLvl.height}p`);
        } else {
          setActiveResLabel('HD');
        }

        attemptPlay(video);
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
        const lvl = hls.levels?.[data.level];
        if (lvl?.height) {
          setActiveResLabel(`${lvl.height}p`);
        }
      });

      hls.on(Hls.Events.ERROR, (_event, errData) => {
        if (!errData.fatal) return;
        if (errData.type === Hls.ErrorTypes.NETWORK_ERROR) {
          hls.startLoad();
        } else if (errData.type === Hls.ErrorTypes.MEDIA_ERROR) {
          hls.recoverMediaError();
        } else {
          hls.destroy();
          hlsRef.current = null;
          isSourceLoadingRef.current = false;
          if (selectedQualityId === '144p-relay') {
            setSelectedQualityId('auto');
            onShowToast?.('Switched back to Adaptive HTML5 stream', 'info');
          } else {
            setBuffering(false);
            setStreamError('HTML5 stream interrupted. Retry or switch source.');
          }
        }
      });
    } else {
      // Safari native HLS or direct MP4 / WebM / local Blob file
      video.src = activeSourceUrl;
      video.load();
      setQualityOptions([
        { id: 'auto', label: localFileUrl ? 'Local HTML5' : 'Native HTML5', hlsLevelIndex: -1 },
        ...(!localFileUrl && resolved?.hls144pUrl
          ? [{ id: '144p-relay', label: '144p Saver', is144pRelay: true }]
          : []),
      ]);
      setActiveResLabel(localFileUrl ? 'Local' : selectedQualityId === '144p-relay' ? '144p' : 'HD');
      attemptPlay(video);
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [activeSourceUrl, useEmbedFallback, attemptPlay, localFileUrl]);

  // 3. Sync external play/pause, volume, mute, loop, playbackRate to native <video>
  useEffect(() => {
    const video = videoRef.current;
    if (!video || useEmbedFallback || !activeSourceUrl) return;
    if (isPlaying && video.paused) {
      attemptPlay(video);
    } else if (!isPlaying && !video.paused) {
      video.pause();
    }
  }, [isPlaying, activeSourceUrl, useEmbedFallback, attemptPlay]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!autoMutedForPolicy) {
      video.muted = isMuted;
    }
  }, [isMuted, autoMutedForPolicy]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = Math.max(0, Math.min(1, volume / 100));
  }, [volume]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.loop = localLoop;
  }, [localLoop]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = playbackRate;
  }, [playbackRate]);

  // Native HTML5 Media Session API integration
  useEffect(() => {
    if (!('mediaSession' in navigator) || useEmbedFallback) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: localFileName || title,
        artist: channel || 'HTML5 Video',
        album: 'HTML5 Video Player',
        artwork: posterUrl
          ? [{ src: posterUrl, sizes: '512x512', type: 'image/jpeg' }]
          : [],
      });
      navigator.mediaSession.setActionHandler('play', () => {
        videoRef.current?.play().catch(() => {});
        onSetPlaying?.(true);
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        videoRef.current?.pause();
        onSetPlaying?.(false);
      });
      navigator.mediaSession.setActionHandler('seekbackward', () => {
        if (videoRef.current) {
          videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
        }
      });
      navigator.mediaSession.setActionHandler('seekforward', () => {
        if (videoRef.current) {
          videoRef.current.currentTime = Math.min(
            videoRef.current.duration || 0,
            videoRef.current.currentTime + 10
          );
        }
      });
      if (onNextTrack) {
        navigator.mediaSession.setActionHandler('nexttrack', () => onNextTrack());
      }
    } catch {}
  }, [title, localFileName, channel, posterUrl, useEmbedFallback, onSetPlaying, onNextTrack]);

  // Fullscreen change listener
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Auto-hide HUD controls during active playback
  const resetControlsTimer = useCallback(() => {
    setControlsVisible(true);
    if (hideControlsTimerRef.current) {
      window.clearTimeout(hideControlsTimerRef.current);
    }
    if (isPlaying && !activeMenu && !isDraggingSeek) {
      hideControlsTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, 3000);
    }
  }, [isPlaying, activeMenu, isDraggingSeek]);

  useEffect(() => {
    if (!isPlaying || activeMenu) {
      setControlsVisible(true);
      if (hideControlsTimerRef.current) window.clearTimeout(hideControlsTimerRef.current);
    } else {
      resetControlsTimer();
    }
    return () => {
      if (hideControlsTimerRef.current) window.clearTimeout(hideControlsTimerRef.current);
    };
  }, [isPlaying, activeMenu, resetControlsTimer]);

  const togglePlay = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      const video = videoRef.current;
      if (!video) return;
      if (video.paused) {
        video.muted = isMutedRef.current;
        setAutoMutedForPolicy(false);
        video.play().catch(() => {});
        onSetPlaying?.(true);
      } else {
        video.pause();
        onSetPlaying?.(false);
      }
      resetControlsTimer();
    },
    [onSetPlaying, resetControlsTimer]
  );

  const handleUnmuteFromPolicy = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (video) {
      video.muted = false;
      video.volume = Math.max(0.2, Math.min(1, volumeRef.current / 100));
    }
    setAutoMutedForPolicy(false);
    if (isMuted) {
      onToggleMute?.();
    }
  };

  const seekBy = useCallback(
    (delta: number, e?: React.MouseEvent) => {
      e?.stopPropagation();
      const video = videoRef.current;
      if (!video) return;
      const target = Math.max(0, Math.min(video.duration || 0, video.currentTime + delta));
      video.currentTime = target;
      setCurrentTime(target);
      setSeekBadge({ dir: delta < 0 ? 'back' : 'fwd', secs: Math.abs(delta) });
      if (seekIndicatorTimerRef.current) window.clearTimeout(seekIndicatorTimerRef.current);
      seekIndicatorTimerRef.current = window.setTimeout(() => setSeekBadge(null), 700);
      resetControlsTimer();
    },
    [resetControlsTimer]
  );

  const handleSelectQuality = (opt: QualityLevelOption) => {
    setActiveMenu(null);
    if (localFileUrl) {
      setLocalFileUrl(null);
      setLocalFileName(null);
    }
    if (opt.is144pRelay) {
      setSelectedQualityId('144p-relay');
      setActiveResLabel('144p');
      onShowToast?.('Switched to 144p Data Saver HTML5 stream', 'info');
      return;
    }
    if (selectedQualityId === '144p-relay') {
      setSelectedQualityId(opt.id);
      return;
    }
    setSelectedQualityId(opt.id);
    if (hlsRef.current && typeof opt.hlsLevelIndex === 'number') {
      hlsRef.current.currentLevel = opt.hlsLevelIndex;
      setActiveResLabel(opt.hlsLevelIndex === -1 ? 'Auto' : opt.label);
      onShowToast?.(`Video quality set to ${opt.label}`, 'info');
    }
  };

  const handleOpenLocalFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
    }
    const objUrl = URL.createObjectURL(file);
    localObjectUrlRef.current = objUrl;
    setLocalFileUrl(objUrl);
    setLocalFileName(file.name);
    setStreamError(null);
    setResolving(false);
    setUseEmbedFallback(false);
    setActiveMenu(null);
    onSetPlaying?.(true);
    onShowToast?.(`Playing local HTML5 video: ${file.name}`, 'success');
    e.target.value = '';
  };

  const handleToggleFullscreen = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    const container = containerRef.current;
    const video = videoRef.current as any;
    if (!document.fullscreenElement) {
      if (container?.requestFullscreen) {
        container.requestFullscreen().catch(() => {});
      } else if (video?.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      }
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  const handleNativePiP = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const video = videoRef.current as any;
    if (!video) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (video.requestPictureInPicture) {
        await video.requestPictureInPicture();
      } else {
        onShowToast?.('Picture-in-Picture is not supported on this browser', 'info');
      }
    } catch {
      onShowToast?.('Start playback before entering Picture-in-Picture', 'info');
    }
  };

  // Single unified keyboard shortcut controller when in Full Player mode
  useEffect(() => {
    if (!isFullMode || useEmbedFallback || hideOverlayControls) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const key = e.key.toLowerCase();
      if (e.key === ' ' || key === 'k') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowLeft' || key === 'j') {
        e.preventDefault();
        seekBy(-10);
      } else if (e.key === 'ArrowRight' || key === 'l') {
        e.preventDefault();
        seekBy(10);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        onVolumeChange?.(Math.min(100, volumeRef.current + 10));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        onVolumeChange?.(Math.max(0, volumeRef.current - 10));
      } else if (key === 'm') {
        e.preventDefault();
        setAutoMutedForPolicy(false);
        onToggleMute?.();
      } else if (key === 'f') {
        e.preventDefault();
        handleToggleFullscreen();
      } else if (key === 'i' || e.key === 'Escape') {
        if (!document.fullscreenElement && onMinimize) {
          e.preventDefault();
          onMinimize();
        }
      } else if (/^[0-9]$/.test(key) && videoRef.current && videoRef.current.duration > 0) {
        e.preventDefault();
        const pct = parseInt(key, 10) / 10;
        videoRef.current.currentTime = videoRef.current.duration * pct;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isFullMode,
    useEmbedFallback,
    hideOverlayControls,
    togglePlay,
    seekBy,
    onToggleMute,
    onVolumeChange,
    handleToggleFullscreen,
    onMinimize,
  ]);

  // Optional fallback embed if user explicitly switches when an obscure video has no HTML5 mirror
  if (useEmbedFallback && fallbackEmbedUrl) {
    return (
      <div className="w-full h-full relative bg-black">
        <iframe
          src={fallbackEmbedUrl}
          title={title}
          className="w-full h-full border-0"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
        {isFullMode && (
          <button
            type="button"
            onClick={() => {
              setUseEmbedFallback(false);
              setRetryCounter((c) => c + 1);
            }}
            className="absolute top-2.5 right-2.5 z-30 h-8 px-3 rounded-full bg-black/75 hover:bg-black text-white text-[11px] font-bold flex items-center gap-1.5 border border-white/15 cursor-pointer"
          >
            <Tv size={12} />
            <span>Back to HTML5</span>
          </button>
        )}
      </div>
    );
  }

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={() => isFullMode && !hideOverlayControls && resetControlsTimer()}
      onDoubleClick={(e) => {
        if (!isFullMode || hideOverlayControls) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width;
        if (relX < 0.35) seekBy(-10, e);
        else if (relX > 0.65) seekBy(10, e);
        else handleToggleFullscreen(e);
      }}
      onClick={() => {
        if (hideOverlayControls) {
          togglePlay();
          return;
        }
        if (!isFullMode) return;
        if (activeMenu) {
          setActiveMenu(null);
        } else {
          setControlsVisible((v) => !v);
        }
      }}
      className="w-full h-full relative bg-black overflow-hidden select-none flex items-center justify-center"
    >
      {/* Hidden local video file picker for native HTML5 local playback */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/ogg,video/quicktime,video/*"
        onChange={handleOpenLocalFile}
        className="hidden"
      />

      {/* NATIVE HTML5 VIDEO ELEMENT */}
      <video
        ref={videoRef}
        playsInline
        preload="auto"
        poster={resolved?.posterUrl || posterUrl}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          const d = Number.isFinite(v.duration) ? v.duration : resolved?.durationSec || 0;
          setDuration(d);
          onTimeUpdate?.(v.currentTime, d);
        }}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (!isDraggingSeek) {
            setCurrentTime(v.currentTime);
          }
          const d = Number.isFinite(v.duration) ? v.duration : resolved?.durationSec || 0;
          if (d > 0) {
            setDuration(d);
            try {
              if (v.buffered.length > 0) {
                const bufEnd = v.buffered.end(v.buffered.length - 1);
                setBufferedPct(Math.min(100, (bufEnd / d) * 100));
              }
            } catch {}
          }
          onTimeUpdate?.(v.currentTime, d);
        }}
        onWaiting={() => setBuffering(true)}
        onPlaying={() => {
          isSourceLoadingRef.current = false;
          setBuffering(false);
          onSetPlaying?.(true);
        }}
        onPause={() => {
          if (!isSourceLoadingRef.current) {
            onSetPlaying?.(false);
          }
        }}
        onCanPlay={() => setBuffering(false)}
        onEnded={() => {
          if (!localLoop) {
            onSetPlaying?.(false);
            onEnded?.();
          }
        }}
        className={`w-full h-full bg-black ${isVerticalShort ? 'object-cover' : 'object-contain'}`}
      />

      {/* Browser Autoplay-Muted Unmute Pill */}
      {autoMutedForPolicy && !streamError && !isDockedMini && (
        <button
          type="button"
          onClick={handleUnmuteFromPolicy}
          className="absolute top-14 left-1/2 -translate-x-1/2 z-30 h-9 px-4 rounded-full bg-black/80 hover:bg-black text-white text-xs font-bold flex items-center gap-2 border border-white/20 backdrop-blur-md shadow-xl cursor-pointer m3-expressive-bounce"
        >
          <VolumeX size={14} />
          <span>Tap for Sound</span>
        </button>
      )}

      {/* Buffering / Resolving Spinner */}
      {(resolving || (buffering && !streamError)) && (
        <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center gap-2 z-10 pointer-events-none">
          <Loader2
            size={isDockedMini ? 18 : 34}
            className="animate-spin text-white"
            style={{ color: 'var(--accent-primary)' }}
          />
          {isFullMode && !hideOverlayControls && (
            <span className="text-xs font-semibold text-white/90 tracking-wide">
              {resolving ? 'Loading HTML5 video stream...' : 'Buffering...'}
            </span>
          )}
        </div>
      )}

      {/* Seek Feedback Badge (-10s / +10s) */}
      {isFullMode && !hideOverlayControls && seekBadge && (
        <div
          className={`absolute top-1/2 -translate-y-1/2 z-20 px-4 py-2 rounded-full bg-black/75 text-white text-xs font-bold flex items-center gap-1.5 backdrop-blur-md pointer-events-none ${
            seekBadge.dir === 'back' ? 'left-8' : 'right-8'
          }`}
        >
          {seekBadge.dir === 'back' ? <RotateCcw size={14} /> : <RotateCw size={14} />}
          <span className="tabular-nums">
            {seekBadge.dir === 'back' ? `-${seekBadge.secs}s` : `+${seekBadge.secs}s`}
          </span>
        </div>
      )}

      {/* Error / Fallback Overlay */}
      {streamError && !resolving && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-0 bg-black/88 backdrop-blur-sm z-30 flex flex-col items-center justify-center p-4 text-center"
        >
          {!isDockedMini ? (
            <>
              <div className="w-11 h-11 rounded-[16px] bg-white/10 text-rose-400 flex items-center justify-center mb-2.5">
                <AlertCircle size={22} />
              </div>
              <p className="font-display text-sm sm:text-base font-bold text-white">
                {streamError}
              </p>
              <p className="text-[11px] text-zinc-400 mt-1 max-w-xs">
                Retry the HTML5 stream, open a local MP4/WebM file, or use the web fallback.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => setRetryCounter((c) => c + 1)}
                  className="h-9 px-4 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw size={13} />
                  <span>Retry HTML5</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-9 px-4 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <FolderOpen size={13} />
                  <span>Play Local Video</span>
                </button>
                {fallbackEmbedUrl && (
                  <button
                    type="button"
                    onClick={() => setUseEmbedFallback(true)}
                    className="h-9 px-4 m3-filled-btn text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play size={12} className="fill-current" />
                    <span>Web Embed Fallback</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <AlertCircle size={16} className="text-rose-400" />
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* FULL-MODE MATERIAL 3 EXPRESSIVE HTML5 CONTROLS OVERLAY              */}
      {/* =================================================================== */}
      {isFullMode && !hideOverlayControls && !streamError && (
        <div
          className={`absolute inset-0 z-20 flex flex-col justify-between transition-opacity duration-200 ${
            controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          style={{
            background:
              'linear-gradient(180deg, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.08) 32%, rgba(0,0,0,0.12) 68%, rgba(0,0,0,0.84) 100%)',
          }}
        >
          {/* TOP BAR: Minimize + HTML5 Quality/Speed Indicator */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between gap-2 px-3 sm:px-4 pt-3"
          >
            <div className="flex items-center gap-2 min-w-0">
              {onMinimize && (
                <button
                  type="button"
                  onClick={onMinimize}
                  className="w-9 h-9 rounded-[14px] bg-black/55 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center m3-expressive-bounce cursor-pointer shrink-0"
                  title="Minimize to Mini Player"
                >
                  <ChevronDown size={20} />
                </button>
              )}
              <div className="min-w-0 hidden sm:block">
                <p className="text-xs font-bold text-white truncate max-w-[320px]">
                  {localFileName || title}
                </p>
                <p className="text-[10px] text-white/70 truncate">
                  {localFileName ? 'Local HTML5 File' : channel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="h-7 px-2.5 rounded-full bg-black/60 border border-white/15 backdrop-blur-md text-[10px] font-mono font-bold text-white flex items-center gap-1.5 tabular-nums">
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                />
                <span>HTML5 · {activeResLabel}</span>
                {playbackRate !== 1 && <span>· {playbackRate}x</span>}
              </span>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLocalLoop((prev) => {
                    const next = !prev;
                    onShowToast?.(next ? 'Loop video enabled' : 'Loop video disabled', 'info');
                    return next;
                  });
                }}
                className={`w-8 h-8 rounded-[12px] flex items-center justify-center backdrop-blur-md cursor-pointer transition-colors ${
                  localLoop
                    ? 'text-white'
                    : 'bg-black/50 hover:bg-black/75 text-white/85'
                }`}
                style={localLoop ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                title={localLoop ? 'Disable Loop' : 'Loop Video'}
              >
                <Repeat size={14} />
              </button>
            </div>
          </div>

          {/* CENTER TRANSPORT: -10s | Play/Pause | +10s */}
          <div className="flex items-center justify-center gap-6 sm:gap-10">
            <button
              type="button"
              onClick={(e) => seekBy(-10, e)}
              className="w-11 h-11 rounded-full bg-black/50 hover:bg-black/75 text-white backdrop-blur-md flex items-center justify-center m3-expressive-bounce cursor-pointer"
              title="Rewind 10 seconds (J)"
            >
              <RotateCcw size={18} />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-[22px] text-white flex items-center justify-center shadow-xl m3-expressive-bounce cursor-pointer"
              style={{ backgroundColor: 'var(--accent-primary)' }}
              title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            >
              {isPlaying ? (
                <Pause size={26} className="fill-white" />
              ) : (
                <Play size={26} className="fill-white ml-1" />
              )}
            </button>

            <button
              type="button"
              onClick={(e) => seekBy(10, e)}
              className="w-11 h-11 rounded-full bg-black/50 hover:bg-black/75 text-white backdrop-blur-md flex items-center justify-center m3-expressive-bounce cursor-pointer"
              title="Forward 10 seconds (L)"
            >
              <RotateCw size={18} />
            </button>
          </div>

          {/* BOTTOM CONTROL DECK: Interactive Scrubber + Action Row */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="px-3 sm:px-4 pb-2.5 sm:pb-3 space-y-2 relative"
          >
            {/* Interactive HTML5 Seek Bar */}
            <div className="relative flex items-center group/seek h-5">
              <div className="w-full h-1.5 group-hover/seek:h-2 rounded-full bg-white/25 overflow-hidden relative transition-all">
                {/* Buffered Track */}
                <div
                  className="absolute inset-y-0 left-0 bg-white/40 rounded-full"
                  style={{ width: `${bufferedPct}%` }}
                />
                {/* Played Track */}
                <div
                  className="absolute inset-y-0 left-0 rounded-full"
                  style={{
                    width: `${progressPct}%`,
                    backgroundColor: 'var(--accent-primary)',
                  }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={duration > 0 ? duration : 100}
                step={0.1}
                value={currentTime}
                aria-label="Seek video timeline"
                onMouseDown={() => setIsDraggingSeek(true)}
                onTouchStart={() => setIsDraggingSeek(true)}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setCurrentTime(val);
                  if (videoRef.current) {
                    videoRef.current.currentTime = val;
                  }
                }}
                onMouseUp={() => setIsDraggingSeek(false)}
                onTouchEnd={() => setIsDraggingSeek(false)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>

            {/* Bottom Controls Row */}
            <div className="flex items-center justify-between gap-2 text-white">
              {/* Left Cluster: Play/Pause, Next, Volume, Time */}
              <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="w-8 h-8 rounded-[10px] hover:bg-white/15 flex items-center justify-center cursor-pointer"
                  title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
                >
                  {isPlaying ? <Pause size={17} /> : <Play size={17} className="ml-0.5" />}
                </button>

                {onNextTrack && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNextTrack();
                    }}
                    className="w-8 h-8 rounded-[10px] hover:bg-white/15 flex items-center justify-center cursor-pointer"
                    title="Next video"
                  >
                    <SkipForward size={16} />
                  </button>
                )}

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (autoMutedForPolicy) {
                        handleUnmuteFromPolicy(e);
                      } else {
                        onToggleMute?.();
                      }
                    }}
                    className="w-8 h-8 rounded-[10px] hover:bg-white/15 flex items-center justify-center cursor-pointer"
                    title={isMuted || autoMutedForPolicy ? 'Unmute (M)' : 'Mute (M)'}
                  >
                    {isMuted || autoMutedForPolicy || volume === 0 ? (
                      <VolumeX size={16} />
                    ) : (
                      <Volume2 size={16} />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={isMuted || autoMutedForPolicy ? 0 : volume}
                    aria-label="Volume"
                    onChange={(e) => {
                      setAutoMutedForPolicy(false);
                      onVolumeChange?.(parseInt(e.target.value, 10));
                    }}
                    className="hidden sm:block w-16 h-1 accent-white cursor-pointer"
                  />
                </div>

                <span className="text-[11px] font-mono font-semibold text-white/90 tabular-nums whitespace-nowrap">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              {/* Right Cluster: Speed, Quality, Native PiP, Fullscreen */}
              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                {/* Playback Speed Button */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveMenu((m) => (m === 'speed' ? null : 'speed'))
                    }
                    className="h-8 px-2 rounded-[10px] hover:bg-white/15 text-[11px] font-mono font-bold flex items-center gap-1 cursor-pointer tabular-nums"
                    title="Playback speed"
                  >
                    <Gauge size={14} />
                    <span>{playbackRate}x</span>
                  </button>

                  {activeMenu === 'speed' && (
                    <div className="absolute bottom-10 right-0 w-32 rounded-[18px] bg-[#18161d]/95 backdrop-blur-xl border border-white/15 p-1.5 shadow-2xl z-40">
                      <div className="px-2.5 py-1 text-[10px] font-bold text-white/60 uppercase tracking-wider">
                        Speed
                      </div>
                      {PLAYBACK_RATES.map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => {
                            setPlaybackRate(rate);
                            setActiveMenu(null);
                            onShowToast?.(`Playback speed: ${rate}x`, 'info');
                          }}
                          className={`w-full px-2.5 py-1.5 rounded-[12px] text-xs font-semibold flex items-center justify-between cursor-pointer ${
                            playbackRate === rate
                              ? 'bg-white/15 text-white'
                              : 'text-white/80 hover:bg-white/10'
                          }`}
                        >
                          <span className="tabular-nums">
                            {rate === 1 ? 'Normal (1x)' : `${rate}x`}
                          </span>
                          {playbackRate === rate && <Check size={12} />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quality & Source Selector Button */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveMenu((m) => (m === 'quality' ? null : 'quality'))
                    }
                    className="h-8 px-2 rounded-[10px] hover:bg-white/15 text-[11px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                    title="HTML5 Quality & Source"
                  >
                    <SlidersHorizontal size={14} />
                    <span className="hidden xs:inline">{activeResLabel}</span>
                  </button>

                  {activeMenu === 'quality' && (
                    <div className="absolute bottom-10 right-0 w-44 rounded-[18px] bg-[#18161d]/95 backdrop-blur-xl border border-white/15 p-1.5 shadow-2xl z-40">
                      <div className="px-2.5 py-1 text-[10px] font-bold text-white/60 uppercase tracking-wider">
                        HTML5 Quality
                      </div>
                      {qualityOptions.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectQuality(opt)}
                          className={`w-full px-2.5 py-1.5 rounded-[12px] text-xs font-semibold flex items-center justify-between cursor-pointer ${
                            selectedQualityId === opt.id
                              ? 'bg-white/15 text-white'
                              : 'text-white/80 hover:bg-white/10'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {selectedQualityId === opt.id && <Check size={12} />}
                        </button>
                      ))}
                      <div className="h-px bg-white/10 my-1" />
                      <button
                        type="button"
                        onClick={() => {
                          setActiveMenu(null);
                          fileInputRef.current?.click();
                        }}
                        className="w-full px-2.5 py-1.5 rounded-[12px] text-[11px] font-semibold text-white/85 hover:bg-white/10 flex items-center gap-2 cursor-pointer"
                      >
                        <FolderOpen size={12} />
                        <span>Open Local Video</span>
                      </button>
                      {fallbackEmbedUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveMenu(null);
                            setUseEmbedFallback(true);
                          }}
                          className="w-full px-2.5 py-1.5 rounded-[12px] text-[11px] font-semibold text-white/65 hover:bg-white/10 text-left cursor-pointer"
                        >
                          Web Embed Fallback
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Native Browser PiP Button */}
                <button
                  type="button"
                  onClick={handleNativePiP}
                  className="hidden sm:flex w-8 h-8 rounded-[10px] hover:bg-white/15 items-center justify-center cursor-pointer"
                  title="Browser Picture-in-Picture"
                >
                  <PictureInPicture2 size={15} />
                </button>

                {/* Fullscreen Button */}
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  className="w-8 h-8 rounded-[10px] hover:bg-white/15 flex items-center justify-center cursor-pointer"
                  title={isFullscreen ? 'Exit Fullscreen (F)' : 'Fullscreen (F)'}
                >
                  {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

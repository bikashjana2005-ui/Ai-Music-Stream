import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  VideoPlayer,
  VideoSkin,
  Video,
} from '@videojs/react/video';
import { usePlayerContext } from '@videojs/react';
import { YouTubeVideo } from '@videojs/react/media/youtube-video';
import '@videojs/react/video/skin.css';
import {
  ChevronDown,
  FolderOpen,
  Maximize2,
  Minimize2,
  Repeat,
  SkipForward,
  SlidersHorizontal,
} from 'lucide-react';
import { Html5VideoPlayer } from './Html5VideoPlayer';

export interface VideoJsPlayerProps {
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

interface SyncBridgeProps {
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  isLooping: boolean;
  onSetPlaying?: (playing: boolean) => void;
  onTimeUpdate?: (currentSeconds: number, durationSeconds: number) => void;
  onEnded?: () => void;
}

/**
 * Bidirectional bridge between React app state (Full/Mini/PiP controls)
 * and the active Video.js v10 media instance (YouTubeAdapter or HTMLVideoElement).
 */
const VideoJsSyncBridge: React.FC<SyncBridgeProps> = ({
  isPlaying,
  isMuted,
  volume,
  isLooping,
  onSetPlaying,
  onTimeUpdate,
  onEnded,
}) => {
  const { media } = usePlayerContext();
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  // Sync play/pause from external controls (Mini player, PiP, spacebar)
  useEffect(() => {
    const m = media as any;
    if (!m) return;
    try {
      if (isPlaying && m.paused) {
        const res = m.play?.();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } else if (!isPlaying && m.paused === false) {
        m.pause?.();
      }
    } catch {}
  }, [media, isPlaying]);

  // Sync volume & mute
  useEffect(() => {
    const m = media as any;
    if (!m) return;
    try {
      m.muted = isMuted;
      m.volume = Math.max(0, Math.min(1, volume / 100));
    } catch {}
  }, [media, isMuted, volume]);

  // Sync loop
  useEffect(() => {
    const m = media as any;
    if (!m) return;
    try {
      m.loop = isLooping;
    } catch {}
  }, [media, isLooping]);

  // Subscribe to media events -> update app playback state, timeline & autoplay up-next
  useEffect(() => {
    const m = media as any;
    if (!m || typeof m.addEventListener !== 'function') return;

    const handlePlay = () => onSetPlaying?.(true);
    const handlePause = () => {
      if (m.ended) return;
      onSetPlaying?.(false);
    };
    const handleTime = () => {
      const ct = Number(m.currentTime || 0);
      const dur = Number(m.duration || 0);
      if (Number.isFinite(ct)) {
        onTimeUpdate?.(ct, Number.isFinite(dur) ? dur : 0);
      }
    };
    const handleEnded = () => {
      if (!isLooping) {
        onSetPlaying?.(false);
        onEnded?.();
      }
    };

    m.addEventListener('play', handlePlay);
    m.addEventListener('pause', handlePause);
    m.addEventListener('timeupdate', handleTime);
    m.addEventListener('durationchange', handleTime);
    m.addEventListener('ended', handleEnded);

    return () => {
      m.removeEventListener('play', handlePlay);
      m.removeEventListener('pause', handlePause);
      m.removeEventListener('timeupdate', handleTime);
      m.removeEventListener('durationchange', handleTime);
      m.removeEventListener('ended', handleEnded);
    };
  }, [media, isLooping, onSetPlaying, onTimeUpdate, onEnded]);

  return null;
};

export const VideoJsPlayer: React.FC<VideoJsPlayerProps> = ({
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const localObjectUrlRef = useRef<string | null>(null);
  const topBarTimerRef = useRef<number | null>(null);

  const [engineMode, setEngineMode] = useState<'videojs' | 'html5-hls'>('videojs');
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>(
    isVerticalShort ? 'cover' : 'contain'
  );
  const [localLoop, setLocalLoop] = useState<boolean>(isLooping);
  const [localFileUrl, setLocalFileUrl] = useState<string | null>(null);
  const [localFileName, setLocalFileName] = useState<string | null>(null);
  const [topBarVisible, setTopBarVisible] = useState<boolean>(true);

  useEffect(() => {
    setLocalLoop(isLooping);
  }, [isLooping]);

  // Reset local override and engine mode when track changes
  useEffect(() => {
    setEngineMode('videojs');
    setLocalFileUrl(null);
    setLocalFileName(null);
  }, [videoId, directMediaUrl]);

  useEffect(() => {
    return () => {
      if (localObjectUrlRef.current) {
        URL.revokeObjectURL(localObjectUrlRef.current);
        localObjectUrlRef.current = null;
      }
      if (topBarTimerRef.current) {
        window.clearTimeout(topBarTimerRef.current);
      }
    };
  }, []);

  const revealTopBar = useCallback(() => {
    setTopBarVisible(true);
    if (topBarTimerRef.current) window.clearTimeout(topBarTimerRef.current);
    if (isPlaying) {
      topBarTimerRef.current = window.setTimeout(() => {
        setTopBarVisible(false);
      }, 3200);
    }
  }, [isPlaying]);

  useEffect(() => {
    if (!isPlaying) {
      setTopBarVisible(true);
      if (topBarTimerRef.current) window.clearTimeout(topBarTimerRef.current);
    } else {
      revealTopBar();
    }
  }, [isPlaying, revealTopBar]);

  // Esc / I shortcut to minimize Full Player cleanly
  useEffect(() => {
    if (!isFullMode || hideOverlayControls) return;
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.key === 'Escape' || e.key.toLowerCase() === 'i') && !document.fullscreenElement) {
        if (onMinimize) {
          e.preventDefault();
          onMinimize();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isFullMode, hideOverlayControls, onMinimize]);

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
    setEngineMode('videojs');
    onSetPlaying?.(true);
    onShowToast?.(`Playing local video in Video.js: ${file.name}`, 'success');
    e.target.value = '';
  };

  // Optional switch to direct HTML5 HLS Data Saver engine (144p / Adaptive HLS)
  if (engineMode === 'html5-hls' && !localFileUrl) {
    return (
      <div className="w-full h-full relative bg-black">
        <Html5VideoPlayer
          videoId={videoId}
          title={title}
          channel={channel}
          posterUrl={posterUrl}
          directMediaUrl={directMediaUrl}
          isPlaying={isPlaying}
          isMuted={isMuted}
          volume={volume}
          isLooping={localLoop}
          isFullMode={isFullMode}
          isDockedMini={isDockedMini}
          isVerticalShort={isVerticalShort}
          hideOverlayControls={hideOverlayControls}
          onSetPlaying={onSetPlaying}
          onToggleMute={onToggleMute}
          onVolumeChange={onVolumeChange}
          onTimeUpdate={onTimeUpdate}
          onEnded={onEnded}
          onNextTrack={onNextTrack}
          onMinimize={onMinimize}
          onShowToast={onShowToast}
          fallbackEmbedUrl={fallbackEmbedUrl}
        />
        {isFullMode && !hideOverlayControls && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setEngineMode('videojs');
              onShowToast?.('Switched to Video.js Cinema Player', 'info');
            }}
            className="absolute top-3 left-14 z-30 h-9 px-3 rounded-xl bg-black/70 hover:bg-black/90 text-white text-xs font-semibold border border-white/15 backdrop-blur-md cursor-pointer transition-colors"
          >
            Switch to Video.js
          </button>
        )}
      </div>
    );
  }

  const activeDirectVideoSrc =
    localFileUrl ||
    (directMediaUrl && /\.(mp4|webm|ogg|mov)(\?|$)/i.test(directMediaUrl)
      ? directMediaUrl
      : '');

  const youtubeSrc =
    !activeDirectVideoSrc && videoId
      ? `https://www.youtube-nocookie.com/watch?v=${videoId}`
      : '';

  const isChromeless = !isFullMode || isDockedMini || hideOverlayControls;

  const skinStyle = {
    '--media-accent': 'var(--accent-primary)',
    '--media-primary': 'var(--accent-primary)',
    '--media-ring': 'var(--accent-primary)',
    '--media-object-fit': fitMode,
    '--media-video-border-radius': '0px',
    width: '100%',
    height: '100%',
  } as React.CSSProperties;

  const VideoSkinHost = VideoSkin as unknown as React.ComponentType<
    React.PropsWithChildren<{ className?: string; style?: React.CSSProperties }>
  >;

  return (
    <div
      onMouseMove={() => isFullMode && !hideOverlayControls && revealTopBar()}
      onTouchStart={() => isFullMode && !hideOverlayControls && revealTopBar()}
      className={`w-full h-full relative bg-black overflow-hidden select-none vjs-expressive-host ${
        isChromeless ? 'vjs-chromeless-mode' : ''
      }`}
    >
      {/* Hidden local HTML5 video file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/ogg,video/quicktime,video/*"
        onChange={handleOpenLocalFile}
        className="hidden"
      />

      <VideoPlayer
        title={localFileName || title}
        poster={posterUrl}
      >
        <VideoJsSyncBridge
          isPlaying={isPlaying}
          isMuted={isMuted}
          volume={volume}
          isLooping={localLoop}
          onSetPlaying={onSetPlaying}
          onTimeUpdate={onTimeUpdate}
          onEnded={onEnded}
        />

        <VideoSkinHost
          className="w-full h-full"
          style={skinStyle}
        >
          {activeDirectVideoSrc ? (
            <Video
              key={`vjs-native-${activeDirectVideoSrc}`}
              src={activeDirectVideoSrc}
              playsInline
              autoPlay={isPlaying}
              muted={isMuted}
              loop={localLoop}
              preload="auto"
              poster={posterUrl}
              className="w-full h-full"
            />
          ) : youtubeSrc ? (
            <YouTubeVideo
              key={`vjs-yt-${videoId}`}
              src={youtubeSrc}
              playsInline
              autoplay={isPlaying}
              muted={isMuted}
              loop={localLoop}
              controls={false}
              poster={posterUrl}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-black text-white/70 text-sm font-medium">
              Select a video to play
            </div>
          )}
        </VideoSkinHost>
      </VideoPlayer>

      {/* Top Utility Bar (Full Mode only — auto-hides during playback) */}
      {isFullMode && !hideOverlayControls && (
        <div
          className={`absolute top-0 left-0 right-0 z-30 px-3 sm:px-4 pt-3 pb-6 flex items-center justify-between gap-2 bg-gradient-to-b from-black/75 via-black/30 to-transparent transition-opacity duration-200 pointer-events-none ${
            topBarVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {/* Left: Minimize + Channel context */}
          <div className="flex items-center gap-2 min-w-0 pointer-events-auto">
            {onMinimize && (
              <button
                type="button"
                onClick={onMinimize}
                className="w-10 h-10 rounded-xl bg-black/55 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center cursor-pointer transition-transform active:scale-95 shrink-0"
                title="Minimize player (I)"
              >
                <ChevronDown size={20} />
              </button>
            )}
            <div className="min-w-0 hidden sm:block">
              <p className="text-xs font-semibold text-white truncate max-w-[280px]">
                {localFileName || title}
              </p>
              <p className="text-[11px] text-white/70 truncate">
                {localFileName ? 'Local HTML5 File' : channel}
              </p>
            </div>
          </div>

          {/* Right: Clean Single-Row Player Actions */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1.5 shrink-0 pointer-events-auto"
          >
            {onNextTrack && (
              <button
                type="button"
                onClick={() => onNextTrack()}
                className="w-9 h-9 rounded-xl bg-black/55 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                title="Next video"
              >
                <SkipForward size={15} />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setLocalLoop((prev) => {
                  const next = !prev;
                  onShowToast?.(next ? 'Loop enabled' : 'Loop disabled', 'info');
                  return next;
                });
              }}
              className="w-9 h-9 rounded-xl backdrop-blur-md flex items-center justify-center cursor-pointer transition-colors text-white"
              style={{
                backgroundColor: localLoop
                  ? 'var(--accent-primary)'
                  : 'rgba(0, 0, 0, 0.55)',
              }}
              title={localLoop ? 'Disable loop' : 'Loop video'}
            >
              <Repeat size={15} />
            </button>

            <button
              type="button"
              onClick={() => {
                setFitMode((prev) => {
                  const next = prev === 'contain' ? 'cover' : 'contain';
                  onShowToast?.(
                    next === 'cover' ? 'Aspect ratio: Fill screen' : 'Aspect ratio: Fit frame',
                    'info'
                  );
                  return next;
                });
              }}
              className="w-9 h-9 rounded-xl bg-black/55 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center cursor-pointer transition-transform active:scale-95"
              title={fitMode === 'contain' ? 'Fill frame' : 'Fit frame'}
            >
              {fitMode === 'contain' ? <Maximize2 size={14} /> : <Minimize2 size={14} />}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-9 h-9 rounded-xl bg-black/55 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center cursor-pointer transition-transform active:scale-95"
              title="Open local MP4 or WebM video"
            >
              <FolderOpen size={15} />
            </button>

            <button
              type="button"
              onClick={() => {
                setEngineMode('html5-hls');
                onShowToast?.('Switched to HTML5 Direct HLS Data Saver mode', 'info');
              }}
              className="h-9 px-3 rounded-xl bg-black/55 hover:bg-black/80 text-white text-[11px] font-semibold backdrop-blur-md flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              title="Switch to HTML5 HLS Data Saver Player"
            >
              <SlidersHorizontal size={13} />
              <span className="hidden xs:inline">HTML5 HLS</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

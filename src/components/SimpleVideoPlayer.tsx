import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Repeat,
  Heart,
  Download,
  ListPlus,
  X,
  Maximize2,
} from 'lucide-react';
import { Track } from '../types';
import { extractYouTubeId } from '../utils/youtube';
import { StandardVideoPlayer } from './StandardVideoPlayer';

export interface SimpleVideoPlayerProps {
  isOpen: boolean;
  isMiniPlayerVisible?: boolean;
  track: Track | null;
  isPlaying: boolean;
  onSetPlaying?: (playing: boolean) => void;
  onClose: () => void;
  onMinimizeToMiniPlayer?: () => void;
  onExpandToFullPlayer?: () => void;
  onDismissMiniPlayer?: () => void;
  onTogglePlay: () => void;
  onPlayTrack: (track: Track) => void;
  onNextTrack?: () => void;
  onPrevTrack?: () => void;
  volume?: number;
  isMuted?: boolean;
  onToggleMute?: () => void;
  onOpenAddToPlaylist?: (track: Track) => void;
  onDownload?: (track: Track) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (track: Track) => void;
  allTracks?: Track[];
  youtubeApiKey?: string;
}

const getTrackThumbnail = (item: Track): string => {
  const ytId = extractYouTubeId(item.id || item.youtubeUrl || '');
  if (ytId && ytId.length === 11) {
    return `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
  }
  return item.thumbnail || '';
};

const formatTime = (sec: number): string => {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const SimpleVideoPlayer: React.FC<SimpleVideoPlayerProps> = ({
  isOpen,
  isMiniPlayerVisible = true,
  track,
  isPlaying,
  onSetPlaying,
  onClose,
  onMinimizeToMiniPlayer,
  onExpandToFullPlayer,
  onDismissMiniPlayer,
  onTogglePlay,
  onPlayTrack,
  onNextTrack,
  onPrevTrack,
  volume = 100,
  isMuted = false,
  onToggleMute,
  onOpenAddToPlaylist,
  onDownload,
  isFavorite = false,
  onToggleFavorite,
  allTracks = [],
  youtubeApiKey,
}) => {
  const [isLooping, setIsLooping] = useState(false);
  const [progress, setProgress] = useState<{ current: number; duration: number }>({
    current: 0,
    duration: 0,
  });

  const videoId = useMemo(() => {
    if (!track) return '';
    return extractYouTubeId(track.id || track.youtubeUrl || '');
  }, [track]);

  const upNext = useMemo(() => {
    if (!track) return [];
    return allTracks.filter((item) => item.id !== track.id).slice(0, 12);
  }, [allTracks, track]);

  if (!track) return null;

  const isMini = !isOpen;
  if (isMini && !isMiniPlayerVisible) return null;

  const channelLabel = track.channel || track.artist || 'Ai Music Stream';
  const poster = getTrackThumbnail(track);
  const progressPercent =
    progress.duration > 0
      ? Math.min(100, Math.max(0, (progress.current / progress.duration) * 100))
      : 0;

  const handleMinimize = () => {
    if (onMinimizeToMiniPlayer) {
      onMinimizeToMiniPlayer();
    } else {
      onClose();
    }
  };

  return (
    <div
      className={
        isMini
          ? 'fixed left-3 right-3 sm:left-auto sm:right-5 sm:w-[360px] z-[85] select-none'
          : 'fixed inset-0 z-[95] bg-[#F8F9FA] dark:bg-[#0B0D11] text-[#111318] dark:text-[#F1F3F4] flex flex-col overflow-hidden'
      }
      style={
        isMini
          ? { bottom: 'calc(var(--bottom-dock-offset, 66px) + 8px)' }
          : undefined
      }
    >
      {/* Full Player Top Bar */}
      {!isMini && (
        <header className="liquid-glass-header shrink-0 h-14 px-3 sm:px-5 border-b border-black/[0.08] dark:border-white/[0.08] bg-white/90 dark:bg-[#111318]/90 backdrop-blur-xl flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleMinimize}
            aria-label="Minimize video player"
            title="Minimize"
            className="w-9 h-9 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            <ChevronDown size={20} />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <h1 className="text-sm font-semibold truncate">{track.title}</h1>
            <p className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
              {channelLabel}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close video player"
            title="Close"
            className="w-9 h-9 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            <X size={18} />
          </button>
        </header>
      )}

      {/* Main Layout Container (keeps single StandardVideoPlayer mounted across full <-> mini!) */}
      <div
        className={
          isMini
            ? 'liquid-glass-surface rounded-2xl bg-white/90 dark:bg-[#16181F]/92 backdrop-blur-2xl border border-black/[0.08] dark:border-white/[0.12] shadow-[0_10px_30px_rgba(0,0,0,0.22)] overflow-hidden'
            : 'flex-1 overflow-y-auto'
        }
      >
        <div
          className={
            isMini
              ? 'flex items-center gap-2.5 p-2'
              : 'max-w-4xl mx-auto w-full sm:px-5 sm:py-5 space-y-4 pb-10'
          }
        >
          {/* Persistent Single Video Surface */}
          <div
            onClick={isMini ? onExpandToFullPlayer : undefined}
            className={
              isMini
                ? 'relative w-24 aspect-video rounded-lg overflow-hidden bg-black shrink-0 cursor-pointer'
                : 'relative w-full aspect-video sm:rounded-2xl overflow-hidden bg-black shadow-lg'
            }
          >
            <StandardVideoPlayer
              src={track.youtubeUrl}
              youtubeId={videoId}
              poster={poster}
              title={track.title}
              channelName={channelLabel}
              youtubeApiKey={youtubeApiKey}
              isPlaying={isPlaying}
              isMuted={isMuted}
              volume={volume}
              loop={isLooping}
              controls={!isMini}
              onPlay={() => onSetPlaying?.(true)}
              onPause={() => onSetPlaying?.(false)}
              onEnded={() => {
                if (!isLooping) {
                  onNextTrack?.();
                }
              }}
              onTimeUpdate={(current, duration) => {
                setProgress({ current, duration });
              }}
            />
          </div>

          {/* Mini Player Inline Controls */}
          {isMini && (
            <>
              <button
                type="button"
                onClick={onExpandToFullPlayer}
                className="min-w-0 flex-1 text-left cursor-pointer"
              >
                <p className="text-[13px] font-semibold text-[#111318] dark:text-[#F1F3F4] truncate leading-tight">
                  {track.title}
                </p>
                <p className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] truncate mt-0.5">
                  {channelLabel}
                </p>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="w-8 h-8 rounded-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.12] dark:hover:bg-white/[0.16] text-[#111318] dark:text-white flex items-center justify-center cursor-pointer transition-colors"
                >
                  {isPlaying ? (
                    <Pause size={15} className="fill-current" />
                  ) : (
                    <Play size={15} className="fill-current ml-0.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onExpandToFullPlayer}
                  aria-label="Expand player"
                  title="Expand"
                  className="w-8 h-8 rounded-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.12] dark:hover:bg-white/[0.16] text-[#111318] dark:text-white flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Maximize2 size={14} />
                </button>
                <button
                  type="button"
                  onClick={onDismissMiniPlayer}
                  aria-label="Close mini player"
                  title="Close"
                  className="w-8 h-8 rounded-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.12] dark:hover:bg-white/[0.16] text-[#5F6368] dark:text-[#9AA0A6] flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X size={15} />
                </button>
              </div>
            </>
          )}

          {/* Full Player Clean Info & Simple Controls */}
          {!isMini && (
            <div className="px-4 sm:px-0 space-y-4">
              {/* Title + Time */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-bold leading-snug text-[#111318] dark:text-[#F1F3F4]">
                    {track.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
                    {channelLabel}
                    {track.duration ? ` · ${track.duration}` : ''}
                  </p>
                </div>
                {progress.duration > 0 && (
                  <span className="text-xs font-mono tabular-nums text-[#5F6368] dark:text-[#9AA0A6] shrink-0 pt-1">
                    {formatTime(progress.current)} / {formatTime(progress.duration)}
                  </span>
                )}
              </div>

              {/* Simple Playback & Utility Controls Bar */}
              <div className="liquid-glass-surface rounded-2xl bg-white/85 dark:bg-[#16181F]/90 backdrop-blur-xl border border-black/[0.07] dark:border-white/[0.09] p-3 flex flex-wrap items-center justify-between gap-2">
                {/* Transport */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onPrevTrack}
                    disabled={!onPrevTrack}
                    aria-label="Previous video"
                    title="Previous"
                    className="w-10 h-10 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] flex items-center justify-center cursor-pointer disabled:opacity-40 transition-colors"
                  >
                    <SkipBack size={17} />
                  </button>

                  <button
                    type="button"
                    onClick={onTogglePlay}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    className="h-10 px-5 rounded-full text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    {isPlaying ? (
                      <>
                        <Pause size={15} className="fill-current" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play size={15} className="fill-current" />
                        <span>Play</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onNextTrack}
                    disabled={!onNextTrack}
                    aria-label="Next video"
                    title="Next"
                    className="w-10 h-10 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] flex items-center justify-center cursor-pointer disabled:opacity-40 transition-colors"
                  >
                    <SkipForward size={17} />
                  </button>
                </div>

                {/* Quick Actions */}
                <div className="flex items-center gap-1.5">
                  {onToggleMute && (
                    <button
                      type="button"
                      onClick={onToggleMute}
                      aria-label={isMuted ? 'Unmute' : 'Mute'}
                      title={isMuted ? 'Unmute' : 'Mute'}
                      className="w-9 h-9 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] flex items-center justify-center cursor-pointer transition-colors"
                    >
                      {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsLooping((prev) => !prev)}
                    aria-label="Toggle loop"
                    title={isLooping ? 'Loop On' : 'Loop Off'}
                    className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                      isLooping
                        ? 'text-white'
                        : 'bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14]'
                    }`}
                    style={
                      isLooping
                        ? { backgroundColor: 'var(--accent-primary)' }
                        : undefined
                    }
                  >
                    <Repeat size={15} />
                  </button>

                  {onToggleFavorite && (
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(track)}
                      aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                      title={isFavorite ? 'Favorited' : 'Favorite'}
                      className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                        isFavorite
                          ? 'bg-rose-500/15 text-rose-500'
                          : 'bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14]'
                      }`}
                    >
                      <Heart
                        size={16}
                        className={isFavorite ? 'fill-current' : ''}
                      />
                    </button>
                  )}

                  {onOpenAddToPlaylist && (
                    <button
                      type="button"
                      onClick={() => onOpenAddToPlaylist(track)}
                      aria-label="Add to playlist"
                      title="Save to playlist"
                      className="w-9 h-9 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <ListPlus size={16} />
                    </button>
                  )}

                  {onDownload && (
                    <button
                      type="button"
                      onClick={() => onDownload(track)}
                      aria-label="Download"
                      title="Download"
                      className="w-9 h-9 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Download size={16} />
                    </button>
                  )}
                </div>
              </div>

              {/* Simple Up Next List */}
              {upNext.length > 0 && (
                <section className="space-y-2.5 pt-1">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                    Up Next
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {upNext.map((item) => {
                      const thumb = getTrackThumbnail(item);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onPlayTrack(item)}
                          className="liquid-glass-surface flex items-center gap-3 p-2 rounded-xl bg-white/80 dark:bg-[#16181F]/85 border border-black/[0.06] dark:border-white/[0.08] hover:border-black/15 dark:hover:border-white/20 text-left cursor-pointer transition-colors"
                        >
                          <div className="relative w-24 aspect-video rounded-lg overflow-hidden bg-black shrink-0">
                            {thumb && (
                              <img
                                src={thumb}
                                alt={item.title}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            )}
                            {item.duration && (
                              <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/80 text-[10px] font-mono text-white leading-none">
                                {item.duration}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[13px] font-semibold text-[#111318] dark:text-[#F1F3F4] line-clamp-2 leading-snug">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] truncate mt-0.5">
                              {item.channel || item.artist || 'Ai Music Stream'}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>

        {/* Subtle progress bar along the bottom of Mini Player */}
        {isMini && (
          <div className="h-[2.5px] w-full bg-black/[0.06] dark:bg-white/[0.08]">
            <div
              className="h-full transition-[width] duration-300"
              style={{
                width: `${progressPercent}%`,
                backgroundColor: 'var(--accent-primary)',
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

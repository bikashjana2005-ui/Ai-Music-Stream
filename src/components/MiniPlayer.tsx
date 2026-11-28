import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, SkipForward, SkipBack, Heart, X, Music, Tv } from 'lucide-react';
import { Track } from '../types';
import { decodeHtmlEntities, extractYouTubeId } from '../utils/youtube';

export interface MiniPlayerProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onNextTrack?: () => void;
  onPrevTrack?: () => void;
  onOpenOverlay?: () => void;
  onOpenVideo?: () => void;
  onClose?: () => void;
  playbackTime?: number;
  realDuration?: number;
  isFavorite?: boolean;
  onToggleFavorite?: (track: Track) => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const MiniPlayer: React.FC<MiniPlayerProps> = ({
  currentTrack,
  isPlaying,
  onTogglePlay,
  onNextTrack,
  onPrevTrack,
  onOpenOverlay,
  onOpenVideo,
  onClose,
  playbackTime = 0,
  realDuration = 0,
  isFavorite = false,
  onToggleFavorite
}) => {
  if (!currentTrack) return null;

  const title = decodeHtmlEntities(currentTrack.title || 'Unknown Track');
  const artist = decodeHtmlEntities(currentTrack.artist || currentTrack.channel || 'Artist');
  const videoId = extractYouTubeId(currentTrack.id || (currentTrack as any).youtubeUrl || '');
  const thumb = currentTrack.thumbnail || (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : '');

  const progressPercent = realDuration > 0 ? Math.min(100, Math.max(0, (playbackTime / realDuration) * 100)) : 0;

  return (
    <AnimatePresence>
      <motion.div
        aria-label="Music Mini Player Bar"
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
        className="fixed z-40 bottom-[68px] sm:bottom-[72px] left-0 right-0 max-w-4xl mx-auto px-3 sm:px-6 pointer-events-none select-none"
      >
        <div
          onClick={onOpenOverlay}
          className="pointer-events-auto relative flex items-center justify-between gap-3 px-3 sm:px-4 py-2.5 rounded-[24px] bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)] m3-elevation-3 cursor-pointer group transition-colors overflow-hidden"
        >
          {/* Linear Progress Track */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-[var(--m3-outline-variant)] overflow-hidden">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${progressPercent || 0}%`,
                backgroundColor: 'var(--accent-primary)'
              }}
            />
          </div>

          {/* Left: Artwork & Track Title */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="relative w-11 h-11 rounded-[16px] overflow-hidden bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] shrink-0">
              {thumb ? (
                <img
                  src={thumb}
                  alt={title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[var(--m3-on-surface-variant)]">
                  <Music className="w-5 h-5" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h4 className="text-xs sm:text-sm font-bold text-[var(--m3-on-surface)] truncate leading-tight">
                {title}
              </h4>
              <p className="text-[11px] sm:text-xs text-[var(--m3-on-surface-variant)] truncate mt-0.5">
                {artist}
              </p>
            </div>
          </div>

          {/* Right: Expressive Controls */}
          <div
            className="flex items-center gap-1 sm:gap-1.5 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            {onToggleFavorite && (
              <button
                type="button"
                onClick={() => onToggleFavorite(currentTrack)}
                className={`w-10 h-10 rounded-full flex items-center justify-center m3-expressive-bounce cursor-pointer ${
                  isFavorite
                    ? 'text-[var(--m3-primary)] bg-[var(--m3-primary-container)]/60'
                    : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)]'
                }`}
                title={isFavorite ? 'Remove from liked' : 'Add to liked'}
              >
                <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
              </button>
            )}

            {onPrevTrack && (
              <button
                type="button"
                onClick={onPrevTrack}
                className="hidden sm:flex w-10 h-10 rounded-full items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] m3-expressive-bounce cursor-pointer"
                title="Previous track"
              >
                <SkipBack className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onTogglePlay}
              className="w-11 h-11 rounded-[16px] m3-filled-btn flex items-center justify-center cursor-pointer"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-white" />
              ) : (
                <Play className="w-4 h-4 fill-white ml-0.5" />
              )}
            </button>

            {onNextTrack && (
              <button
                type="button"
                onClick={onNextTrack}
                className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] m3-expressive-bounce cursor-pointer"
                title="Next track"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            )}

            {onOpenVideo && (
              <button
                type="button"
                onClick={onOpenVideo}
                className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--m3-primary)] hover:bg-[var(--m3-primary-container)]/60 m3-expressive-bounce cursor-pointer"
                title="Open Video Player"
              >
                <Tv className="w-4 h-4" />
              </button>
            )}

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] m3-expressive-bounce cursor-pointer"
                title="Close player"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

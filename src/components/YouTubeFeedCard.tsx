import React, { useState, useRef, useEffect } from 'react';
import { Play, MoreVertical, Music, Zap, Volume2 } from 'lucide-react';
import { Track } from '../types';
import { extractYouTubeId, decodeHtmlEntities } from '../utils/youtube';
import { getChannelAvatar, getFallbackChannelAvatar } from '../utils/channelLogos';
import { YouTubeActionBottomSheet } from './YouTubeActionBottomSheet';
import { getNetworkStatus } from '../utils/networkOptimizer';

interface YouTubeFeedCardProps {
  track: Track;
  onPlay: (track: Track) => void;
  onDownload: (track: Track) => void;
  isPlayingCurrent?: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: (track: Track) => void;
  onOpenAddToPlaylist?: (track: Track) => void;
  onOpenMetadata?: (track: Track) => void;
  onOpenChannelDetails?: (channelName: string) => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const YouTubeFeedCard: React.FC<YouTubeFeedCardProps> = ({
  track,
  onPlay,
  onDownload,
  isPlayingCurrent = false,
  isFavorite = false,
  onToggleFavorite,
  onOpenAddToPlaylist,
  onOpenMetadata,
  onOpenChannelDetails,
  onShowToast
}) => {
  const [imgStage, setImgStage] = useState<number>(0);
  const [showMenu, setShowMenu] = useState<boolean>(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const videoId = extractYouTubeId(track.id);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getThumb = () => {
    if (!videoId || videoId.length !== 11) {
      return '';
    }
    const isLowNet = getNetworkStatus().isLowNetwork;
    if (isLowNet) {
      if (imgStage === 0) return `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
      if (imgStage === 1) return `https://i.ytimg.com/vi/${videoId}/0.jpg`;
      if (imgStage === 2) return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
      return '';
    }
    if (imgStage === 0) return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    if (imgStage === 1) return `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
    if (imgStage === 2) return `https://i.ytimg.com/vi/${videoId}/0.jpg`;
    return '';
  };

  const title = decodeHtmlEntities(track.title);
  const rawChannel = decodeHtmlEntities(track.channel);
  const channelParts = rawChannel.split(/[•·|-]/);
  const channelName = channelParts[0]?.trim() || 'YouTube Music';
  const viewsText = track.views || '120K views';
  const timeAgo = track.publishedTime || 'Recent';
  const thumbSrc = getThumb();

  return (
    <article
      className={`m3-sub-card p-2.5 sm:p-3 rounded-[24px] group flex flex-col w-full text-left transition-all ${
        isPlayingCurrent ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/30' : ''
      }`}
    >
      {/* 16:9 Expressive Media Frame */}
      <div
        onClick={() => onPlay(track)}
        className="relative aspect-video w-full rounded-[16px] overflow-hidden bg-[var(--m3-surface-container-highest)] cursor-pointer border border-[var(--m3-outline-variant)] flex items-center justify-center"
      >
        {!thumbSrc ? (
          <div className="w-full h-full bg-[var(--m3-surface-container-highest)] flex flex-col items-center justify-center text-[var(--m3-on-surface-variant)] gap-1.5 p-4 text-center">
            <Music size={28} />
            <span className="text-xs font-semibold line-clamp-1">{channelName}</span>
          </div>
        ) : (
          <img
            src={thumbSrc}
            alt={title}
            referrerPolicy="no-referrer"
            onError={() => setImgStage((prev) => prev + 1)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
            loading="lazy"
            decoding="async"
          />
        )}

        {/* Scrim & Expressive Play Button */}
        <div
          className={`absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex items-center justify-center transition-opacity duration-150 ${
            isPlayingCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          <div
            className="w-12 h-12 rounded-[18px] text-white flex items-center justify-center shadow-xl transition-transform group-hover:scale-105"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            {isPlayingCurrent ? (
              <Volume2 size={20} />
            ) : (
              <Play size={20} className="fill-white ml-0.5" />
            )}
          </div>
        </div>

        {/* Low Network Indicator */}
        {getNetworkStatus().isLowNetwork && (
          <div className="absolute top-2 left-2 bg-black/80 text-emerald-300 text-[10px] font-semibold px-2 py-0.5 rounded-lg flex items-center gap-1">
            <Zap size={10} className="fill-current" />
            <span>Saver</span>
          </div>
        )}

        {/* Duration Timestamp */}
        <div className="absolute bottom-2 right-2 bg-black/85 text-white text-[11px] font-mono font-medium px-1.5 py-0.5 rounded-lg tabular-nums">
          {track.duration || '3:30'}
        </div>
      </div>

      {/* Details Row */}
      <div className="flex items-start gap-2.5 pt-3 pb-0.5 px-0.5">
        <img
          src={getChannelAvatar(channelName)}
          alt={channelName}
          referrerPolicy="no-referrer"
          onError={(e) => {
            (e.target as HTMLImageElement).src = getFallbackChannelAvatar(channelName);
          }}
          className="w-9 h-9 rounded-[14px] object-cover shrink-0 cursor-pointer border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container)] mt-0.5"
          onClick={(e) => {
            if (onOpenChannelDetails) {
              e.stopPropagation();
              onOpenChannelDetails(channelName);
            } else {
              onPlay(track);
            }
          }}
          title={`View ${channelName}`}
        />

        <div className="flex-1 min-w-0 cursor-pointer" onClick={() => onPlay(track)}>
          <h3
            className={`text-sm font-semibold leading-snug line-clamp-2 transition-colors ${
              isPlayingCurrent
                ? 'text-[var(--m3-primary)] font-bold'
                : 'text-[var(--m3-on-surface)] group-hover:text-[var(--m3-primary)]'
            }`}
          >
            {title}
          </h3>

          <div className="text-xs text-[var(--m3-on-surface-variant)] mt-1 flex items-center gap-1.5 flex-wrap tabular-nums">
            <span
              onClick={(e) => {
                if (onOpenChannelDetails) {
                  e.stopPropagation();
                  onOpenChannelDetails(channelName);
                }
              }}
              className="truncate max-w-[150px] hover:text-[var(--m3-on-surface)] font-medium cursor-pointer"
            >
              {channelName}
            </span>
            <span aria-hidden="true">·</span>
            <span>{viewsText}</span>
            <span aria-hidden="true">·</span>
            <span>{timeAgo}</span>
          </div>
        </div>

        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className="w-9 h-9 flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)] rounded-full transition-colors cursor-pointer"
            title="More options"
          >
            <MoreVertical size={17} />
          </button>

          <YouTubeActionBottomSheet
            isOpen={showMenu}
            onClose={() => setShowMenu(false)}
            track={track}
            onPlay={onPlay}
            onDownload={onDownload}
            isFavorite={isFavorite}
            onToggleFavorite={onToggleFavorite}
            onOpenAddToPlaylist={onOpenAddToPlaylist}
            onOpenMetadata={onOpenMetadata}
            onOpenChannelDetails={onOpenChannelDetails}
            onShowToast={onShowToast}
          />
        </div>
      </div>
    </article>
  );
};

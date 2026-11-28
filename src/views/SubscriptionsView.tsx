import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  UserPlus,
  Search,
  ChevronRight,
  ChevronLeft,
  RefreshCw,
  Zap,
  MoreVertical,
  Play,
  Heart,
  Download,
  ListPlus,
  Info,
  Tv,
  CheckCircle2,
  X,
  Volume2,
  ArrowUpDown
} from 'lucide-react';
import { Track, SubscribedChannel } from '../types';
import { DEFAULT_TRACKS } from '../data/fallbackTracks';
import { getChannelAvatar, getFallbackChannelAvatar } from '../utils/channelLogos';
import { extractYouTubeId, decodeHtmlEntities } from '../utils/youtube';

interface SubscriptionsViewProps {
  onPlay: (track: Track) => void;
  onDownload: (track: Track) => void;
  currentTrackId?: string;
  favorites: Track[];
  onToggleFavorite: (track: Track) => void;
  onOpenAddToPlaylist?: (track: Track) => void;
  onOpenMetadata?: (track: Track) => void;
  subscriptions: SubscribedChannel[];
  onOpenSubscriptionsModal: () => void;
  onToggleSubscribe?: (channel: SubscribedChannel) => void;
  selectedChannelFilter: string | null;
  setSelectedChannelFilter: (channelName: string | null) => void;
  onOpenChannelDetails?: (channelName: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onSyncYouTubeSubscriptions?: () => Promise<void>;
  isSyncingSubscriptions?: boolean;
}

export const SubscriptionsView: React.FC<SubscriptionsViewProps> = ({
  onPlay,
  onDownload,
  currentTrackId,
  onToggleFavorite,
  onOpenAddToPlaylist,
  onOpenMetadata,
  subscriptions,
  onOpenSubscriptionsModal,
  selectedChannelFilter,
  setSelectedChannelFilter,
  onOpenChannelDetails,
  onShowToast,
  onSyncYouTubeSubscriptions,
  isSyncingSubscriptions = false
}) => {
  const [channelTracks, setChannelTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [feedSort, setFeedSort] = useState<'recent' | 'popular'>('recent');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [internalSyncing, setInternalSyncing] = useState<boolean>(false);
  const [activeMenuTrackId, setActiveMenuTrackId] = useState<string | null>(null);

  const channelCacheRef = useRef<Map<string, Track[]>>(new Map());
  const avatarScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (activeMenuTrackId && !(e.target as Element)?.closest?.('.sub-kebab-menu-container')) {
        setActiveMenuTrackId(null);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [activeMenuTrackId]);

  const fetchChannelStreams = async (
    channelName?: string | null,
    filterOverride?: 'recent' | 'popular',
    silent: boolean = false
  ) => {
    const activeSort = filterOverride || feedSort;
    const cacheKey = `${channelName || 'ALL_FEEDS'}_${activeSort}`;

    const cached = channelCacheRef.current.get(cacheKey);
    if (cached && cached.length > 0) {
      setChannelTracks(cached);
      silent = true;
    } else {
      const targetStr = channelName || (subscriptions[0]?.name || '');
      if (targetStr) {
        const optimistic = DEFAULT_TRACKS.filter((t) =>
          (t.channel || '').toLowerCase().includes(targetStr.toLowerCase())
        );
        if (optimistic.length > 0) {
          setChannelTracks(optimistic);
          silent = true;
        }
      }
    }

    try {
      if (!silent && (!cached || cached.length === 0)) {
        setLoading(true);
      }
      const payload: Record<string, unknown> = {
        sortBy: activeSort,
        forceFresh: !silent
      };

      if (channelName) {
        payload.channelName = channelName;
      } else {
        const subNames = subscriptions.map((s) => s.name).filter(Boolean);
        payload.channelNames =
          subNames.length > 0
            ? subNames.slice(0, 8)
            : ['Crazy XYZ', 'T-Series', 'Sony Music India', 'Star Jalsha'];
      }

      const response = await fetch('/api/channels/tracks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const data = await response.json();
        if (data && Array.isArray(data.tracks) && data.tracks.length > 0) {
          channelCacheRef.current.set(cacheKey, data.tracks);
          setChannelTracks(data.tracks);
          return;
        }
      }

      if (channelName) {
        const fallback = DEFAULT_TRACKS.filter((t) =>
          (t.channel || '').toLowerCase().includes(channelName.toLowerCase())
        );
        setChannelTracks(fallback.length > 0 ? fallback : DEFAULT_TRACKS);
      } else {
        setChannelTracks(DEFAULT_TRACKS);
      }
    } catch {
      if (channelName) {
        const fallback = DEFAULT_TRACKS.filter((t) =>
          (t.channel || '').toLowerCase().includes(channelName.toLowerCase())
        );
        setChannelTracks(fallback.length > 0 ? fallback : DEFAULT_TRACKS);
      } else {
        setChannelTracks(DEFAULT_TRACKS);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChannelStreams(selectedChannelFilter, feedSort);
  }, [selectedChannelFilter, subscriptions]);

  const handleSelectChannel = (channelName: string | null) => {
    if (selectedChannelFilter === channelName) {
      setSelectedChannelFilter(null);
      fetchChannelStreams(null);
      onShowToast('Showing all subscribed channels', 'info');
    } else {
      setSelectedChannelFilter(channelName);
      fetchChannelStreams(channelName);
      if (channelName) {
        onShowToast(`Filtered by ${channelName}`, 'info');
      }
    }
  };

  const scrollAvatarTray = (dir: 'left' | 'right') => {
    if (avatarScrollRef.current) {
      avatarScrollRef.current.scrollBy({
        left: dir === 'left' ? -280 : 280,
        behavior: 'smooth'
      });
    }
  };

  const filteredTracks = useMemo(() => {
    let result = channelTracks.length > 0 ? channelTracks : DEFAULT_TRACKS;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (t) =>
          (t.title || '').toLowerCase().includes(q) ||
          (t.channel || '').toLowerCase().includes(q)
      );
    }

    return result;
  }, [channelTracks, searchQuery]);

  const activeSubscribedChannel = useMemo(() => {
    if (!selectedChannelFilter) return null;
    return subscriptions.find(
      (s) => s.name.toLowerCase() === selectedChannelFilter.toLowerCase()
    );
  }, [selectedChannelFilter, subscriptions]);

  return (
    <div className="space-y-3 animate-fade-in pb-44 sm:pb-48 w-full px-0 select-none text-[var(--m3-on-surface)]">
      {/* ========================================================================= */}
      {/* SECTION 1: MATERIAL 3 EXPRESSIVE HEADER & SQUIRCLE CHANNEL SHELF          */}
      {/* ========================================================================= */}
      <section className="m3-edge-section border-t-0 px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--m3-on-surface)] leading-tight">
              Subscriptions
            </h1>
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--m3-on-surface-variant)] tabular-nums">
              <span>{subscriptions.length} channels</span>
              <span aria-hidden="true">·</span>
              <span>{filteredTracks.length} uploads ready</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                setInternalSyncing(true);
                try {
                  if (onSyncYouTubeSubscriptions) {
                    await onSyncYouTubeSubscriptions();
                  }
                  await fetchChannelStreams(selectedChannelFilter, feedSort, false);
                  onShowToast('Refreshed channel feed', 'success');
                } catch {
                  onShowToast('Refreshed feed', 'info');
                } finally {
                  setTimeout(() => setInternalSyncing(false), 500);
                }
              }}
              disabled={internalSyncing || isSyncingSubscriptions}
              className="w-11 h-11 rounded-[16px] m3-sub-card m3-expressive-bounce flex items-center justify-center text-[var(--m3-on-surface)] disabled:opacity-50 cursor-pointer"
              title="Refresh Feed"
            >
              <RefreshCw
                size={17}
                className={
                  internalSyncing || isSyncingSubscriptions
                    ? 'animate-spin text-[var(--m3-primary)]'
                    : ''
                }
              />
            </button>

            <button
              type="button"
              onClick={onOpenSubscriptionsModal}
              className="h-11 px-4.5 m3-tonal-btn text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Manage</span>
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

        {/* Expressive Squircle Channel Rail */}
        <div className="relative group/carousel">
          <button
            type="button"
            onClick={() => scrollAvatarTray('left')}
            className="hidden sm:flex absolute left-0 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-[var(--m3-surface-container-highest)] border border-[var(--m3-outline-variant)] text-[var(--m3-on-surface)] items-center justify-center opacity-0 group-hover/carousel:opacity-100 transition-opacity cursor-pointer m3-elevation-1"
            title="Scroll left"
          >
            <ChevronLeft size={16} />
          </button>

          <div
            ref={avatarScrollRef}
            className="flex items-center gap-3 sm:gap-4 overflow-x-auto no-scrollbar scroll-smooth py-1"
          >
            {/* ALL Channels Squircle */}
            <button
              type="button"
              onClick={() => handleSelectChannel(null)}
              className="flex flex-col items-center gap-2 shrink-0 group cursor-pointer m3-expressive-bounce"
              title="All subscribed channels"
            >
              <div
                className={`w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-[20px] flex flex-col items-center justify-center font-display font-extrabold transition-all border-2 ${
                  !selectedChannelFilter
                    ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border-[var(--accent-primary)] scale-[1.03]'
                    : 'bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface)] border-transparent hover:border-[var(--m3-outline)]'
                }`}
              >
                <span className="text-xs tracking-tight leading-none">All</span>
                <span className="text-[10px] font-mono opacity-75 mt-0.5 tabular-nums">
                  {subscriptions.length}
                </span>
              </div>
              <span
                className={`text-[11px] font-semibold truncate max-w-[68px] text-center ${
                  !selectedChannelFilter
                    ? 'text-[var(--m3-primary)] font-bold'
                    : 'text-[var(--m3-on-surface-variant)]'
                }`}
              >
                All
              </span>
            </button>

            {subscriptions.map((ch, idx) => {
              const channelKey = ch?.id || ch?.name || `ch-${idx}`;
              const isSelected =
                selectedChannelFilter &&
                (ch?.name || '').toLowerCase() === selectedChannelFilter.toLowerCase();

              return (
                <button
                  type="button"
                  key={`sub-channel-avatar-${channelKey}-${idx}`}
                  onClick={() => handleSelectChannel(ch.name)}
                  className="flex flex-col items-center gap-2 shrink-0 group cursor-pointer m3-expressive-bounce"
                  title={isSelected ? 'Show all channels' : `Filter by ${ch.name}`}
                >
                  <div
                    className={`w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-[20px] p-0.5 transition-all border-2 ${
                      isSelected
                        ? 'border-[var(--accent-primary)] bg-[var(--m3-primary-container)] scale-[1.03]'
                        : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-lowest)] group-hover:border-[var(--m3-outline)]'
                    }`}
                  >
                    <img
                      src={
                        ch.avatar && !ch.avatar.includes('unsplash')
                          ? ch.avatar
                          : getChannelAvatar(ch.name)
                      }
                      alt={ch.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover rounded-[16px] bg-[var(--m3-surface-container-highest)]"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = getFallbackChannelAvatar(ch.name);
                      }}
                    />
                  </div>

                  <span
                    className={`text-[11px] font-medium truncate max-w-[70px] text-center ${
                      isSelected
                        ? 'text-[var(--m3-primary)] font-bold'
                        : 'text-[var(--m3-on-surface-variant)] group-hover:text-[var(--m3-on-surface)]'
                    }`}
                  >
                    {ch.name}
                  </span>
                </button>
              );
            })}

            {/* Add Channels Squircle */}
            <button
              type="button"
              onClick={onOpenSubscriptionsModal}
              className="flex flex-col items-center gap-2 shrink-0 group cursor-pointer m3-expressive-bounce"
              title="Discover channels"
            >
              <div className="w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-[20px] border-2 border-dashed border-[var(--m3-outline)] bg-[var(--m3-surface-container)] hover:bg-[var(--m3-primary-container)]/50 text-[var(--m3-primary)] flex items-center justify-center transition-colors">
                <UserPlus size={20} />
              </div>
              <span className="text-[11px] font-bold text-[var(--m3-primary)] truncate max-w-[68px] text-center">
                Add
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => scrollAvatarTray('right')}
            className="hidden sm:flex absolute right-0 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-[var(--m3-surface-container-highest)] border border-[var(--m3-outline-variant)] text-[var(--m3-on-surface)] items-center justify-center opacity-0 group-hover/carousel:opacity-100 transition-opacity cursor-pointer m3-elevation-1"
            title="Scroll right"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Selected Channel Focus Strip */}
        {selectedChannelFilter && (
          <div className="p-3.5 rounded-[22px] bg-[var(--m3-primary-container)]/55 border border-[var(--accent-primary)]/30 flex items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={activeSubscribedChannel?.avatar || getChannelAvatar(selectedChannelFilter)}
                alt={selectedChannelFilter}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-[16px] object-cover border border-[var(--accent-primary)]/40 shrink-0"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = getFallbackChannelAvatar(
                    selectedChannelFilter
                  );
                }}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-sm font-bold text-[var(--m3-on-surface)] truncate">
                    {selectedChannelFilter}
                  </span>
                  <CheckCircle2 size={14} className="text-[var(--m3-primary)] shrink-0" />
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
                  <span>{activeSubscribedChannel?.subscribers || 'Subscribed'}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {filteredTracks.length} video{filteredTracks.length !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {onOpenChannelDetails && (
                <button
                  type="button"
                  onClick={() => onOpenChannelDetails(selectedChannelFilter)}
                  className="h-10 px-3.5 text-xs font-bold m3-sub-card text-[var(--m3-on-surface)] rounded-full cursor-pointer whitespace-nowrap"
                >
                  Channel
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSelectChannel(null)}
                className="h-10 px-3.5 text-xs m3-filled-btn flex items-center gap-1 cursor-pointer"
                title="Clear filter"
              >
                <X size={14} />
                <span>Clear</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ========================================================================= */}
      {/* SECTION 2: M3 EXPRESSIVE SEARCH & CONNECTED SEGMENTED FILTER TOOLBAR      */}
      {/* ========================================================================= */}
      <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* M3 Pill Search Field */}
          <div className="relative flex-1 min-w-0">
            <Search
              size={16}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--m3-on-surface-variant)] pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter subscribed uploads"
              className="w-full h-11 pl-11 pr-10 rounded-full bg-[var(--m3-surface-container-high)] border border-transparent focus:border-[var(--accent-primary)] focus:bg-[var(--m3-surface-container-lowest)] dark:focus:bg-[var(--m3-surface-container)] focus:outline-none text-sm font-medium text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-highest)] cursor-pointer"
                title="Clear filter"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* Connected Segmented Controls */}
          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            <div className="m3-segmented-group">
              <button
                type="button"
                onClick={() => handleSelectChannel(null)}
                className={`h-9 px-4 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  !selectedChannelFilter
                    ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                    : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={onOpenSubscriptionsModal}
                className={`h-9 px-3.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  selectedChannelFilter
                    ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                    : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
                }`}
              >
                <Tv size={13} />
                <span className="truncate max-w-[120px]">
                  {selectedChannelFilter || 'Channels'}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                const nextSort = feedSort === 'recent' ? 'popular' : 'recent';
                setFeedSort(nextSort);
                fetchChannelStreams(selectedChannelFilter, nextSort);
                onShowToast(
                  `Sorted by ${nextSort === 'recent' ? 'Latest' : 'Popular'}`,
                  'info'
                );
              }}
              className="h-11 px-4 rounded-full m3-sub-card text-xs font-bold text-[var(--m3-on-surface)] flex items-center gap-1.5 cursor-pointer m3-expressive-bounce whitespace-nowrap shrink-0"
              title="Toggle sort order"
            >
              <ArrowUpDown size={14} className="text-[var(--m3-primary)]" />
              <span>{feedSort === 'recent' ? 'Latest' : 'Popular'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 3: MATERIAL 3 EXPRESSIVE VIDEO FEED GRID                          */}
      {/* ========================================================================= */}
      <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5">
        <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[var(--m3-outline-variant)]">
          <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--m3-on-surface)] tracking-tight truncate">
            {selectedChannelFilter ? `${selectedChannelFilter} Uploads` : 'Latest Uploads'}
          </h2>
          <span className="text-xs font-semibold text-[var(--m3-on-surface-variant)] tabular-nums shrink-0">
            {filteredTracks.length} videos
          </span>
        </div>

        {loading && channelTracks.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div
                key={`sub-skel-${i}`}
                className="m3-sub-card p-3 rounded-[24px] space-y-3 animate-pulse"
              >
                <div className="w-full aspect-video bg-[var(--m3-surface-container-highest)] rounded-[16px]" />
                <div className="flex gap-3">
                  <div className="w-9 h-9 rounded-[12px] bg-[var(--m3-surface-container-highest)] shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-[var(--m3-surface-container-highest)] rounded w-5/6" />
                    <div className="h-3 bg-[var(--m3-surface-container-highest)] rounded w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredTracks.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
            {filteredTracks.map((track, tIdx) => {
              const videoId = extractYouTubeId(track.id);
              const thumb = videoId
                ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
                : track.thumbnail || '';
              const title = decodeHtmlEntities(track.title);
              const channel = decodeHtmlEntities(track.channel);
              const isPlaying = currentTrackId === track.id;
              const isMenuOpen = activeMenuTrackId === track.id;

              return (
                <article
                  key={`sub-grid-card-${track.id || tIdx}-${tIdx}`}
                  className={`m3-sub-card p-2.5 sm:p-3 rounded-[24px] group flex flex-col space-y-3 select-none ${
                    isPlaying
                      ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/30'
                      : ''
                  }`}
                >
                  {/* 16:9 Media Frame */}
                  <div
                    onClick={() => onPlay(track)}
                    className="relative w-full aspect-video rounded-[16px] overflow-hidden bg-[var(--m3-surface-container-highest)] cursor-pointer border border-[var(--m3-outline-variant)]"
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        loading="lazy"
                        onError={(e) => {
                          if (videoId) {
                            (e.target as HTMLImageElement).src = `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
                          }
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface-variant)]">
                        <Tv size={28} />
                      </div>
                    )}

                    {/* Measured Scrim & Expressive Play Control */}
                    <div
                      className={`absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-center justify-center transition-opacity duration-150 ${
                        isPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <div
                        className="w-12 h-12 rounded-[18px] text-white flex items-center justify-center shadow-lg transform group-hover:scale-105 transition-transform"
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                      >
                        {isPlaying ? (
                          <Volume2 size={18} />
                        ) : (
                          <Play size={18} className="fill-white ml-0.5" />
                        )}
                      </div>
                    </div>

                    {/* Duration */}
                    <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/85 text-white text-[11px] font-mono font-medium rounded-lg tabular-nums">
                      {track.duration || '3:45'}
                    </div>

                    {/* Data Saver Indicator */}
                    <div className="absolute bottom-2 left-2 px-1.5 py-0.5 bg-black/80 text-emerald-300 text-[10px] font-semibold rounded-lg flex items-center gap-0.5">
                      <Zap size={10} className="fill-current" />
                      <span>144p</span>
                    </div>
                  </div>

                  {/* Video Info Row */}
                  <div className="flex items-start gap-2.5 px-0.5">
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectChannel(channel);
                      }}
                      className="w-9 h-9 rounded-[13px] shrink-0 overflow-hidden cursor-pointer border border-[var(--m3-outline-variant)] hover:border-[var(--accent-primary)] transition-colors"
                      title={`Filter by ${channel}`}
                    >
                      <img
                        src={getChannelAvatar(channel)}
                        alt={channel}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = getFallbackChannelAvatar(channel);
                        }}
                      />
                    </div>

                    <div onClick={() => onPlay(track)} className="flex-1 min-w-0 cursor-pointer">
                      <h3
                        className={`text-sm font-semibold line-clamp-2 leading-snug transition-colors ${
                          isPlaying
                            ? 'text-[var(--m3-primary)] font-bold'
                            : 'text-[var(--m3-on-surface)] group-hover:text-[var(--m3-primary)]'
                        }`}
                      >
                        {title}
                      </h3>

                      <div className="mt-1 space-y-0.5 text-xs text-[var(--m3-on-surface-variant)]">
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onOpenChannelDetails) {
                              onOpenChannelDetails(channel);
                            } else {
                              handleSelectChannel(channel);
                            }
                          }}
                          className="hover:text-[var(--m3-on-surface)] flex items-center gap-1 cursor-pointer truncate"
                        >
                          <span className="truncate font-medium">{channel}</span>
                          <CheckCircle2 size={12} className="opacity-70 shrink-0" />
                        </div>

                        <div className="flex items-center gap-1.5 text-[11px] tabular-nums">
                          <span>{track.views || '850K views'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{track.publishedTime || '3 days ago'}</span>
                        </div>
                      </div>
                    </div>

                    {/* 3-Dots Expressive Menu */}
                    <div className="relative shrink-0 sub-kebab-menu-container">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMenuTrackId(isMenuOpen ? null : track.id);
                        }}
                        className="w-9 h-9 flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)] rounded-full transition-colors cursor-pointer"
                        title="More options"
                      >
                        <MoreVertical size={16} />
                      </button>

                      {isMenuOpen && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 top-full mt-1 w-52 bg-[var(--m3-surface-container-highest)] rounded-[22px] m3-elevation-3 border border-[var(--m3-outline-variant)] py-1.5 z-40 animate-scale-in"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onPlay(track);
                              setActiveMenuTrackId(null);
                            }}
                            className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] flex items-center gap-2.5 cursor-pointer"
                          >
                            <Play size={15} className="text-[var(--m3-primary)]" />
                            <span>Play video</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              handleSelectChannel(channel);
                              setActiveMenuTrackId(null);
                            }}
                            className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] flex items-center gap-2.5 cursor-pointer"
                          >
                            <Tv size={15} className="text-[var(--m3-primary)]" />
                            <span>Filter this channel</span>
                          </button>

                          {onOpenAddToPlaylist && (
                            <button
                              type="button"
                              onClick={() => {
                                onOpenAddToPlaylist(track);
                                setActiveMenuTrackId(null);
                              }}
                              className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] flex items-center gap-2.5 cursor-pointer"
                            >
                              <ListPlus size={15} className="text-[var(--m3-on-surface-variant)]" />
                              <span>Save to playlist</span>
                            </button>
                          )}

                          {onOpenMetadata && (
                            <button
                              type="button"
                              onClick={() => {
                                onOpenMetadata(track);
                                setActiveMenuTrackId(null);
                              }}
                              className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] flex items-center gap-2.5 cursor-pointer"
                            >
                              <Info size={15} className="text-[var(--m3-on-surface-variant)]" />
                              <span>Video details</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              onDownload(track);
                              setActiveMenuTrackId(null);
                            }}
                            className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] flex items-center gap-2.5 cursor-pointer"
                          >
                            <Download size={15} className="text-emerald-600 dark:text-emerald-400" />
                            <span>Download offline</span>
                          </button>

                          <div className="h-px bg-[var(--m3-outline-variant)] my-1" />

                          <button
                            type="button"
                            onClick={() => {
                              onToggleFavorite(track);
                              setActiveMenuTrackId(null);
                              onShowToast('Updated Liked videos', 'success');
                            }}
                            className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] flex items-center gap-2.5 cursor-pointer"
                          >
                            <Heart size={15} className="text-[var(--m3-primary)]" />
                            <span>Like video</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="m3-sub-card py-14 text-center space-y-3 rounded-[28px] border-dashed border-[var(--m3-outline)] p-6 max-w-lg mx-auto">
            <div className="w-14 h-14 rounded-[20px] bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center mx-auto">
              <Tv size={26} />
            </div>
            <h3 className="font-display text-lg font-bold text-[var(--m3-on-surface)]">
              {selectedChannelFilter
                ? `No uploads found for ${selectedChannelFilter}`
                : 'No subscription uploads yet'}
            </h3>
            <p className="text-xs text-[var(--m3-on-surface-variant)] max-w-sm mx-auto">
              {selectedChannelFilter
                ? 'This channel has no matching uploads for your active filter.'
                : 'Discover and subscribe to channels to see their newest videos here.'}
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              {selectedChannelFilter && (
                <button
                  type="button"
                  onClick={() => handleSelectChannel(null)}
                  className="h-11 px-5 m3-filled-btn text-xs cursor-pointer"
                >
                  Show all channels
                </button>
              )}
              <button
                type="button"
                onClick={onOpenSubscriptionsModal}
                className="h-11 px-5 m3-tonal-btn text-xs cursor-pointer"
              >
                Manage channels
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

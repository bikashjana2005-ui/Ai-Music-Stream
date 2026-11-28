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
  Radio,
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
  favorites,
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

  // In-memory channel stream cache for instant 0ms switching transitions
  const channelCacheRef = useRef<Map<string, Track[]>>(new Map());
  const avatarScrollRef = useRef<HTMLDivElement>(null);

  // Close active kebab menu when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (activeMenuTrackId && !(e.target as Element)?.closest?.('.sub-kebab-menu-container')) {
        setActiveMenuTrackId(null);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [activeMenuTrackId]);

  const [unreadChannels] = useState<Set<string>>(() => {
    return new Set(['Crazy XYZ', 'Star Jalsha', 'Trakin Tech', 'Dangal TV', 'Sony Music India']);
  });

  // Fetch channel specific streams with instant cache lookup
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
    } catch (e) {
      console.warn('Real-time channel videos fetch fallback:', e);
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
      const scrollAmt = dir === 'left' ? -260 : 260;
      avatarScrollRef.current.scrollBy({ left: scrollAmt, behavior: 'smooth' });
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
    <div className="space-y-2.5 animate-fade-in pb-44 sm:pb-48 w-full px-0 select-none text-slate-900 dark:text-zinc-100">
      {/* ========================================================================= */}
      {/* SECTION 1: MATERIAL 3 EXPRESSIVE HEADER & CHANNEL SHELF                   */}
      {/* ========================================================================= */}
      <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
        {/* Header bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-[18px] bg-[var(--m3-primary-container)] text-rose-600 dark:text-rose-300 border border-rose-500/20 flex items-center justify-center shrink-0">
              <Tv size={20} />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white truncate">
                Subscriptions
              </h1>
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-zinc-400">
                <span className="tabular-nums font-semibold text-slate-700 dark:text-zinc-300">
                  {subscriptions.length} channels
                </span>
                <span>·</span>
                <Radio size={12} className="text-emerald-500 shrink-0" />
                <span className="truncate">Live Channel Feed</span>
              </div>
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
                  onShowToast('Refreshed real-time channel videos', 'success');
                } catch {
                  onShowToast('Refreshed feed', 'info');
                } finally {
                  setTimeout(() => setInternalSyncing(false), 600);
                }
              }}
              disabled={internalSyncing || isSyncingSubscriptions}
              className="min-w-[44px] min-h-[44px] rounded-[16px] m3-sub-card m3-expressive-bounce flex items-center justify-center text-slate-700 dark:text-zinc-200 hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-50 cursor-pointer"
              title="Refresh Real-time Channel Feed"
            >
              <RefreshCw
                size={16}
                className={
                  internalSyncing || isSyncingSubscriptions
                    ? 'animate-spin text-rose-500'
                    : ''
                }
              />
            </button>

            <button
              type="button"
              onClick={onOpenSubscriptionsModal}
              className="min-h-[44px] px-4 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-rose-500/25 text-xs font-bold flex items-center gap-1.5 m3-expressive-bounce cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Manage</span>
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

        {/* Inset Bordered Channel Story Carousel Tray */}
        <div className="m3-sub-card rounded-[22px] p-2.5 sm:p-3 relative group/carousel">
          <button
            type="button"
            onClick={() => scrollAvatarTray('left')}
            className="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 dark:bg-zinc-900/95 shadow-md border border-[var(--m3-outline)] text-slate-700 dark:text-zinc-200 items-center justify-center opacity-0 group-hover/carousel:opacity-100 transition-opacity hover:scale-105 cursor-pointer"
            title="Scroll left"
          >
            <ChevronLeft size={16} />
          </button>

          <div
            ref={avatarScrollRef}
            className="flex items-center gap-3 sm:gap-4 overflow-x-auto no-scrollbar scroll-smooth py-0.5 px-1"
          >
            {/* ALL Channels Circle */}
            <button
              type="button"
              onClick={() => handleSelectChannel(null)}
              className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer m3-expressive-bounce"
              title="Show uploads from all subscribed channels"
            >
              <div
                className={`w-13 h-13 sm:w-14 sm:h-14 rounded-full flex items-center justify-center transition-all p-0.5 ${
                  !selectedChannelFilter
                    ? 'bg-gradient-to-tr from-rose-600 via-red-500 to-amber-500 ring-2 ring-rose-500/70 scale-105 shadow-md'
                    : 'bg-slate-200 dark:bg-zinc-800 border border-[var(--m3-outline-variant)]'
                }`}
              >
                <div className="w-full h-full rounded-full bg-slate-900 dark:bg-zinc-950 text-white flex flex-col items-center justify-center font-black text-xs tracking-wider">
                  <span>ALL</span>
                  <span className="text-[9px] font-medium text-zinc-400 tabular-nums">
                    {subscriptions.length}
                  </span>
                </div>
              </div>
              <span
                className={`text-[11px] font-semibold truncate max-w-[68px] text-center ${
                  !selectedChannelFilter
                    ? 'text-rose-600 dark:text-rose-400 font-bold'
                    : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                All
              </span>
            </button>

            {/* Subscribed Channels List */}
            {subscriptions.map((ch, idx) => {
              const channelKey = ch?.id || ch?.name || `ch-${idx}`;
              const isSelected =
                selectedChannelFilter &&
                (ch?.name || '').toLowerCase() === selectedChannelFilter.toLowerCase();
              const hasUnread = ch?.name ? unreadChannels.has(ch.name) : false;

              return (
                <button
                  type="button"
                  key={`sub-channel-avatar-${channelKey}-${idx}`}
                  onClick={() => handleSelectChannel(ch.name)}
                  className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer relative m3-expressive-bounce"
                  title={isSelected ? 'Tap to show all channels' : `Filter by ${ch.name}`}
                >
                  <div
                    className={`w-13 h-13 sm:w-14 sm:h-14 rounded-full p-0.5 transition-all relative ${
                      isSelected
                        ? 'bg-gradient-to-tr from-rose-600 via-red-500 to-amber-500 ring-2 ring-rose-500/70 scale-105 shadow-md'
                        : 'bg-slate-200 dark:bg-zinc-800 border border-[var(--m3-outline-variant)] group-hover:scale-105'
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
                      className="w-full h-full object-cover rounded-full bg-zinc-950"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = getFallbackChannelAvatar(ch.name);
                      }}
                    />

                    {hasUnread && !isSelected && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-blue-500 border-2 border-white dark:border-zinc-900 rounded-full" />
                    )}
                  </div>

                  <span
                    className={`text-[11px] font-medium tracking-tight truncate max-w-[68px] text-center ${
                      isSelected
                        ? 'text-rose-600 dark:text-rose-400 font-bold'
                        : 'text-slate-700 dark:text-zinc-300 group-hover:text-slate-900 dark:group-hover:text-white'
                    }`}
                  >
                    {ch.name}
                  </span>
                </button>
              );
            })}

            {/* Add More Subscriptions Button */}
            <button
              type="button"
              onClick={onOpenSubscriptionsModal}
              className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer m3-expressive-bounce"
              title="Discover & Subscribe to more channels"
            >
              <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-full border-2 border-dashed border-rose-500/50 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center transition-all group-hover:scale-105">
                <UserPlus size={18} />
              </div>
              <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 truncate max-w-[68px] text-center">
                Add
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => scrollAvatarTray('right')}
            className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 dark:bg-zinc-900/95 shadow-md border border-[var(--m3-outline)] text-slate-700 dark:text-zinc-200 items-center justify-center opacity-0 group-hover/carousel:opacity-100 transition-opacity hover:scale-105 cursor-pointer"
            title="Scroll right"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Selected Channel Focus Banner */}
        {selectedChannelFilter && (
          <div className="p-3.5 rounded-[22px] border-[1.5px] border-rose-500/35 bg-[var(--m3-primary-container)]/45 dark:bg-rose-950/30 flex items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={activeSubscribedChannel?.avatar || getChannelAvatar(selectedChannelFilter)}
                alt={selectedChannelFilter}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-full object-cover border-2 border-rose-500 shrink-0"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = getFallbackChannelAvatar(
                    selectedChannelFilter
                  );
                }}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black text-slate-900 dark:text-white truncate">
                    {selectedChannelFilter}
                  </span>
                  <CheckCircle2 size={14} className="text-blue-500 shrink-0" />
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-zinc-300 tabular-nums">
                  <span>{activeSubscribedChannel?.subscribers || 'Subscribed'}</span>
                  <span>·</span>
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
                  className="min-h-[40px] px-3.5 text-xs font-bold m3-sub-card text-slate-800 dark:text-zinc-100 hover:border-rose-500/40 rounded-[14px] cursor-pointer whitespace-nowrap"
                >
                  Channel Page
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSelectChannel(null)}
                className="min-h-[40px] px-3 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-[14px] flex items-center gap-1 m3-expressive-bounce cursor-pointer"
                title="Clear filter and show all feeds"
              >
                <X size={14} />
                <span>Clear</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ========================================================================= */}
      {/* SECTION 2: MATERIAL 3 EXPRESSIVE FEED FILTER & SORT SECTION               */}
      {/* ========================================================================= */}
      <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-3.5 sm:py-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Feed Quick Filter Input */}
          <div className="relative flex-1 min-w-0">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter subscribed uploads..."
              className="w-full h-11 pl-10 pr-9 rounded-[18px] bg-[var(--m3-surface-container-lowest)] dark:bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)] focus:border-rose-500 focus:outline-none text-xs sm:text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                title="Clear filter text"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* M3 Segmented Filter & Sort Controls */}
          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleSelectChannel(null)}
                className={`min-h-[40px] px-4 rounded-[16px] text-xs font-bold transition-all cursor-pointer m3-expressive-bounce whitespace-nowrap ${
                  !selectedChannelFilter
                    ? 'bg-rose-600 text-white shadow-sm border border-rose-500'
                    : 'm3-sub-card text-slate-700 dark:text-zinc-200'
                }`}
              >
                All
              </button>

              <button
                type="button"
                onClick={onOpenSubscriptionsModal}
                className={`min-h-[40px] px-3.5 rounded-[16px] text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 m3-expressive-bounce whitespace-nowrap ${
                  selectedChannelFilter
                    ? 'bg-rose-600 text-white shadow-sm border border-rose-500'
                    : 'm3-sub-card text-slate-700 dark:text-zinc-200'
                }`}
              >
                <Tv size={14} />
                <span className="truncate max-w-[140px]">
                  {selectedChannelFilter ? selectedChannelFilter : 'Channels'}
                </span>
                {selectedChannelFilter && (
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectChannel(null);
                    }}
                    className="p-0.5 hover:bg-white/20 rounded-full"
                    title="Clear channel filter"
                  >
                    <X size={12} />
                  </span>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                const nextSort = feedSort === 'recent' ? 'popular' : 'recent';
                setFeedSort(nextSort);
                fetchChannelStreams(selectedChannelFilter, nextSort);
                onShowToast(
                  `Sorted by: ${nextSort === 'recent' ? 'Latest Uploads' : 'Most Popular'}`,
                  'info'
                );
              }}
              className="min-h-[40px] px-3.5 rounded-[16px] text-xs font-bold m3-sub-card text-slate-700 dark:text-zinc-200 flex items-center gap-1.5 cursor-pointer m3-expressive-bounce whitespace-nowrap shrink-0"
              title="Toggle sort order"
            >
              <ArrowUpDown size={14} className="text-rose-500" />
              <span>{feedSort === 'recent' ? 'Latest' : 'Popular'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 3: MATERIAL 3 EXPRESSIVE SUBSCRIPTION FEED GRID                   */}
      {/* ========================================================================= */}
      <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--m3-outline-variant)]">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white tracking-tight truncate">
              {selectedChannelFilter ? `${selectedChannelFilter} Uploads` : 'Latest From Subscriptions'}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium">
              Tap any card to stream immediately
            </p>
          </div>
          <span className="text-xs font-bold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
            {filteredTracks.length} videos
          </span>
        </div>

        {loading && channelTracks.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3.5 sm:gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div
                key={`sub-skel-${i}`}
                className="m3-sub-card p-3 rounded-[22px] space-y-3 animate-pulse"
              >
                <div className="w-full aspect-video bg-slate-200 dark:bg-zinc-800 rounded-[16px]" />
                <div className="flex gap-3">
                  <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-zinc-800 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-200 dark:bg-zinc-800 rounded w-5/6" />
                    <div className="h-3 bg-slate-200 dark:bg-zinc-800 rounded w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredTracks.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3.5 sm:gap-4">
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
                <div
                  key={`sub-grid-card-${track.id || tIdx}-${tIdx}`}
                  className={`m3-sub-card p-2.5 sm:p-3 rounded-[22px] group flex flex-col space-y-2.5 select-none ${
                    isPlaying ? 'border-rose-500/60 ring-1 ring-rose-500/30' : ''
                  }`}
                >
                  {/* 16:9 Thumbnail Card */}
                  <div
                    onClick={() => onPlay(track)}
                    className="relative w-full aspect-video rounded-[16px] overflow-hidden bg-slate-900 cursor-pointer border border-[var(--m3-outline-variant)]"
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
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-rose-950 to-zinc-900 text-rose-400">
                        <Tv size={28} />
                      </div>
                    )}

                    {/* Play Overlay */}
                    <div
                      className={`absolute inset-0 bg-black/30 backdrop-blur-[2px] flex items-center justify-center transition-opacity duration-150 ${
                        isPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-lg shadow-rose-600/40 transform group-hover:scale-105 transition-transform">
                        <Play size={18} className="fill-white ml-0.5" />
                      </div>
                    </div>

                    {/* Duration Badge Bottom Right */}
                    <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/85 text-white text-[11px] font-mono font-medium rounded-md tabular-nums">
                      {track.duration || '3:45'}
                    </div>

                    {/* 144p Data Saver Badge Bottom Left */}
                    <div className="absolute bottom-2 left-2 px-1.5 py-0.5 bg-emerald-950/85 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold rounded-md flex items-center gap-0.5">
                      <Zap size={10} className="fill-current text-emerald-400" />
                      <span>144p</span>
                    </div>

                    {/* Playing State Badge */}
                    {isPlaying && (
                      <div className="absolute top-2 left-2 px-2 py-0.5 bg-rose-600 text-white text-[10px] font-black rounded-lg flex items-center gap-1 shadow-md border border-white/20">
                        <Volume2 size={12} />
                        <span>PLAYING</span>
                      </div>
                    )}
                  </div>

                  {/* Video Info Row */}
                  <div className="flex items-start gap-2.5 pt-0.5">
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectChannel(channel);
                      }}
                      className="w-9 h-9 rounded-full shrink-0 overflow-hidden cursor-pointer hover:ring-2 hover:ring-rose-500 transition-all border border-[var(--m3-outline-variant)]"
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
                        className={`text-sm font-semibold line-clamp-2 leading-snug group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors ${
                          isPlaying
                            ? 'text-rose-600 dark:text-rose-400 font-bold'
                            : 'text-slate-900 dark:text-zinc-100'
                        }`}
                      >
                        {title}
                      </h3>

                      <div className="mt-1 space-y-0.5 text-xs text-slate-500 dark:text-zinc-400">
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onOpenChannelDetails) {
                              onOpenChannelDetails(channel);
                            } else {
                              handleSelectChannel(channel);
                            }
                          }}
                          className="hover:text-slate-900 dark:hover:text-zinc-100 flex items-center gap-1 cursor-pointer truncate"
                        >
                          <span className="truncate font-medium">{channel}</span>
                          <CheckCircle2 size={12} className="text-zinc-400 shrink-0" />
                        </div>

                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                          <span>{track.views || '850K views'}</span>
                          <span>·</span>
                          <span>{track.publishedTime || '3 days ago'}</span>
                        </div>
                      </div>
                    </div>

                    {/* 3-Dots Action Menu */}
                    <div className="relative shrink-0 sub-kebab-menu-container">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMenuTrackId(isMenuOpen ? null : track.id);
                        }}
                        className="w-9 h-9 flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 rounded-full transition-colors cursor-pointer"
                        title="More options"
                      >
                        <MoreVertical size={16} />
                      </button>

                      {isMenuOpen && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 top-full mt-1 w-52 bg-[var(--m3-surface-container-lowest)] dark:bg-zinc-900 rounded-[20px] shadow-2xl border-[1.5px] border-[var(--m3-outline)] py-1.5 z-40 animate-scale-up"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onPlay(track);
                              setActiveMenuTrackId(null);
                            }}
                            className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center gap-2.5 cursor-pointer"
                          >
                            <Play size={15} className="text-rose-600" />
                            <span>Play Video</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              handleSelectChannel(channel);
                              setActiveMenuTrackId(null);
                            }}
                            className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center gap-2.5 cursor-pointer"
                          >
                            <Tv size={15} className="text-rose-500" />
                            <span>Filter this channel only</span>
                          </button>

                          {onOpenAddToPlaylist && (
                            <button
                              type="button"
                              onClick={() => {
                                onOpenAddToPlaylist(track);
                                setActiveMenuTrackId(null);
                              }}
                              className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center gap-2.5 cursor-pointer"
                            >
                              <ListPlus size={15} className="text-indigo-500" />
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
                              className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center gap-2.5 cursor-pointer"
                            >
                              <Info size={15} className="text-blue-500" />
                              <span>Video details</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              onDownload(track);
                              setActiveMenuTrackId(null);
                            }}
                            className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center gap-2.5 cursor-pointer"
                          >
                            <Download size={15} className="text-emerald-500" />
                            <span>Download (144p Saver)</span>
                          </button>

                          <div className="h-px bg-[var(--m3-outline-variant)] my-1" />

                          <button
                            type="button"
                            onClick={() => {
                              onToggleFavorite(track);
                              setActiveMenuTrackId(null);
                              onShowToast('Added to Liked videos', 'success');
                            }}
                            className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center gap-2.5 cursor-pointer"
                          >
                            <Heart size={15} className="text-rose-500" />
                            <span>Like video</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="m3-sub-card py-14 text-center space-y-3 rounded-[24px] border-dashed border-[var(--m3-outline)] p-6 max-w-lg mx-auto">
            <div className="w-14 h-14 rounded-[18px] bg-[var(--m3-primary-container)] text-rose-600 dark:text-rose-300 flex items-center justify-center mx-auto border border-rose-500/20">
              <Tv size={26} />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {selectedChannelFilter
                ? `No uploads found for "${selectedChannelFilter}"`
                : 'No subscription uploads found'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-sm mx-auto">
              {selectedChannelFilter
                ? 'This channel may not have uploaded recently or matches your active filters.'
                : 'Try discovering and subscribing to more channels from your YouTube account.'}
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              {selectedChannelFilter && (
                <button
                  type="button"
                  onClick={() => handleSelectChannel(null)}
                  className="min-h-[44px] px-4 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-[16px] transition-colors cursor-pointer"
                >
                  Show All Channels
                </button>
              )}
              <button
                type="button"
                onClick={onOpenSubscriptionsModal}
                className="min-h-[44px] px-4 m3-sub-card text-slate-800 dark:text-zinc-200 font-bold text-xs rounded-[16px] cursor-pointer"
              >
                Manage Channels
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

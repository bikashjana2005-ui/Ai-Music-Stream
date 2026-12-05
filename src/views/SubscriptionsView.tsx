import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  RefreshCw,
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
  UserPlus,
  ChevronRight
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
  const [showInlineSearch, setShowInlineSearch] = useState<boolean>(false);
  const [internalSyncing, setInternalSyncing] = useState<boolean>(false);
  const [sheetTrack, setSheetTrack] = useState<Track | null>(null);

  const channelCacheRef = useRef<Map<string, Track[]>>(new Map());
  const avatarScrollRef = useRef<HTMLDivElement>(null);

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

  const handleRefreshFeed = async () => {
    setInternalSyncing(true);
    try {
      if (onSyncYouTubeSubscriptions) {
        await onSyncYouTubeSubscriptions();
      }
      await fetchChannelStreams(selectedChannelFilter, feedSort, false);
      onShowToast('Feed updated', 'success');
    } catch {
      onShowToast('Feed refreshed', 'info');
    } finally {
      setTimeout(() => setInternalSyncing(false), 450);
    }
  };

  useEffect(() => {
    const onPullRefresh = () => {
      void handleRefreshFeed();
    };
    window.addEventListener('aura:pull-refresh', onPullRefresh);
    return () => window.removeEventListener('aura:pull-refresh', onPullRefresh);
  }, [selectedChannelFilter, feedSort, subscriptions]);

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
    <div className="w-full min-h-screen bg-white dark:bg-[#0F0F0F] text-[#0F0F0F] dark:text-[#F1F1F1] pb-36 select-none animate-fade-in">
      {/* ===================================================================== */}
      {/* 1. iPHONE YOUTUBE iOS CIRCULAR CHANNEL AVATAR STRIP + PINNED "ALL"    */}
      {/* ===================================================================== */}
      <section className="w-full border-b border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#0F0F0F]">
        <div className="max-w-7xl mx-auto">
          <div className="relative flex items-center">
            {/* Scrollable Circular Avatars */}
            <div
              ref={avatarScrollRef}
              className="flex-1 flex items-start gap-3.5 overflow-x-auto no-scrollbar scroll-smooth pl-3.5 sm:pl-6 pr-16 py-3"
            >
              {subscriptions.map((ch, idx) => {
                const channelKey = ch?.id || ch?.name || `ch-${idx}`;
                const isSelected =
                  Boolean(selectedChannelFilter) &&
                  (ch?.name || '').toLowerCase() ===
                    (selectedChannelFilter || '').toLowerCase();
                const isDimmed = Boolean(selectedChannelFilter) && !isSelected;

                return (
                  <button
                    key={`yt-ios-avatar-${channelKey}-${idx}`}
                    type="button"
                    onClick={() => handleSelectChannel(ch.name)}
                    className={`w-[60px] shrink-0 flex flex-col items-center gap-1.5 cursor-pointer transition-opacity ${
                      isDimmed ? 'opacity-45 hover:opacity-80' : 'opacity-100'
                    }`}
                    title={isSelected ? 'Show all channels' : ch.name}
                  >
                    <div className="relative">
                      <img
                        src={
                          ch.avatar && !ch.avatar.includes('unsplash')
                            ? ch.avatar
                            : getChannelAvatar(ch.name)
                        }
                        alt={ch.name}
                        referrerPolicy="no-referrer"
                        className={`w-[54px] h-[54px] rounded-full object-cover bg-[#F2F2F2] dark:bg-[#272727] transition-transform active:scale-95 ${
                          isSelected
                            ? 'ring-2 ring-[#0F0F0F] dark:ring-white ring-offset-2 ring-offset-white dark:ring-offset-[#0F0F0F]'
                            : ''
                        }`}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            getFallbackChannelAvatar(ch.name);
                        }}
                      />
                      {/* YouTube iOS Blue New-Upload Indicator Dot on Active Selection */}
                      {isSelected && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#065FD4] dark:bg-[#3EA6FF] ring-2 ring-white dark:ring-[#0F0F0F]" />
                      )}
                    </div>

                    <span
                      className={`text-[11px] leading-tight truncate w-full text-center ${
                        isSelected
                          ? 'font-semibold text-[#0F0F0F] dark:text-[#F1F1F1]'
                          : 'font-normal text-[#606060] dark:text-[#AAAAAA]'
                      }`}
                    >
                      {ch.name}
                    </span>
                  </button>
                );
              })}

              {/* Add Channel Circle */}
              <button
                type="button"
                onClick={onOpenSubscriptionsModal}
                className="w-[60px] shrink-0 flex flex-col items-center gap-1.5 cursor-pointer group"
                title="Discover channels"
              >
                <div className="w-[54px] h-[54px] rounded-full bg-[#F2F2F2] dark:bg-[#272727] flex items-center justify-center text-[#0F0F0F] dark:text-[#F1F1F1] group-active:scale-95 transition-transform">
                  <UserPlus size={20} strokeWidth={1.9} />
                </div>
                <span className="text-[11px] leading-tight text-[#606060] dark:text-[#AAAAAA] truncate w-full text-center">
                  Add
                </span>
              </button>
            </div>

            {/* Pinned Right-Edge YouTube iOS Blue "All" Button */}
            <div className="absolute right-0 top-0 bottom-0 flex items-center pl-6 pr-3.5 sm:pr-6 bg-gradient-to-l from-white via-white/95 to-transparent dark:from-[#0F0F0F] dark:via-[#0F0F0F]/95 dark:to-transparent">
              <button
                type="button"
                onClick={onOpenSubscriptionsModal}
                className="min-h-[44px] px-1.5 text-[14px] font-semibold text-[#065FD4] dark:text-[#3EA6FF] hover:opacity-80 cursor-pointer whitespace-nowrap"
              >
                All
              </button>
            </div>
          </div>

          {/* ================================================================= */}
          {/* 2. YOUTUBE iOS RECTANGULAR FILTER CHIPS STRIP                     */}
          {/* ================================================================= */}
          <div className="px-3.5 sm:px-6 pb-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => {
                setSelectedChannelFilter(null);
                setFeedSort('recent');
                fetchChannelStreams(null, 'recent');
              }}
              className={`h-8 px-3 rounded-[8px] text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                !selectedChannelFilter && feedSort === 'recent'
                  ? 'bg-[#0F0F0F] text-white dark:bg-[#F1F1F1] dark:text-[#0F0F0F]'
                  : 'bg-black/[0.06] dark:bg-white/[0.1] text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-black/[0.1] dark:hover:bg-white/[0.16]'
              }`}
            >
              All
            </button>

            <button
              type="button"
              onClick={() => {
                setFeedSort('recent');
                fetchChannelStreams(selectedChannelFilter, 'recent');
              }}
              className={`h-8 px-3 rounded-[8px] text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedChannelFilter && feedSort === 'recent'
                  ? 'bg-[#0F0F0F] text-white dark:bg-[#F1F1F1] dark:text-[#0F0F0F]'
                  : 'bg-black/[0.06] dark:bg-white/[0.1] text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-black/[0.1] dark:hover:bg-white/[0.16]'
              }`}
            >
              Latest
            </button>

            <button
              type="button"
              onClick={() => {
                setFeedSort('popular');
                fetchChannelStreams(selectedChannelFilter, 'popular');
                onShowToast('Showing popular uploads', 'info');
              }}
              className={`h-8 px-3 rounded-[8px] text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                feedSort === 'popular'
                  ? 'bg-[#0F0F0F] text-white dark:bg-[#F1F1F1] dark:text-[#0F0F0F]'
                  : 'bg-black/[0.06] dark:bg-white/[0.1] text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-black/[0.1] dark:hover:bg-white/[0.16]'
              }`}
            >
              Popular
            </button>

            <button
              type="button"
              onClick={() => setShowInlineSearch((s) => !s)}
              className={`h-8 px-3 rounded-[8px] text-[13px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                showInlineSearch || searchQuery
                  ? 'bg-[#0F0F0F] text-white dark:bg-[#F1F1F1] dark:text-[#0F0F0F]'
                  : 'bg-black/[0.06] dark:bg-white/[0.1] text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-black/[0.1] dark:hover:bg-white/[0.16]'
              }`}
            >
              <Search size={13} />
              <span>Filter</span>
            </button>

            <button
              type="button"
              onClick={handleRefreshFeed}
              disabled={internalSyncing || isSyncingSubscriptions}
              className="h-8 px-3 rounded-[8px] text-[13px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors bg-black/[0.06] dark:bg-white/[0.1] text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-black/[0.1] dark:hover:bg-white/[0.16] disabled:opacity-55"
              title="Refresh subscriptions feed"
            >
              <RefreshCw
                size={13}
                className={
                  internalSyncing || isSyncingSubscriptions ? 'animate-spin' : ''
                }
              />
              <span>Refresh</span>
            </button>
          </div>

          {/* Collapsible iOS Inline Search Field */}
          {showInlineSearch && (
            <div className="px-3.5 sm:px-6 pb-3 animate-fade-in">
              <div className="relative max-w-md">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#606060] dark:text-[#AAAAAA] pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search subscribed videos..."
                  className="w-full h-9 pl-9 pr-9 rounded-full bg-[#F2F2F2] dark:bg-[#272727] text-[13px] text-[#0F0F0F] dark:text-[#F1F1F1] placeholder:text-[#606060] dark:placeholder:text-[#AAAAAA] focus:outline-none focus:ring-1 focus:ring-[#065FD4] dark:focus:ring-[#3EA6FF]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-[#606060] dark:text-[#AAAAAA] cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Selected Channel Inline Strip (YouTube iOS style) */}
          {selectedChannelFilter && (
            <div className="px-3.5 sm:px-6 pb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={
                    activeSubscribedChannel?.avatar ||
                    getChannelAvatar(selectedChannelFilter)
                  }
                  alt={selectedChannelFilter}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover shrink-0"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      getFallbackChannelAvatar(selectedChannelFilter);
                  }}
                />
                <span className="text-[13px] font-semibold text-[#0F0F0F] dark:text-[#F1F1F1] truncate">
                  {selectedChannelFilter}
                </span>
                <span className="text-[12px] text-[#606060] dark:text-[#AAAAAA] tabular-nums shrink-0">
                  · {filteredTracks.length}
                </span>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {onOpenChannelDetails && (
                  <button
                    type="button"
                    onClick={() => onOpenChannelDetails(selectedChannelFilter)}
                    className="text-[13px] font-semibold text-[#065FD4] dark:text-[#3EA6FF] inline-flex items-center gap-0.5 cursor-pointer hover:opacity-80"
                  >
                    <span>View channel</span>
                    <ChevronRight size={14} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleSelectChannel(null)}
                  className="w-7 h-7 rounded-full bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center text-[#0F0F0F] dark:text-[#F1F1F1] cursor-pointer"
                  aria-label="Clear channel filter"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 3. iPHONE YOUTUBE iOS FEED (Full-Bleed Mobile -> Responsive Grid)     */}
      {/* ===================================================================== */}
      <section className="max-w-7xl mx-auto sm:px-6 lg:px-8 pt-0 sm:pt-5">
        {loading && channelTracks.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:gap-x-4 gap-y-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={`yt-skel-${i}`} className="animate-pulse space-y-3">
                <div className="w-full aspect-video bg-[#E5E5E5] dark:bg-[#272727] sm:rounded-[12px]" />
                <div className="px-3 sm:px-0 flex gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#E5E5E5] dark:bg-[#272727] shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-[#E5E5E5] dark:bg-[#272727] rounded w-11/12" />
                    <div className="h-3 bg-[#E5E5E5] dark:bg-[#272727] rounded w-2/3" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredTracks.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:gap-x-4 gap-y-6 sm:gap-y-7">
            {filteredTracks.map((track, tIdx) => {
              const videoId = extractYouTubeId(track.id);
              const thumb = videoId
                ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
                : track.thumbnail || '';
              const title = decodeHtmlEntities(track.title);
              const channel = decodeHtmlEntities(track.channel);
              const isPlaying = currentTrackId === track.id;

              return (
                <article
                  key={`yt-ios-video-${track.id || tIdx}-${tIdx}`}
                  className="group flex flex-col"
                >
                  {/* Full-Bleed Mobile / Rounded-12 Desktop 16:9 Thumbnail */}
                  <div
                    onClick={() => onPlay(track)}
                    className="relative w-full aspect-video sm:rounded-[12px] overflow-hidden bg-[#181818] cursor-pointer"
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover sm:group-hover:scale-[1.02] transition-transform duration-200"
                        loading="lazy"
                        onError={(e) => {
                          if (videoId) {
                            (e.target as HTMLImageElement).src = `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
                          }
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[#202020] text-[#AAAAAA]">
                        <Tv size={28} />
                      </div>
                    )}

                    {/* Playing indicator overlay */}
                    {isPlaying && (
                      <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                        <div className="w-11 h-11 rounded-full bg-black/75 backdrop-blur-md text-white flex items-center justify-center">
                          <Volume2 size={18} />
                        </div>
                      </div>
                    )}

                    {/* YouTube iOS Crisp Bottom-Right Timestamp */}
                    <span className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/80 text-white text-[12px] font-medium rounded-[4px] leading-none tabular-nums">
                      {track.duration || '3:45'}
                    </span>

                    {/* Thin Red Active Progress Hairline on Playing Video */}
                    {isPlaying && (
                      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/30">
                        <div className="h-full w-1/3 bg-[#FF0000]" />
                      </div>
                    )}
                  </div>

                  {/* Classic YouTube iOS 3-Part Video Row */}
                  <div className="px-3 sm:px-0 pt-3 flex items-start gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onOpenChannelDetails) {
                          onOpenChannelDetails(channel);
                        } else {
                          handleSelectChannel(channel);
                        }
                      }}
                      className="w-9 h-9 rounded-full overflow-hidden shrink-0 cursor-pointer bg-[#F2F2F2] dark:bg-[#272727] mt-0.5"
                      title={channel}
                    >
                      <img
                        src={getChannelAvatar(channel)}
                        alt={channel}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            getFallbackChannelAvatar(channel);
                        }}
                      />
                    </button>

                    <div
                      onClick={() => onPlay(track)}
                      className="flex-1 min-w-0 cursor-pointer"
                    >
                      <h3 className="text-[15px] font-medium text-[#0F0F0F] dark:text-[#F1F1F1] leading-[1.3] line-clamp-2">
                        {title}
                      </h3>
                      <p className="mt-1 text-[12px] text-[#606060] dark:text-[#AAAAAA] leading-snug line-clamp-2 tabular-nums">
                        <span>{channel}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{track.views || '850K views'}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{track.publishedTime || '3 days ago'}</span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSheetTrack(track);
                      }}
                      className="w-8 h-8 -mr-1.5 rounded-full flex items-center justify-center text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-black/[0.06] dark:hover:bg-white/[0.1] shrink-0 cursor-pointer"
                      aria-label="More options"
                      title="More options"
                    >
                      <MoreVertical size={18} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mx-4 sm:mx-0 my-12 py-12 px-6 text-center space-y-3 rounded-[16px] bg-[#F8F8F8] dark:bg-[#181818] max-w-md sm:mx-auto">
            <Tv size={28} className="mx-auto text-[#606060] dark:text-[#AAAAAA]" />
            <h3 className="text-[16px] font-semibold text-[#0F0F0F] dark:text-[#F1F1F1]">
              {selectedChannelFilter
                ? `No uploads from ${selectedChannelFilter}`
                : 'No videos found'}
            </h3>
            <p className="text-[13px] text-[#606060] dark:text-[#AAAAAA]">
              {selectedChannelFilter
                ? 'Try clearing your filter or switching to another subscribed channel.'
                : 'Subscribe to channels to see their latest uploads here.'}
            </p>
            <div className="flex items-center justify-center gap-2.5 pt-2">
              {selectedChannelFilter && (
                <button
                  type="button"
                  onClick={() => handleSelectChannel(null)}
                  className="min-h-[40px] px-4 rounded-full bg-[#0F0F0F] text-white dark:bg-[#F1F1F1] dark:text-[#0F0F0F] text-[13px] font-semibold cursor-pointer"
                >
                  Show all
                </button>
              )}
              <button
                type="button"
                onClick={onOpenSubscriptionsModal}
                className="min-h-[40px] px-4 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-[#0F0F0F] dark:text-[#F1F1F1] text-[13px] font-semibold cursor-pointer"
              >
                Manage channels
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* 4. iPHONE YOUTUBE iOS BOTTOM ACTION SHEET (3-Dot Menu)                */}
      {/* ===================================================================== */}
      {sheetTrack && (
        <div
          onClick={() => setSheetTrack(null)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm bg-white dark:bg-[#212121] text-[#0F0F0F] dark:text-[#F1F1F1] rounded-t-[20px] sm:rounded-[18px] shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom,12px)]"
          >
            {/* iOS Grab Handle */}
            <div className="flex justify-center pt-2.5 pb-1.5 sm:hidden">
              <span className="w-9 h-1 rounded-full bg-black/20 dark:bg-white/25" />
            </div>

            {/* Compact Track Header */}
            <div className="px-4 py-2.5 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[14px] font-semibold truncate">
                  {decodeHtmlEntities(sheetTrack.title)}
                </p>
                <p className="text-[12px] text-[#606060] dark:text-[#AAAAAA] truncate">
                  {decodeHtmlEntities(sheetTrack.channel)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSheetTrack(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#606060] dark:text-[#AAAAAA] hover:bg-black/[0.06] dark:hover:bg-white/[0.1] shrink-0 cursor-pointer"
                aria-label="Close menu"
              >
                <X size={18} />
              </button>
            </div>

            {/* Action Rows */}
            <div className="py-1.5">
              <button
                type="button"
                onClick={() => {
                  onPlay(sheetTrack);
                  setSheetTrack(null);
                }}
                className="w-full min-h-[48px] px-4 flex items-center gap-4 text-[15px] font-normal hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer text-left"
              >
                <Play size={20} strokeWidth={1.8} />
                <span>Play video</span>
              </button>

              {onOpenAddToPlaylist && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenAddToPlaylist(sheetTrack);
                    setSheetTrack(null);
                  }}
                  className="w-full min-h-[48px] px-4 flex items-center gap-4 text-[15px] font-normal hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer text-left"
                >
                  <ListPlus size={20} strokeWidth={1.8} />
                  <span>Save to playlist</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onDownload(sheetTrack);
                  setSheetTrack(null);
                }}
                className="w-full min-h-[48px] px-4 flex items-center gap-4 text-[15px] font-normal hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer text-left"
              >
                <Download size={20} strokeWidth={1.8} />
                <span>Download video</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onToggleFavorite(sheetTrack);
                  setSheetTrack(null);
                  onShowToast('Updated Liked videos', 'success');
                }}
                className="w-full min-h-[48px] px-4 flex items-center gap-4 text-[15px] font-normal hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer text-left"
              >
                <Heart size={20} strokeWidth={1.8} />
                <span>Like video</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const ch = decodeHtmlEntities(sheetTrack.channel);
                  handleSelectChannel(ch);
                  setSheetTrack(null);
                }}
                className="w-full min-h-[48px] px-4 flex items-center gap-4 text-[15px] font-normal hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer text-left"
              >
                <CheckCircle2 size={20} strokeWidth={1.8} />
                <span>Filter by this channel</span>
              </button>

              {onOpenMetadata && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenMetadata(sheetTrack);
                    setSheetTrack(null);
                  }}
                  className="w-full min-h-[48px] px-4 flex items-center gap-4 text-[15px] font-normal hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer text-left"
                >
                  <Info size={20} strokeWidth={1.8} />
                  <span>Video details</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

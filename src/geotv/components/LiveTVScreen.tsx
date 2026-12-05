import {
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  Clock,
  Crown,
  LayoutGrid,
  List,
  PictureInPicture2,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Tv,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_GENRES,
  ALL_LANGUAGES,
  HERO_SLIDES,
  formatMinutes12h,
  formatMinutes24h,
  getChannelScheduleForDay,
  getCurrentMinutesOfDay,
  getCurrentProgramForChannel,
  getDayLabel,
} from '../data/channels';
import type {
  Channel,
  ChannelTier,
  Genre,
  Language,
  ProgramSlot,
  QualityOption,
  RealtimeEpgStatus,
  StreamMode,
  StreamStats,
} from '../types/tv';
import { useAiSearchSuggestions } from '../hooks/useAiSearchSuggestions';
import { useAmbientPalette } from '../utils/ambientColor';
import { AiSearchSuggestions } from './AiSearchSuggestions';
import { ChannelLogoTile } from './ChannelLogoTile';
import { LivePlayer } from './LivePlayer';

interface LiveTVScreenProps {
  channels: Channel[];
  epgStatus: RealtimeEpgStatus;
  epgVersion: number;
  activeChannel: Channel;
  activeProgram: ProgramSlot;
  hasActivePlayback: boolean;
  isLive: boolean;
  isPlaying: boolean;
  isMuted: boolean;
  force144pLock: boolean;
  selectedQuality: QualityOption;
  streamMode: StreamMode;
  audioLanguage: Language;
  lowEndMode: boolean;
  customStreamUrl?: string;
  initialGenreFilter: Genre | null;
  initialLanguageFilter?: Language | null;
  isInWatchlist: (title: string) => boolean;
  onRefreshEpg: () => void;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onUnmuteExplicit: () => void;
  onGoLive: () => void;
  onChangeQuality: (q: QualityOption) => void;
  onToggleForce144p: (val: boolean) => void;
  onChangeStreamMode: (mode: StreamMode) => void;
  onChangeAudioLanguage: (lang: Language) => void;
  onSelectChannel: (ch: Channel) => void;
  onSelectProgramSlot: (
    ch: Channel,
    slot: ProgramSlot,
    isLiveSlot: boolean
  ) => void;
  onToggleWatchlist: (ch: Channel, slot: ProgramSlot) => void;
  onSaveCustomStream: (channelId: string, url: string) => void;
  onEnterMiniPlayer?: () => void;
  onClosePlayer: () => void;
  onStatsUpdate?: (stats: StreamStats) => void;
}

const CATCHUP_DAYS = [0, -1, -2, -3, -4, -5, -6, -7];
const PX_PER_MINUTE = 3.8;
const ROW_HEIGHT = 86;
const VERTICAL_OVERSCAN = 4;
const DECK_PAGE_SIZE = 24;

function formatCompactTimeRange(startMin: number, endMin: number): string {
  const fmt = (mins: number) => {
    const clamped = ((mins % 1440) + 1440) % 1440;
    const h24 = Math.floor(clamped / 60);
    const m = clamped % 60;
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    const suffix = h24 >= 12 ? 'PM' : 'AM';
    return { text: `${h12}:${String(m).padStart(2, '0')}`, suffix };
  };
  const s = fmt(startMin);
  const e = fmt(endMin);
  if (s.suffix === e.suffix) {
    return `${s.text}–${e.text} ${e.suffix}`;
  }
  return `${s.text} ${s.suffix}–${e.text} ${e.suffix}`;
}

export const LiveTVScreen: React.FC<LiveTVScreenProps> = ({
  channels,
  epgStatus,
  epgVersion,
  activeChannel,
  activeProgram,
  hasActivePlayback,
  isLive,
  isPlaying,
  isMuted,
  force144pLock,
  selectedQuality,
  streamMode,
  audioLanguage,
  lowEndMode,
  customStreamUrl,
  initialGenreFilter,
  initialLanguageFilter,
  isInWatchlist,
  onRefreshEpg,
  onTogglePlay,
  onToggleMute,
  onUnmuteExplicit,
  onGoLive,
  onChangeQuality,
  onToggleForce144p,
  onChangeStreamMode,
  onChangeAudioLanguage,
  onSelectChannel,
  onSelectProgramSlot,
  onToggleWatchlist,
  onSaveCustomStream,
  onEnterMiniPlayer,
  onClosePlayer,
  onStatsUpdate,
}) => {
  const [viewMode, setViewMode] = useState<'epg' | 'deck'>('epg');
  const [watchSideTab, setWatchSideTab] = useState<'channels' | 'schedule'>('channels');
  const [showProgramDesc, setShowProgramDesc] = useState(false);
  const [ambientEnabled, setAmbientEnabled] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem('geotv_ambient_mode');
      return stored === null ? true : stored === '1';
    } catch {
      return true;
    }
  });
  const [dayOffset, setDayOffset] = useState<number>(0);
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [heroIdx, setHeroIdx] = useState(0);
  const [selectedLanguages, setSelectedLanguages] = useState<Language[]>(
    initialLanguageFilter ? [initialLanguageFilter] : []
  );
  const [selectedGenres, setSelectedGenres] = useState<Genre[]>(
    initialGenreFilter ? [initialGenreFilter] : []
  );
  const [tierFilter, setTierFilter] = useState<'all' | ChannelTier>('all');
  const [directOnly, setDirectOnly] = useState(false);
  const [epgSearch, setEpgSearch] = useState('');
  const {
    suggestions: aiSuggestions,
    loading: aiSuggestLoading,
    error: aiSuggestError,
    triggerNow: triggerAiSuggest,
  } = useAiSearchSuggestions({
    query: epgSearch,
    scope: 'channels',
    channels,
  });
  const [deckCount, setDeckCount] = useState(DECK_PAGE_SIZE);
  const [nowMinutes, setNowMinutes] = useState<number>(
    getCurrentMinutesOfDay()
  );
  const [inspectSlot, setInspectSlot] = useState<{
    channel: Channel;
    slot: ProgramSlot;
    isUpcoming: boolean;
  } | null>(null);

  // Dual-axis virtualization windows (horizontal minutes + vertical channel rows)
  const [windowStartMin, setWindowStartMin] = useState<number>(() =>
    Math.max(0, getCurrentMinutesOfDay() - 180)
  );
  const [windowEndMin, setWindowEndMin] = useState<number>(() =>
    Math.min(1440, getCurrentMinutesOfDay() + 360)
  );
  const [vScrollTop, setVScrollTop] = useState<number>(0);
  const [vViewportHeight, setVViewportHeight] = useState<number>(540);

  const verticalScrollRef = useRef<HTMLDivElement | null>(null);
  const timelineScrollRef = useRef<HTMLDivElement | null>(null);
  const hScrollRafRef = useRef<number>(0);
  const vScrollRafRef = useRef<number>(0);

  useEffect(() => {
    if (initialGenreFilter) {
      setSelectedGenres([initialGenreFilter]);
    }
  }, [initialGenreFilter]);

  useEffect(() => {
    if (initialLanguageFilter) {
      setSelectedLanguages([initialLanguageFilter]);
    }
  }, [initialLanguageFilter]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMinutes(getCurrentMinutesOfDay());
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (lowEndMode || hasActivePlayback) return;
    const timer = window.setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % Math.max(1, HERO_SLIDES.length));
    }, 8000);
    return () => window.clearInterval(timer);
  }, [lowEndMode, hasActivePlayback]);

  useEffect(() => {
    if (hasActivePlayback) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [hasActivePlayback, activeChannel.id]);

  useEffect(() => {
    const el = verticalScrollRef.current;
    if (!el) return;
    setVViewportHeight(el.clientHeight || 540);
    const onResize = () => setVViewportHeight(el.clientHeight || 540);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [viewMode]);

  const syncVisibleHorizontalWindow = useCallback(() => {
    const el = timelineScrollRef.current;
    if (!el) return;
    const leftMin = Math.floor(el.scrollLeft / PX_PER_MINUTE);
    const widthMin = Math.ceil(el.clientWidth / PX_PER_MINUTE);
    const nextStart = Math.max(0, leftMin - 180);
    const nextEnd = Math.min(1440, leftMin + widthMin + 240);
    const qStart = Math.floor(nextStart / 60) * 60;
    const qEnd = Math.min(1440, Math.ceil(nextEnd / 60) * 60);
    setWindowStartMin((prev) => (prev === qStart ? prev : qStart));
    setWindowEndMin((prev) => (prev === qEnd ? prev : qEnd));
  }, []);

  const handleTimelineScroll = () => {
    if (hScrollRafRef.current) return;
    hScrollRafRef.current = requestAnimationFrame(() => {
      hScrollRafRef.current = 0;
      syncVisibleHorizontalWindow();
    });
  };

  const handleVerticalScroll = () => {
    if (vScrollRafRef.current) return;
    vScrollRafRef.current = requestAnimationFrame(() => {
      vScrollRafRef.current = 0;
      const el = verticalScrollRef.current;
      if (el) {
        setVScrollTop(el.scrollTop);
      }
    });
  };

  useEffect(() => {
    return () => {
      if (hScrollRafRef.current) cancelAnimationFrame(hScrollRafRef.current);
      if (vScrollRafRef.current) cancelAnimationFrame(vScrollRafRef.current);
    };
  }, []);

  const scrollToNow = () => {
    const el = timelineScrollRef.current;
    if (!el) return;
    const targetX = Math.max(0, (nowMinutes - 45) * PX_PER_MINUTE);
    el.scrollTo({ left: targetX, behavior: lowEndMode ? 'auto' : 'smooth' });
    syncVisibleHorizontalWindow();
  };

  useEffect(() => {
    if (viewMode !== 'epg') return;
    const el = timelineScrollRef.current;
    if (!el) return;
    const targetX =
      dayOffset === 0
        ? Math.max(0, (nowMinutes - 40) * PX_PER_MINUTE)
        : 18 * 60 * PX_PER_MINUTE;
    el.scrollTo({ left: targetX, behavior: 'auto' });
    syncVisibleHorizontalWindow();
  }, [dayOffset, viewMode, syncVisibleHorizontalWindow]);

  const filteredChannels = useMemo(() => {
    const q = epgSearch.trim().toLowerCase();
    return channels.filter((ch) => {
      if (tierFilter !== 'all' && ch.tier !== tierFilter) return false;
      if (directOnly && !ch.hasDirectStream) return false;
      if (
        selectedLanguages.length > 0 &&
        !selectedLanguages.includes(ch.language)
      ) {
        return false;
      }
      if (selectedGenres.length > 0 && !selectedGenres.includes(ch.genre)) {
        return false;
      }
      if (
        q &&
        !ch.name.toLowerCase().includes(q) &&
        !ch.language.toLowerCase().includes(q) &&
        !ch.genre.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    channels,
    selectedLanguages,
    selectedGenres,
    tierFilter,
    directOnly,
    epgSearch,
  ]);

  useEffect(() => {
    setDeckCount(DECK_PAGE_SIZE);
    if (verticalScrollRef.current) {
      verticalScrollRef.current.scrollTop = 0;
      setVScrollTop(0);
    }
  }, [selectedLanguages, selectedGenres, tierFilter, directOnly, epgSearch]);

  // Google TV Featured Hero Slides backed by real live EPG channels
  const heroItems = useMemo(() => {
    return HERO_SLIDES.slice(0, 4).map((slide) => {
      const ch = channels.find((c) => c.id === slide.channelId) || channels[0];
      const slot = getCurrentProgramForChannel(ch);
      const elapsed = Math.max(0, nowMinutes - slot.startMinutes);
      const safeDur = Math.max(1, slot.durationMinutes);
      const progressPct = Math.min(100, Math.max(5, (elapsed / safeDur) * 100));
      const minsLeft = Math.max(1, Math.round(safeDur - elapsed));
      return { slide, channel: ch, slot, progressPct, minsLeft };
    });
  }, [channels, nowMinutes, epgVersion]);

  const activeHero = heroItems[heroIdx % Math.max(1, heroItems.length)] || heroItems[0];

  // JioTV Quick-Zap Channel Rail (prioritizes channels with official logos)
  const quickZapChannels = useMemo(() => {
    const withLogos = filteredChannels.filter((c) => Boolean(c.logoUrl));
    const source = withLogos.length >= 8 ? withLogos : filteredChannels;
    return source.slice(0, 18);
  }, [filteredChannels]);

  // Adjacent Live Zap list for Watch Screen
  const theaterZapList = useMemo(() => {
    return filteredChannels.slice(0, 24).map((ch) => {
      const slot = getCurrentProgramForChannel(ch);
      const remaining = Math.max(
        1,
        slot.startMinutes + slot.durationMinutes - nowMinutes
      );
      return { ch, slot, remaining };
    });
  }, [filteredChannels, nowMinutes, epgVersion]);

  // Active channel's today schedule for the dedicated Watch Screen
  const activeChannelTodaySlots = useMemo(() => {
    const all = getChannelScheduleForDay(activeChannel, 0);
    const currentIdx = all.findIndex(
      (s) => nowMinutes >= s.startMinutes && nowMinutes < s.startMinutes + s.durationMinutes
    );
    const start = Math.max(0, currentIdx >= 0 ? currentIdx - 2 : 0);
    return all.slice(start, start + 14);
  }, [activeChannel, nowMinutes, epgVersion]);

  // Virtualized EPG vertical slice
  const totalRows = filteredChannels.length;
  const startRowIdx = Math.max(
    0,
    Math.floor(vScrollTop / ROW_HEIGHT) - VERTICAL_OVERSCAN
  );
  const visibleCount =
    Math.ceil(vViewportHeight / ROW_HEIGHT) + VERTICAL_OVERSCAN * 2;
  const endRowIdx = Math.min(totalRows, startRowIdx + visibleCount);
  const visibleChannels = useMemo(
    () => filteredChannels.slice(startRowIdx, endRowIdx),
    [filteredChannels, startRowIdx, endRowIdx]
  );
  const topSpacerH = startRowIdx * ROW_HEIGHT;
  const bottomSpacerH = Math.max(0, (totalRows - endRowIdx) * ROW_HEIGHT);

  const deckItems = useMemo(
    () => filteredChannels.slice(0, deckCount),
    [filteredChannels, deckCount]
  );

  const activeFilterCount =
    selectedLanguages.length + selectedGenres.length + (directOnly ? 1 : 0);
  const activeDayMeta = getDayLabel(activeProgram.dayOffset);
  const selectedDayMeta = getDayLabel(dayOffset);
  const saved = isInWatchlist(activeProgram.title);

  const activeProgressPct = useMemo(() => {
    if (!isLive) return 100;
    const elapsed = Math.max(0, nowMinutes - activeProgram.startMinutes);
    return Math.min(
      100,
      Math.max(4, (elapsed / Math.max(1, activeProgram.durationMinutes)) * 100)
    );
  }, [isLive, nowMinutes, activeProgram]);

  const ambientPalette = useAmbientPalette({
    imageUrls: [
      activeProgram.thumbnail,
      activeChannel.posterImage,
      activeChannel.logoUrl,
    ],
    fallbackPrimary: activeChannel.accentFrom,
    fallbackSecondary: activeChannel.accentTo,
    enabled: hasActivePlayback && ambientEnabled,
  });

  const handleToggleAmbient = useCallback(() => {
    setAmbientEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('geotv_ambient_mode', next ? '1' : '0');
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  }, []);

  const toggleLanguage = (lang: Language) => {
    setSelectedLanguages((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]
    );
  };

  const toggleGenre = (genre: Genre) => {
    setSelectedGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const hourMarks = useMemo(() => Array.from({ length: 24 }, (_, i) => i), []);

  void epgVersion;

  // =========================================================================
  // DEDICATED NEXT-SCREEN LIVE TV WATCH VIEW (when a channel is playing)
  // =========================================================================
  if (hasActivePlayback) {
    const ambientThumbnailUrl =
      activeProgram.thumbnail || activeChannel.posterImage;

    return (
      <div className="relative min-h-screen overflow-x-clip bg-[#F8F9FA] dark:bg-[#0B0D11] text-[#111318] dark:text-[#F1F3F4] pb-32 animate-fade-in">
        {/* Ambient Cinema Atmospheric Wash (dynamically extracted from video thumbnail) */}
        {ambientEnabled && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[560px] sm:h-[680px] overflow-hidden z-0"
          >
            <div
              className="absolute inset-0 opacity-[0.22] dark:opacity-[0.42] transition-[background,opacity] duration-700 ease-out"
              style={{
                background: `
                  radial-gradient(56% 52% at 28% 22%, rgba(${ambientPalette.primary.rgb}, 0.72) 0%, rgba(${ambientPalette.primary.rgb}, 0.16) 48%, transparent 78%),
                  radial-gradient(48% 48% at 72% 28%, rgba(${ambientPalette.secondary.rgb}, 0.56) 0%, rgba(${ambientPalette.secondary.rgb}, 0.12) 46%, transparent 76%)
                `,
                filter: lowEndMode ? 'blur(40px)' : 'blur(84px)',
              }}
            />
          </div>
        )}

        {/* Dedicated Cinema Player + Schedule & Quick-Zap Split */}
        <div className="relative z-10 max-w-7xl mx-auto sm:px-6 lg:px-8 sm:pt-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-5 items-start">
            {/* Left (8 cols): Full Cinema Player + Compact Program Info Bar */}
            <div className="lg:col-span-8 space-y-2.5">
              <div className="relative">
                {/* Soft Blurred Dominant-Color Glow Halo Behind the Video Player */}
                {ambientEnabled && (
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -inset-x-4 -top-4 -bottom-6 sm:-inset-8 z-0 rounded-[40px] overflow-visible transition-opacity duration-700 ${
                      isPlaying ? 'opacity-100' : 'opacity-50'
                    }`}
                  >
                    {ambientThumbnailUrl && !lowEndMode && (
                      <img
                        src={ambientThumbnailUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover rounded-[40px] blur-[60px] sm:blur-[76px] opacity-[0.22] dark:opacity-[0.34] scale-105 saturate-150 transition-opacity duration-700"
                      />
                    )}
                    <div
                      className={`absolute inset-0 rounded-[40px] opacity-[0.42] dark:opacity-[0.76] transition-[background] duration-700 ease-out ${
                        isPlaying && !lowEndMode ? 'geotv-ambient-breathe' : ''
                      }`}
                      style={{
                        background: `
                          radial-gradient(65% 60% at 24% 32%, rgba(${ambientPalette.primary.rgb}, 0.85) 0%, rgba(${ambientPalette.primary.rgb}, 0.24) 50%, transparent 80%),
                          radial-gradient(62% 58% at 78% 68%, rgba(${ambientPalette.secondary.rgb}, 0.72) 0%, rgba(${ambientPalette.secondary.rgb}, 0.18) 50%, transparent 80%)
                        `,
                        filter: lowEndMode ? 'blur(34px)' : 'blur(68px)',
                      }}
                    />
                  </div>
                )}

                <div
                  className="relative z-10 sm:rounded-[22px] overflow-hidden bg-white/95 dark:bg-[#13161C]/95 backdrop-blur-md sm:border sm:border-black/[0.08] dark:sm:border-white/[0.1] transition-shadow duration-700"
                  style={
                    ambientEnabled
                      ? {
                          boxShadow: `0 22px 64px -18px rgba(${ambientPalette.primary.rgb}, 0.36), 0 10px 30px -12px rgba(${ambientPalette.secondary.rgb}, 0.22)`,
                        }
                      : undefined
                  }
                >
                  <div className="w-full bg-black">
                    <LivePlayer
                      channels={channels}
                      channel={activeChannel}
                      program={activeProgram}
                      isLive={isLive}
                      isPlaying={isPlaying}
                      isMuted={isMuted}
                      force144pLock={force144pLock}
                      selectedQuality={selectedQuality}
                      streamMode={streamMode}
                      audioLanguage={audioLanguage}
                      lowEndMode={lowEndMode}
                      customStreamUrl={customStreamUrl}
                      ambientPalette={ambientPalette}
                      ambientEnabled={ambientEnabled}
                      onToggleAmbient={handleToggleAmbient}
                      onTogglePlay={onTogglePlay}
                      onToggleMute={onToggleMute}
                      onUnmuteExplicit={onUnmuteExplicit}
                      onGoLive={onGoLive}
                      onChangeQuality={onChangeQuality}
                      onToggleForce144p={onToggleForce144p}
                      onChangeStreamMode={onChangeStreamMode}
                      onChangeAudioLanguage={onChangeAudioLanguage}
                      onSelectChannel={onSelectChannel}
                      onSaveCustomStream={onSaveCustomStream}
                      onEnterMiniPlayer={onEnterMiniPlayer}
                      onClose={onClosePlayer}
                      onStatsUpdate={onStatsUpdate}
                    />
                  </div>

                  {/* Ultra-Compact Minimalist Now Playing Strip */}
                  <div className="relative px-3 py-1.5 bg-white/95 dark:bg-[#13161C]/95 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="text-xs font-bold text-[#111318] dark:text-[#F1F3F4] truncate">
                        {activeProgram.title}
                      </span>
                      <span className="text-[10.5px] text-[#5F6368] dark:text-[#9AA0A6] truncate shrink-0">
                        {activeChannel.name} · {formatCompactTimeRange(activeProgram.startMinutes, activeProgram.startMinutes + activeProgram.durationMinutes)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {onEnterMiniPlayer && (
                        <button
                          type="button"
                          onClick={onEnterMiniPlayer}
                          title="Mini player"
                          aria-label="Pop out mini player"
                          className="w-6 h-6 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-[#111318] dark:text-[#F1F3F4] flex items-center justify-center cursor-pointer"
                        >
                          <PictureInPicture2 className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleWatchlist(activeChannel, activeProgram)}
                        aria-label={saved ? 'Remove from Watchlist' : 'Add to Watchlist'}
                        className={`w-6 h-6 rounded-full flex items-center justify-center cursor-pointer ${
                          saved
                            ? 'bg-emerald-600/15 text-emerald-600 dark:text-emerald-400'
                            : 'bg-black/[0.05] dark:bg-white/[0.08] text-[#111318] dark:text-[#F1F3F4]'
                        }`}
                      >
                        {saved ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                      </button>
                    </div>

                    {/* Flush Live Progress Hairline */}
                    <div className="absolute inset-x-0 bottom-0 h-[2px] bg-black/[0.06] dark:bg-white/[0.08]">
                      <div
                        className="h-full transition-[width] duration-300"
                        style={{
                          width: `${activeProgressPct}%`,
                          backgroundColor: ambientEnabled
                            ? ambientPalette.primary.hex
                            : 'var(--accent-primary)',
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right (4 cols on desktop, stacked cleanly below on mobile): Quick Zap & Today's Schedule */}
            <aside className="lg:col-span-4 px-3 sm:px-0 mt-3 lg:mt-0">
              <div className="rounded-[22px] bg-white dark:bg-[#13161C] border border-black/[0.08] dark:border-white/[0.08] overflow-hidden">
                {/* Tab Switcher: Channels | Schedule */}
                <div className="p-2.5 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setWatchSideTab('channels')}
                    className={`flex-1 min-h-[36px] rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                      watchSideTab === 'channels'
                        ? 'bg-[#111318] text-white dark:bg-[#E8EAED] dark:text-[#111318]'
                        : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#111318] dark:hover:text-white'
                    }`}
                  >
                    Live Channels
                  </button>
                  <button
                    type="button"
                    onClick={() => setWatchSideTab('schedule')}
                    className={`flex-1 min-h-[36px] rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                      watchSideTab === 'schedule'
                        ? 'bg-[#111318] text-white dark:bg-[#E8EAED] dark:text-[#111318]'
                        : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#111318] dark:hover:text-white'
                    }`}
                  >
                    Today&apos;s Guide
                  </button>
                </div>

                {watchSideTab === 'channels' ? (
                  <div className="max-h-[520px] overflow-y-auto divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                    {theaterZapList.map(({ ch, slot, remaining }) => {
                      const active = ch.id === activeChannel.id;
                      return (
                        <button
                          key={`watch-zap-${ch.id}`}
                          type="button"
                          onClick={() => onSelectChannel(ch)}
                          className={`w-full px-3.5 py-2.5 flex items-center gap-3 text-left cursor-pointer transition-colors ${
                            active
                              ? 'bg-black/[0.06] dark:bg-white/[0.09]'
                              : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-[10px] bg-white border border-black/[0.08] p-1 flex items-center justify-center shrink-0">
                            {ch.logoUrl ? (
                              <img
                                src={ch.logoUrl}
                                alt={ch.name}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <span
                                className="w-full h-full rounded-[7px] flex items-center justify-center text-[9px] font-bold text-white"
                                style={{
                                  background: `linear-gradient(135deg, ${ch.accentFrom}, ${ch.accentTo})`,
                                }}
                              >
                                {ch.shortName.slice(0, 4)}
                              </span>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="text-[13px] font-semibold text-[#111318] dark:text-[#F1F3F4] truncate">
                              {slot.title}
                            </div>
                            <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] truncate tabular-nums">
                              {ch.name} · {ch.language} · {remaining}m left
                            </div>
                          </div>

                          {active && (
                            <Play
                              size={14}
                              className="shrink-0 fill-current"
                              style={{ color: 'var(--accent-primary)' }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="max-h-[520px] overflow-y-auto divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                    {activeChannelTodaySlots.map((slot) => {
                      const slotEnd = slot.startMinutes + slot.durationMinutes;
                      const isLiveSlot =
                        nowMinutes >= slot.startMinutes && nowMinutes < slotEnd;
                      const isUpcoming = slot.startMinutes > nowMinutes;
                      const isCurrent =
                        activeProgram.id === slot.id || (isLive && isLiveSlot);
                      return (
                        <button
                          key={`watch-slot-${slot.id}`}
                          type="button"
                          onClick={() => {
                            if (isUpcoming) {
                              onToggleWatchlist(activeChannel, slot);
                            } else {
                              onSelectProgramSlot(activeChannel, slot, isLiveSlot);
                            }
                          }}
                          className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                            isCurrent
                              ? 'bg-black/[0.06] dark:bg-white/[0.09]'
                              : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-[13px] font-semibold text-[#111318] dark:text-[#F1F3F4] truncate">
                              {slot.title}
                            </div>
                            <div className="text-[11px] font-mono tabular-nums text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
                              {formatCompactTimeRange(slot.startMinutes, slotEnd)}
                              {isLiveSlot ? ' · Live now' : isUpcoming ? ' · Tap to remind' : ' · Catch-Up'}
                            </div>
                          </div>
                          {isCurrent ? (
                            <Play
                              size={14}
                              className="shrink-0 fill-current"
                              style={{ color: 'var(--accent-primary)' }}
                            />
                          ) : isUpcoming ? (
                            <Bell size={14} className="text-[#5F6368] dark:text-[#9AA0A6] shrink-0" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-0 pb-36 max-w-7xl mx-auto text-[#111318] dark:text-[#F1F3F4]">
      {/* ===================================================================== */}
      {/* 1. GOOGLE TV FEATURED LIVE HERO (Browse Screen)                       */}
      {/* ===================================================================== */}
      {activeHero && (
          <section className="px-4 sm:px-6 pt-4 sm:pt-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
              {/* Primary Widescreen Google TV Editorial Card */}
              <div className="lg:col-span-8 relative min-h-[235px] sm:min-h-[275px] rounded-[24px] overflow-hidden bg-[#111318] border border-black/[0.08] dark:border-white/[0.09] flex flex-col justify-end p-5 sm:p-7">
                {/* Channel-Tinted Ambient Backdrop + Real Artwork */}
                <div
                  className="absolute inset-0"
                  style={{
                    background: `radial-gradient(circle at 75% 25%, ${activeHero.channel.accentFrom}66, transparent 60%), linear-gradient(135deg, #13161C 0%, ${activeHero.channel.accentTo}44 100%)`,
                  }}
                />
                {activeHero.slide.image && (
                  <img
                    src={activeHero.slide.image}
                    alt={activeHero.slot.title}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover opacity-55"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                )}
                {/* Measured Scrim for WCAG AA Contrast */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D11] via-[#0B0D11]/65 to-black/20" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0B0D11]/90 via-[#0B0D11]/45 to-transparent" />

                <div className="relative z-10 max-w-xl space-y-3">
                  {/* Unboxed Google TV Broadcast Meta Line */}
                  <div className="flex items-center gap-2.5 text-xs font-medium text-white/85 tabular-nums">
                    <span className="font-bold text-rose-400">LIVE</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-white">
                      {activeHero.channel.name}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeHero.channel.language}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeHero.minsLeft}m left</span>
                  </div>

                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight text-balance">
                    {activeHero.slot.title}
                  </h1>

                  <p className="text-xs sm:text-sm text-white/75 line-clamp-2 max-w-lg">
                    {activeHero.slot.description || activeHero.slide.description}
                  </p>

                  {/* Live Broadcast Progress */}
                  <div className="max-w-xs h-[3px] rounded-full bg-white/20 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${activeHero.progressPct}%`,
                        backgroundColor: 'var(--accent-primary)',
                      }}
                    />
                  </div>

                  {/* Google TV High-Contrast Primary + Glass Secondary CTA */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectChannel(activeHero.channel)}
                      className="min-h-[44px] px-5 rounded-full bg-white text-[#111318] hover:bg-white/90 text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-transform active:scale-[0.98] whitespace-nowrap"
                    >
                      <Play size={15} className="fill-current" />
                      <span>Watch Live</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onToggleWatchlist(activeHero.channel, activeHero.slot)
                      }
                      className="min-h-[44px] px-4 rounded-full bg-white/14 hover:bg-white/22 backdrop-blur-md text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      {isInWatchlist(activeHero.slot.title) ? (
                        <>
                          <Check size={15} />
                          <span>In Watchlist</span>
                        </>
                      ) : (
                        <>
                          <Plus size={15} />
                          <span>Watchlist</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Right 4-col Google TV Up-Now Selector Stack */}
              <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-2">
                {heroItems.map((item, idx) => {
                  const selected = idx === heroIdx % heroItems.length;
                  return (
                    <button
                      key={item.slide.id}
                      type="button"
                      onClick={() => {
                        setHeroIdx(idx);
                        if (selected) onSelectChannel(item.channel);
                      }}
                      className={`rounded-[16px] p-3 text-left flex items-center gap-3 cursor-pointer transition-all border ${
                        selected
                          ? 'bg-white dark:bg-[#1A1E26] border-[#111318]/25 dark:border-white/30 shadow-sm'
                          : 'bg-white/70 dark:bg-[#13161C]/80 border-black/[0.06] dark:border-white/[0.07] hover:bg-white dark:hover:bg-[#1A1E26]'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-[12px] bg-white border border-black/[0.08] p-1.5 flex items-center justify-center shrink-0">
                        {item.channel.logoUrl ? (
                          <img
                            src={item.channel.logoUrl}
                            alt={item.channel.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <span
                            className="w-full h-full rounded-[8px] flex items-center justify-center text-[9px] font-bold text-white"
                            style={{
                              background: `linear-gradient(135deg, ${item.channel.accentFrom}, ${item.channel.accentTo})`,
                            }}
                          >
                            {item.channel.shortName.slice(0, 4)}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold text-[#5F6368] dark:text-[#9AA0A6] truncate tabular-nums">
                          {item.channel.name} · {item.minsLeft}m left
                        </p>
                        <p className="text-[13px] font-bold text-[#111318] dark:text-[#F1F3F4] truncate mt-0.5">
                          {item.slot.title}
                        </p>
                      </div>
                      <Play
                        size={14}
                        className={`shrink-0 ${
                          selected
                            ? 'fill-current text-[#111318] dark:text-white'
                            : 'text-[#5F6368] dark:text-[#9AA0A6] opacity-60'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
      )}

      {/* ===================================================================== */}
      {/* 3. JIOTV SIGNATURE QUICK-TUNE CHANNEL SQUIRCLE STRIP                  */}
      {/* ===================================================================== */}
      {quickZapChannels.length > 0 && (
        <section className="px-4 sm:px-6 pt-5 pb-1">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="font-display text-sm sm:text-base font-bold text-[#111318] dark:text-[#F1F3F4] tracking-tight">
              Quick Tune Channels
            </h2>
            <span className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] tabular-nums">
              Tap any logo to watch live
            </span>
          </div>

          <div className="flex items-start gap-3 overflow-x-auto no-scrollbar pb-1.5">
            {quickZapChannels.map((ch) => {
              const isPlayingNow = hasActivePlayback && ch.id === activeChannel.id;
              return (
                <button
                  key={`jio-quick-${ch.id}`}
                  type="button"
                  onClick={() => onSelectChannel(ch)}
                  className="w-[68px] sm:w-[74px] shrink-0 flex flex-col items-center gap-1.5 cursor-pointer group"
                  title={`${ch.name} (${ch.language})`}
                >
                  <div
                    className={`w-[58px] h-[58px] sm:w-[62px] sm:h-[62px] rounded-[16px] bg-white p-2 flex items-center justify-center transition-transform group-hover:scale-[1.04] active:scale-95 ${
                      isPlayingNow
                        ? 'ring-2 ring-offset-2 ring-offset-[#F8F9FA] dark:ring-offset-[#0B0D11] shadow-md'
                        : 'border border-black/[0.08] dark:border-white/[0.1] shadow-[0_2px_8px_rgba(0,0,0,0.06)]'
                    }`}
                    style={
                      isPlayingNow
                        ? { borderColor: 'var(--accent-primary)', boxShadow: '0 0 0 2px var(--accent-primary)' }
                        : undefined
                    }
                  >
                    {ch.logoUrl ? (
                      <img
                        src={ch.logoUrl}
                        alt={ch.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span
                        className="w-full h-full rounded-[10px] flex items-center justify-center text-[10px] font-extrabold text-white"
                        style={{
                          background: `linear-gradient(135deg, ${ch.accentFrom}, ${ch.accentTo})`,
                        }}
                      >
                        {ch.shortName.slice(0, 5)}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[11px] leading-tight text-center truncate w-full ${
                      isPlayingNow
                        ? 'font-bold text-[#111318] dark:text-white'
                        : 'font-medium text-[#5F6368] dark:text-[#9AA0A6] group-hover:text-[#111318] dark:group-hover:text-white'
                    }`}
                  >
                    {ch.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 4. GOOGLE TV SEARCH + JIOTV GENRE & INDIAN LANGUAGE FILTER TOOLBAR    */}
      {/* ===================================================================== */}
      <section className="px-4 sm:px-6 pt-4 pb-3 space-y-2.5">
        {/* Row 1: Search Pill + Guide Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={epgSearch}
              onChange={(e) => setEpgSearch(e.target.value)}
              placeholder={`Search ${channels.length.toLocaleString()} channels, languages or shows...`}
              className="w-full h-10 pl-10 pr-16 rounded-full bg-white dark:bg-[#161A22] border border-black/[0.09] dark:border-white/[0.1] text-xs sm:text-sm text-[#111318] dark:text-[#F1F3F4] placeholder:text-[#5F6368] dark:placeholder:text-[#9AA0A6] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              <button
                type="button"
                onClick={() => triggerAiSuggest()}
                aria-label="AI search suggestions"
                title="AI Search Suggestions"
                className="w-7 h-7 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-[#111318] dark:text-[#F1F3F4] flex items-center justify-center hover:opacity-80 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
              </button>
              {epgSearch && (
                <button
                  type="button"
                  onClick={() => setEpgSearch('')}
                  aria-label="Clear filter"
                  className="w-7 h-7 rounded-full bg-black/[0.08] dark:bg-white/[0.14] flex items-center justify-center text-[#111318] dark:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* EPG vs JioTV Grid Switcher */}
            <div className="inline-flex items-center p-1 rounded-full bg-black/[0.05] dark:bg-white/[0.08] shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('epg')}
                aria-label="EPG Guide View"
                className={`h-8 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'epg'
                    ? 'bg-[#111318] text-white dark:bg-[#E8EAED] dark:text-[#111318]'
                    : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#111318] dark:hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Guide</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('deck')}
                aria-label="Channels Grid View"
                className={`h-8 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'deck'
                    ? 'bg-[#111318] text-white dark:bg-[#E8EAED] dark:text-[#111318]'
                    : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#111318] dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Grid</span>
              </button>
            </div>

            {viewMode === 'epg' && (
              <button
                type="button"
                onClick={() => setDateMenuOpen((o) => !o)}
                title={selectedDayMeta.fullLabel}
                aria-label={`Select day: ${selectedDayMeta.shortLabel}`}
                className={`h-10 px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  dayOffset !== 0
                    ? 'bg-[#111318] text-white dark:bg-[#E8EAED] dark:text-[#111318]'
                    : 'bg-white dark:bg-[#161A22] border border-black/[0.09] dark:border-white/[0.1] text-[#111318] dark:text-[#F1F3F4]'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{selectedDayMeta.shortLabel}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setFilterSheetOpen(true)}
              aria-label="Open channel filters"
              title="Filters"
              className={`h-10 px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeFilterCount > 0 || tierFilter !== 'all'
                  ? 'text-white'
                  : 'bg-white dark:bg-[#161A22] border border-black/[0.09] dark:border-white/[0.1] text-[#111318] dark:text-[#F1F3F4]'
              }`}
              style={
                activeFilterCount > 0 || tierFilter !== 'all'
                  ? { backgroundColor: 'var(--accent-primary)' }
                  : undefined
              }
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {activeFilterCount > 0 && (
                <span className="tabular-nums">{activeFilterCount}</span>
              )}
            </button>

            {viewMode === 'epg' && dayOffset === 0 && (
              <button
                type="button"
                onClick={scrollToNow}
                aria-label="Jump to current time"
                title="Jump to Now"
                className="w-10 h-10 rounded-full bg-white dark:bg-[#161A22] border border-black/[0.09] dark:border-white/[0.1] text-[#111318] dark:text-[#F1F3F4] inline-flex items-center justify-center cursor-pointer shrink-0 hover:opacity-85"
              >
                <Clock className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              </button>
            )}

            <button
              type="button"
              onClick={onRefreshEpg}
              disabled={epgStatus.state === 'syncing'}
              aria-label="Refresh EPG schedule"
              title="Sync EPG"
              className="w-10 h-10 rounded-full bg-white dark:bg-[#161A22] border border-black/[0.09] dark:border-white/[0.1] text-[#111318] dark:text-[#F1F3F4] inline-flex items-center justify-center cursor-pointer shrink-0 disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 text-emerald-600 dark:text-emerald-400 ${
                  epgStatus.state === 'syncing' ? 'animate-spin' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* AI Word Suggestions for Channels Search */}
        <AiSearchSuggestions
          suggestions={aiSuggestions}
          loading={aiSuggestLoading}
          error={aiSuggestError}
          onPickSuggestion={(word) => setEpgSearch(word)}
          compact
        />

        {/* Row 2: Google TV High-Contrast Genre Selector */}
        <div className="flex items-center justify-between gap-2">
          <div
            aria-label="Channel Categories"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-1"
          >
            <button
              type="button"
              onClick={() => {
                setSelectedGenres([]);
                setTierFilter('all');
              }}
              className={`h-8 px-3.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedGenres.length === 0 && tierFilter === 'all'
                  ? 'bg-[#111318] text-white dark:bg-[#E8EAED] dark:text-[#111318]'
                  : 'bg-white dark:bg-[#161A22] border border-black/[0.08] dark:border-white/[0.09] text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#111318] dark:hover:text-white'
              }`}
            >
              All Genres
            </button>
            <button
              type="button"
              onClick={() =>
                setTierFilter((prev) => (prev === 'free' ? 'all' : 'free'))
              }
              className={`h-8 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tierFilter === 'free'
                  ? 'text-white'
                  : 'bg-white dark:bg-[#161A22] border border-black/[0.08] dark:border-white/[0.09] text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#111318] dark:hover:text-white'
              }`}
              style={
                tierFilter === 'free'
                  ? { backgroundColor: 'var(--accent-primary)' }
                  : undefined
              }
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Free TV</span>
            </button>
            {ALL_GENRES.map((genre) => {
              const active =
                selectedGenres.length === 1 && selectedGenres[0] === genre;
              return (
                <button
                  key={`cat-${genre}`}
                  type="button"
                  onClick={() =>
                    setSelectedGenres((prev) =>
                      prev.length === 1 && prev[0] === genre ? [] : [genre]
                    )
                  }
                  className={`h-8 px-3.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#111318] text-white dark:bg-[#E8EAED] dark:text-[#111318]'
                      : 'bg-white dark:bg-[#161A22] border border-black/[0.08] dark:border-white/[0.09] text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#111318] dark:hover:text-white'
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>
          <span className="hidden md:inline text-xs font-mono tabular-nums text-[#5F6368] dark:text-[#9AA0A6] whitespace-nowrap shrink-0">
            {filteredChannels.length.toLocaleString()} shown
          </span>
        </div>

        {/* Row 3: JioTV Indian Language Quick-Filter Strip */}
        <div
          aria-label="Channel Languages"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
        >
          <button
            type="button"
            onClick={() => setSelectedLanguages([])}
            className={`h-7 px-3 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedLanguages.length === 0
                ? 'text-white'
                : 'bg-black/[0.04] dark:bg-white/[0.06] text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#111318] dark:hover:text-white'
            }`}
            style={
              selectedLanguages.length === 0
                ? { backgroundColor: 'var(--accent-primary)' }
                : undefined
            }
          >
            All Languages
          </button>
          {ALL_LANGUAGES.map((lang) => {
            const active = selectedLanguages.includes(lang);
            return (
              <button
                key={`lang-${lang}`}
                type="button"
                onClick={() =>
                  setSelectedLanguages((prev) =>
                    prev.length === 1 && prev[0] === lang ? [] : [lang]
                  )
                }
                className={`h-7 px-3 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-white'
                    : 'bg-black/[0.04] dark:bg-white/[0.06] text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#111318] dark:hover:text-white'
                }`}
                style={
                  active
                    ? { backgroundColor: 'var(--accent-primary)' }
                    : undefined
                }
              >
                {lang}
              </button>
            );
          })}
        </div>

        {/* 7-Day Catch-Up Day Strip */}
        {dateMenuOpen && viewMode === 'epg' && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
            {CATCHUP_DAYS.map((offset) => {
              const meta = getDayLabel(offset);
              const active = dayOffset === offset;
              return (
                <button
                  key={offset}
                  type="button"
                  onClick={() => {
                    setDayOffset(offset);
                    setDateMenuOpen(false);
                  }}
                  className={`h-8 px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#111318] text-white dark:bg-[#E8EAED] dark:text-[#111318]'
                      : 'bg-white dark:bg-[#161A22] border border-black/[0.08] dark:border-white/[0.09] text-[#111318] dark:text-[#F1F3F4]'
                  }`}
                >
                  {meta.fullLabel}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* 5. CONTENT AREA: JIOTV CHANNEL GRID OR GOOGLE TV LIVE EPG GUIDE       */}
      {/* ===================================================================== */}
      <section
        aria-label={
          viewMode === 'epg' ? 'Electronic Program Guide' : 'Live Channel Grid'
        }
        className="px-4 sm:px-6 mt-1"
      >
        {filteredChannels.length === 0 ? (
          <div className="my-8 p-8 rounded-[22px] bg-white dark:bg-[#13161C] border border-black/[0.08] dark:border-white/[0.08] text-center">
            <p className="text-sm font-bold text-[#111318] dark:text-[#F1F3F4]">
              No channels match your current filters
            </p>
            <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-1">
              Clear filters or search text to browse all{' '}
              {channels.length.toLocaleString()} Indian channels.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedLanguages([]);
                setSelectedGenres([]);
                setTierFilter('all');
                setDirectOnly(false);
                setEpgSearch('');
              }}
              className="mt-4 h-10 px-5 rounded-full text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Reset All Filters
            </button>
          </div>
        ) : viewMode === 'deck' ? (
          /* JIOTV × GOOGLE TV 16:9 LIVE CHANNEL GRID */
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {deckItems.map((ch) => {
                const todaySlots = getChannelScheduleForDay(ch, 0);
                const liveIdx = todaySlots.findIndex(
                  (s) =>
                    nowMinutes >= s.startMinutes &&
                    nowMinutes < s.startMinutes + s.durationMinutes
                );
                const slot =
                  liveIdx >= 0
                    ? todaySlots[liveIdx]
                    : getCurrentProgramForChannel(ch);
                const nextSlot =
                  liveIdx >= 0 && liveIdx + 1 < todaySlots.length
                    ? todaySlots[liveIdx + 1]
                    : null;
                const isSelected = hasActivePlayback && ch.id === activeChannel.id;
                const slotEnd = slot.startMinutes + slot.durationMinutes;
                const elapsed = Math.max(0, nowMinutes - slot.startMinutes);
                const remaining = Math.max(1, slotEnd - nowMinutes);
                const pct = Math.min(
                  100,
                  Math.max(4, (elapsed / Math.max(1, slot.durationMinutes)) * 100)
                );

                return (
                  <button
                    key={`deck-${ch.id}-${epgVersion}`}
                    type="button"
                    onClick={() => onSelectChannel(ch)}
                    className={`group rounded-[18px] overflow-hidden bg-white dark:bg-[#13161C] border text-left flex flex-col transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]'
                        : 'border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/25'
                    }`}
                  >
                    {/* 16:9 Branded Live Broadcast Stage */}
                    <div
                      className="relative aspect-video w-full flex items-center justify-center overflow-hidden"
                      style={{
                        background: `radial-gradient(circle at 25% 20%, ${ch.accentFrom}42, transparent 65%), linear-gradient(145deg, ${ch.accentTo}26, #111318 100%)`,
                      }}
                    >
                      <div className="w-16 h-16 rounded-[16px] bg-white/95 p-2.5 shadow-lg flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                        {ch.logoUrl ? (
                          <img
                            src={ch.logoUrl}
                            alt={ch.name}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <span
                            className="w-full h-full rounded-[10px] flex items-center justify-center text-xs font-extrabold text-white"
                            style={{
                              background: `linear-gradient(135deg, ${ch.accentFrom}, ${ch.accentTo})`,
                            }}
                          >
                            {ch.shortName.slice(0, 5)}
                          </span>
                        )}
                      </div>

                      {/* Subtle Bottom Gradient + Unboxed Live Time */}
                      <div className="absolute inset-x-0 bottom-0 px-3 py-2 bg-gradient-to-t from-black/80 via-black/35 to-transparent flex items-center justify-between text-[11px] text-white tabular-nums">
                        <span className="font-semibold text-rose-400">
                          {isSelected ? 'WATCHING' : 'LIVE'}
                        </span>
                        <span className="text-white/85">{remaining}m left</span>
                      </div>

                      {/* Flush Progress Track */}
                      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/20">
                        <div
                          className="h-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: 'var(--accent-primary)',
                          }}
                        />
                      </div>
                    </div>

                    {/* Card Details */}
                    <div className="p-3.5 space-y-1 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-[11px] font-medium text-[#5F6368] dark:text-[#9AA0A6] truncate">
                          {ch.name} · {ch.language} · {ch.genre}
                        </p>
                        <h3 className="font-display text-[14px] font-bold text-[#111318] dark:text-[#F1F3F4] line-clamp-1 mt-0.5">
                          {slot.title}
                        </h3>
                      </div>

                      <p className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] truncate tabular-nums pt-1">
                        {formatCompactTimeRange(slot.startMinutes, slotEnd)}
                        {nextSlot ? ` · Next: ${nextSlot.title}` : ''}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {deckCount < filteredChannels.length && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setDeckCount((c) => c + DECK_PAGE_SIZE)}
                  className="min-h-[44px] px-6 rounded-full bg-[#111318] text-white dark:bg-[#E8EAED] dark:text-[#111318] text-xs font-bold cursor-pointer hover:opacity-90 transition-opacity"
                >
                  Load More Channels (
                  {(filteredChannels.length - deckCount).toLocaleString()} left)
                </button>
              </div>
            )}
          </div>
        ) : (
          /* GOOGLE TV LIVE TAB — DUAL-AXIS VIRTUALIZED EPG TIMELINE */
          <div className="rounded-[20px] sm:rounded-[22px] overflow-hidden border border-black/[0.08] dark:border-white/[0.09] bg-white dark:bg-[#11141B] shadow-[0_2px_16px_rgba(0,0,0,0.04)] dark:shadow-none">
            {/* Slim Guide Subheader */}
            <div className="h-10 px-3.5 sm:px-4 flex items-center justify-between gap-2 border-b border-black/[0.07] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#151922]">
              <div className="flex items-center gap-2 min-w-0 text-xs text-[#5F6368] dark:text-[#9AA0A6] truncate">
                <Tv
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: 'var(--accent-primary)' }}
                />
                <span className="font-semibold text-[#111318] dark:text-[#F1F3F4] whitespace-nowrap">
                  {selectedDayMeta.fullLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate tabular-nums">
                  {epgStatus.state === 'syncing'
                    ? 'Syncing live Indian TV EPG…'
                    : epgStatus.state === 'ready'
                      ? `Live EPG · ${epgStatus.channelsWithEpg.toLocaleString()} channels`
                      : `${filteredChannels.length.toLocaleString()} channels`}
                </span>
              </div>

              {dayOffset === 0 ? (
                <button
                  type="button"
                  onClick={scrollToNow}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  Now {formatMinutes12h(nowMinutes)}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setDayOffset(0)}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  Back to Today
                </button>
              )}
            </div>

            {/* Dual-Axis Virtualized EPG Viewport */}
            <div
              ref={verticalScrollRef}
              onScroll={handleVerticalScroll}
              className="h-[64vh] min-h-[420px] max-h-[760px] overflow-y-auto overflow-x-hidden relative pb-24"
            >
              <div className="flex items-start min-h-full">
                {/* Fixed Left JioTV Channel Rail */}
                <div className="w-[84px] sm:w-[132px] shrink-0 bg-white dark:bg-[#11141B] border-r border-black/[0.08] dark:border-white/[0.08] z-20 sticky left-0">
                  <button
                    type="button"
                    onClick={scrollToNow}
                    title="Jump to current broadcast time"
                    className="w-full h-10 px-2 flex flex-col items-center justify-center border-b border-black/[0.08] dark:border-white/[0.08] sticky top-0 z-30 bg-[#F8F9FA] dark:bg-[#151922] hover:opacity-85 transition-opacity cursor-pointer"
                  >
                    <span className="text-[10px] font-semibold text-[#5F6368] dark:text-[#9AA0A6] leading-none">
                      Guide
                    </span>
                    <span
                      className="text-[11px] font-mono tabular-nums font-bold leading-tight mt-0.5"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      {formatMinutes24h(nowMinutes)}
                    </span>
                  </button>

                  {topSpacerH > 0 && (
                    <div
                      style={{ height: `${topSpacerH}px` }}
                      aria-hidden="true"
                    />
                  )}

                  {visibleChannels.map((ch, vIdx) => {
                    const isSelected =
                      hasActivePlayback && ch.id === activeChannel.id;
                    const channelNumber = 101 + startRowIdx + vIdx;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => onSelectChannel(ch)}
                        style={{ height: `${ROW_HEIGHT}px` }}
                        className={`w-full px-2 flex flex-col items-center justify-center border-b border-black/[0.06] dark:border-white/[0.06] transition-colors text-center cursor-pointer focus:outline-none ${
                          isSelected
                            ? 'bg-black/[0.05] dark:bg-white/[0.08]'
                            : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                        }`}
                      >
                        <div
                          className={`w-11 h-11 rounded-[12px] overflow-hidden bg-white flex items-center justify-center p-1.5 transition-transform active:scale-95 ${
                            isSelected
                              ? 'ring-2 shadow-sm'
                              : 'border border-black/[0.08] dark:border-white/[0.12]'
                          }`}
                          style={
                            isSelected
                              ? { boxShadow: '0 0 0 2px var(--accent-primary)' }
                              : undefined
                          }
                        >
                          {ch.logoUrl ? (
                            <img
                              src={ch.logoUrl}
                              alt={ch.name}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span
                              className="w-full h-full rounded-[8px] flex items-center justify-center text-[9.5px] font-extrabold text-white tracking-tight"
                              style={{
                                background: `linear-gradient(135deg, ${ch.accentFrom}, ${ch.accentTo})`,
                              }}
                            >
                              {ch.shortName.slice(0, 5)}
                            </span>
                          )}
                        </div>
                        <span
                          className={`mt-1 text-[10px] sm:text-[11px] leading-tight truncate w-full ${
                            isSelected
                              ? 'font-bold text-[#111318] dark:text-white'
                              : 'font-semibold text-[#5F6368] dark:text-[#C4C7C5]'
                          }`}
                        >
                          <span className="hidden sm:inline font-mono text-[9.5px] opacity-60 mr-1 tabular-nums">
                            {channelNumber}
                          </span>
                          {ch.name}
                        </span>
                      </button>
                    );
                  })}

                  {bottomSpacerH > 0 && (
                    <div
                      style={{ height: `${bottomSpacerH}px` }}
                      aria-hidden="true"
                    />
                  )}
                </div>

                {/* Right Column: Horizontally & Vertically Windowed 24-Hour Timeline */}
                <div
                  ref={timelineScrollRef}
                  onScroll={handleTimelineScroll}
                  className="flex-1 overflow-x-auto no-scrollbar relative"
                >
                  <div
                    style={{ width: `${1440 * PX_PER_MINUTE}px` }}
                    className="relative"
                  >
                    {/* Sticky 30-Minute Time Ruler */}
                    <div className="h-10 flex items-stretch border-b border-black/[0.08] dark:border-white/[0.08] bg-[#F8F9FA]/95 dark:bg-[#151922]/95 backdrop-blur-sm sticky top-0 z-20">
                      {hourMarks.map((hr) => {
                        const h12 = hr % 12 === 0 ? 12 : hr % 12;
                        const period = hr >= 12 ? 'PM' : 'AM';
                        return (
                          <div
                            key={hr}
                            style={{ width: `${60 * PX_PER_MINUTE}px` }}
                            className="shrink-0 flex items-stretch h-full"
                          >
                            <div className="w-1/2 relative pl-2.5 flex items-center border-l border-black/[0.08] dark:border-white/[0.09]">
                              <span className="text-[11px] font-mono tabular-nums font-bold text-[#111318] dark:text-[#E8EAED]">
                                {h12}:00
                              </span>
                              <span className="ml-1 text-[9.5px] font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
                                {period}
                              </span>
                            </div>
                            <div className="w-1/2 relative pl-2 flex items-center border-l border-dashed border-black/[0.06] dark:border-white/[0.06]">
                              <span className="text-[10px] font-mono tabular-nums font-medium text-[#5F6368]/80 dark:text-[#9AA0A6]/70">
                                {h12}:30
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Precision Live Vertical Time Needle */}
                    {dayOffset === 0 && (
                      <div
                        style={{
                          left: `${nowMinutes * PX_PER_MINUTE}px`,
                          backgroundColor: 'var(--accent-primary)',
                        }}
                        className="absolute top-0 bottom-0 w-[1.5px] z-30 pointer-events-none opacity-85"
                      >
                        <span
                          className="sticky top-1.5 inline-flex items-center justify-center -translate-x-1/2 px-1.5 py-0.5 rounded-md text-white text-[9.5px] font-mono tabular-nums font-bold shadow-sm whitespace-nowrap"
                          style={{ backgroundColor: 'var(--accent-primary)' }}
                        >
                          {formatMinutes24h(nowMinutes)}
                        </span>
                      </div>
                    )}

                    {topSpacerH > 0 && (
                      <div
                        style={{ height: `${topSpacerH}px` }}
                        aria-hidden="true"
                      />
                    )}

                    {/* Virtualized Program Tracks */}
                    {visibleChannels.map((ch) => {
                      const allSlots = getChannelScheduleForDay(ch, dayOffset);
                      const visibleSlots = allSlots.filter((s) => {
                        const end = s.startMinutes + s.durationMinutes;
                        return (
                          end > windowStartMin && s.startMinutes < windowEndMin
                        );
                      });

                      return (
                        <div
                          key={`${ch.id}-${epgVersion}`}
                          style={{ height: `${ROW_HEIGHT}px` }}
                          className="relative w-full border-b border-black/[0.06] dark:border-white/[0.06]"
                        >
                          {visibleSlots.map((slot) => {
                            const slotEnd =
                              slot.startMinutes + slot.durationMinutes;
                            const slotLeftPx =
                              slot.startMinutes * PX_PER_MINUTE;
                            const slotWidthPx = Math.max(
                              44,
                              slot.durationMinutes * PX_PER_MINUTE
                            );
                            const isLiveSlot =
                              dayOffset === 0 &&
                              nowMinutes >= slot.startMinutes &&
                              nowMinutes < slotEnd;
                            const isPastCatchup =
                              dayOffset < 0 ||
                              (dayOffset === 0 && slotEnd <= nowMinutes);
                            const isUpcoming =
                              dayOffset === 0 && slot.startMinutes > nowMinutes;
                            const isPlayingThisSlot =
                              hasActivePlayback &&
                              activeChannel.id === ch.id &&
                              (activeProgram.id === slot.id ||
                                (isLive && isLiveSlot));
                            const isSavedRemind =
                              isUpcoming && isInWatchlist(slot.title);

                            const remainingMins = Math.max(
                              1,
                              slotEnd - nowMinutes
                            );
                            const liveProgressPct = isLiveSlot
                              ? Math.min(
                                  100,
                                  Math.max(
                                    4,
                                    ((nowMinutes - slot.startMinutes) /
                                      Math.max(1, slot.durationMinutes)) *
                                      100
                                  )
                                )
                              : 0;

                            const hasRichDesc =
                              slotWidthPx >= 150 &&
                              slot.isRealtimeEpg &&
                              slot.description &&
                              !slot.description.startsWith('Original ');

                            return (
                              <div
                                key={slot.id}
                                style={{
                                  left: `${slotLeftPx}px`,
                                  width: `${slotWidthPx}px`,
                                }}
                                className="absolute top-0 bottom-0 p-[4px]"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isUpcoming) {
                                      setInspectSlot({
                                        channel: ch,
                                        slot,
                                        isUpcoming: true,
                                      });
                                    } else {
                                      onSelectProgramSlot(ch, slot, isLiveSlot);
                                    }
                                  }}
                                  className={`relative w-full h-full overflow-hidden rounded-[12px] px-3 py-2 text-left flex flex-col justify-between transition-all cursor-pointer active:scale-[0.985] focus:outline-none ${
                                    isPlayingThisSlot
                                      ? 'bg-[#111318] text-white dark:bg-[#E8EAED] dark:text-[#111318] shadow-sm'
                                      : isLiveSlot
                                        ? 'bg-white dark:bg-[#1B202A] text-[#111318] dark:text-[#F1F3F4] ring-1 ring-black/[0.1] dark:ring-white/[0.12] hover:ring-black/30 dark:hover:ring-white/35'
                                        : isPastCatchup
                                          ? 'bg-[#F1F3F4]/75 dark:bg-[#151820]/70 hover:bg-[#E8EAED] dark:hover:bg-[#1C212B] text-[#111318]/85 dark:text-[#E8EAED]/80 border border-black/[0.05] dark:border-white/[0.05]'
                                          : 'bg-[#F8F9FA] dark:bg-[#14171F] hover:bg-[#EEF0F3] dark:hover:bg-[#1B202A] text-[#111318]/85 dark:text-[#E8EAED]/85 border border-black/[0.06] dark:border-white/[0.06]'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="flex items-center justify-between gap-1.5">
                                      <span className="font-display text-[12px] sm:text-[12.5px] font-bold truncate leading-snug">
                                        {slot.title}
                                      </span>
                                      {isPlayingThisSlot ? (
                                        <Play className="w-3 h-3 fill-current shrink-0" />
                                      ) : isLiveSlot ? (
                                        <Radio
                                          className="w-3 h-3 shrink-0"
                                          style={{ color: 'var(--accent-primary)' }}
                                        />
                                      ) : isSavedRemind ? (
                                        <Check className="w-3 h-3 text-emerald-500 shrink-0" />
                                      ) : isUpcoming ? (
                                        <Bell className="w-3 h-3 opacity-50 shrink-0" />
                                      ) : null}
                                    </div>

                                    {hasRichDesc && (
                                      <p className="text-[10.5px] opacity-70 truncate leading-tight mt-0.5">
                                        {slot.description}
                                      </p>
                                    )}
                                  </div>

                                  <div className="flex items-center justify-between gap-1.5 text-[10.5px] font-mono tabular-nums opacity-75 truncate">
                                    <span className="truncate">
                                      {formatCompactTimeRange(
                                        slot.startMinutes,
                                        slotEnd
                                      )}
                                      {isLiveSlot && (
                                        <span className="font-sans font-semibold">
                                          {' · '}
                                          {isPlayingThisSlot
                                            ? 'Watching'
                                            : `${remainingMins}m left`}
                                        </span>
                                      )}
                                      {isPastCatchup && !isLiveSlot && (
                                        <span className="font-sans">
                                          {' · '}Catch-Up
                                        </span>
                                      )}
                                      {isUpcoming && (
                                        <span className="font-sans">
                                          {' · '}
                                          {isSavedRemind ? 'Saved' : 'Remind'}
                                        </span>
                                      )}
                                    </span>
                                  </div>

                                  {/* Flush Live Progress Hairline */}
                                  {isLiveSlot && (
                                    <div className="absolute inset-x-0 bottom-0 h-[3px] bg-black/10 dark:bg-white/15">
                                      <div
                                        style={{
                                          width: `${liveProgressPct}%`,
                                          backgroundColor: 'var(--accent-primary)',
                                        }}
                                        className="h-full"
                                      />
                                    </div>
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}

                    {bottomSpacerH > 0 && (
                      <div
                        style={{ height: `${bottomSpacerH}px` }}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* 6. UPCOMING SHOW DETAILS & REMINDER SHEET                             */}
      {/* ===================================================================== */}
      {inspectSlot && (
        <div
          onClick={() => setInspectSlot(null)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-[28px] sm:rounded-[24px] p-5 bg-white dark:bg-[#171B23] border border-black/[0.08] dark:border-white/[0.1] text-[#111318] dark:text-[#F1F3F4] shadow-2xl"
          >
            <div className="w-10 h-1.5 rounded-full bg-black/15 dark:bg-white/20 mx-auto mb-4 sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <ChannelLogoTile
                  channel={inspectSlot.channel}
                  size="sm"
                  showName={false}
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6] truncate">
                    {inspectSlot.channel.name} · {inspectSlot.channel.language}
                  </p>
                  <h3 className="font-display text-base font-bold text-[#111318] dark:text-[#F1F3F4] leading-snug">
                    {inspectSlot.slot.title}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectSlot(null)}
                aria-label="Close show details"
                className="w-9 h-9 rounded-full bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="mt-3 text-xs font-mono tabular-nums text-[#5F6368] dark:text-[#9AA0A6]">
              {selectedDayMeta.fullLabel} ·{' '}
              {formatCompactTimeRange(
                inspectSlot.slot.startMinutes,
                inspectSlot.slot.startMinutes + inspectSlot.slot.durationMinutes
              )}{' '}
              · {inspectSlot.slot.durationMinutes} min
              {inspectSlot.slot.isRealtimeEpg ? ' · Verified EPG' : ''}
            </p>

            <p className="mt-2.5 text-sm text-[#3C4043] dark:text-[#BDC1C6] leading-relaxed">
              {inspectSlot.slot.description}
            </p>

            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onToggleWatchlist(inspectSlot.channel, inspectSlot.slot);
                }}
                className={`flex-1 min-h-[44px] rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  isInWatchlist(inspectSlot.slot.title)
                    ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-black/[0.06] dark:bg-white/[0.1] text-[#111318] dark:text-white'
                }`}
              >
                {isInWatchlist(inspectSlot.slot.title) ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Reminder Saved</span>
                  </>
                ) : (
                  <>
                    <Bell className="w-4 h-4" />
                    <span>Remind Me</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetCh = inspectSlot.channel;
                  setInspectSlot(null);
                  onSelectChannel(targetCh);
                }}
                className="flex-1 min-h-[44px] rounded-full bg-[#111318] text-white dark:bg-[#E8EAED] dark:text-[#111318] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Watch Live Now</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 7. GOOGLE TV × JIOTV CHANNEL FILTERS SHEET                            */}
      {/* ===================================================================== */}
      {filterSheetOpen && (
        <div
          onClick={() => setFilterSheetOpen(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg rounded-t-[28px] sm:rounded-[26px] p-5 sm:p-6 max-h-[85vh] overflow-y-auto no-scrollbar bg-white dark:bg-[#171B23] border border-black/[0.08] dark:border-white/[0.1] text-[#111318] dark:text-[#F1F3F4] shadow-2xl"
          >
            <div className="w-10 h-1.5 rounded-full bg-black/15 dark:bg-white/20 mx-auto mb-4 sm:hidden" />

            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-lg font-bold">
                Filter {channels.length.toLocaleString()} Channels
              </h2>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                aria-label="Close filters"
                className="w-9 h-9 rounded-full bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mb-5">
              <h3 className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6] mb-2.5">
                Access &amp; Stream Type
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                {(['all', 'free', 'premium'] as const).map((tier) => {
                  const active = tierFilter === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setTierFilter(tier)}
                      className={`min-h-[38px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#111318] text-white dark:bg-[#E8EAED] dark:text-[#111318]'
                          : 'bg-black/[0.05] dark:bg-white/[0.08] text-[#111318] dark:text-[#F1F3F4]'
                      }`}
                    >
                      {tier === 'premium' && <Crown className="w-3.5 h-3.5" />}
                      <span className="capitalize">
                        {tier === 'all' ? 'All Tiers' : tier}
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setDirectOnly((d) => !d)}
                  className={`min-h-[38px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    directOnly
                      ? 'bg-emerald-600 text-white'
                      : 'bg-black/[0.05] dark:bg-white/[0.08] text-[#111318] dark:text-[#F1F3F4]'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>Direct Feeds Only</span>
                </button>
              </div>
            </div>

            <div className="mb-5">
              <h3 className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6] mb-2.5">
                Languages
              </h3>
              <div className="flex flex-wrap gap-2">
                {ALL_LANGUAGES.map((lang) => {
                  const active = selectedLanguages.includes(lang);
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => toggleLanguage(lang)}
                      className={`min-h-[38px] px-4 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                        active
                          ? 'text-white'
                          : 'bg-black/[0.05] dark:bg-white/[0.08] text-[#111318] dark:text-[#F1F3F4]'
                      }`}
                      style={
                        active
                          ? { backgroundColor: 'var(--accent-primary)' }
                          : undefined
                      }
                    >
                      {lang}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mb-6">
              <h3 className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6] mb-2.5">
                Categories
              </h3>
              <div className="flex flex-wrap gap-2">
                {ALL_GENRES.map((genre) => {
                  const active = selectedGenres.includes(genre);
                  return (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => toggleGenre(genre)}
                      className={`min-h-[38px] px-4 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#111318] text-white dark:bg-[#E8EAED] dark:text-[#111318]'
                          : 'bg-black/[0.05] dark:bg-white/[0.08] text-[#111318] dark:text-[#F1F3F4]'
                      }`}
                    >
                      {genre}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-3 border-t border-black/[0.08] dark:border-white/[0.09]">
              <button
                type="button"
                onClick={() => {
                  setSelectedLanguages([]);
                  setSelectedGenres([]);
                  setTierFilter('all');
                  setDirectOnly(false);
                }}
                className="flex-1 min-h-[44px] rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-xs font-bold cursor-pointer"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                className="flex-1 min-h-[44px] rounded-full bg-[#111318] text-white dark:bg-[#E8EAED] dark:text-[#111318] text-xs font-bold cursor-pointer"
              >
                Show {filteredChannels.length.toLocaleString()} Channels
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

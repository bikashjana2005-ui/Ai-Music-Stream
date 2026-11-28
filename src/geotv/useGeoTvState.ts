import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CHANNELS,
  clearScheduleMemoryCache,
  getCurrentProgramForChannel,
} from './data/channels';
import type {
  ActivePlayback,
  Channel,
  Genre,
  HeroSlide,
  Language,
  ProgramSlot,
  QualityOption,
  RealtimeEpgStatus,
  StreamMode,
  StreamStats,
  TrendingItem,
  UserPreferences,
  WatchHistoryEntry,
  WatchlistEntry,
} from './types/tv';
import { cacheAllOfflineData } from './utils/offlineCache';
import {
  loadFullIndianChannelCatalog,
  syncRealtimeIndianEpg,
} from './utils/realtimeDirectory';
import {
  type AutoLockDelay,
  type ScreenLockConfig,
  getAutoLockTimeoutMs,
  loadScreenLockConfig,
  updateAutoLockDelay,
} from './utils/screenLock';
import type { LockScreenMode } from './components/LockScreen';

export type LiveTvHubMode = 'livetv' | 'home' | 'free' | 'cricfy';

const PREFS_KEY = 'geotv_ultra_prefs_v1';
const WATCHLIST_KEY = 'geotv_ultra_watchlist_v1';
const WATCH_HISTORY_KEY = 'geotv_ultra_watch_history_v1';

const DEFAULT_PREFS: UserPreferences = {
  themeMode: 'dark',
  preferredLanguages: ['Hindi', 'Bengali', 'English'],
  force144pLock: true,
  selectedQuality: '144p',
  streamMode: 'live-144p',
  audioLanguage: 'Hindi',
  lowEndMode: false,
  liquidGlassMode: false,
  saveWatchHistory: true,
  offlineEpgCachedAt: null,
  customStreams: {},
};

function loadPrefs(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      customStreams: parsed.customStreams || {},
      preferredLanguages: Array.isArray(parsed.preferredLanguages)
        ? parsed.preferredLanguages
        : DEFAULT_PREFS.preferredLanguages,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function loadWatchlist(): WatchlistEntry[] {
  try {
    const raw = localStorage.getItem(WATCHLIST_KEY);
    return raw ? (JSON.parse(raw) as WatchlistEntry[]) : [];
  } catch {
    return [];
  }
}

function loadWatchHistory(): WatchHistoryEntry[] {
  try {
    const raw = localStorage.getItem(WATCH_HISTORY_KEY);
    return raw ? (JSON.parse(raw) as WatchHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function useGeoTvState(
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void,
  onNavigateToLiveTvTab: () => void
) {
  const [channels, setChannels] = useState<Channel[]>(CHANNELS);
  const [epgStatus, setEpgStatus] = useState<RealtimeEpgStatus>({
    state: 'idle',
    channelsWithEpg: 0,
    totalProgrammes: 0,
    lastSyncedAt: null,
  });
  const [epgVersion, setEpgVersion] = useState<number>(0);

  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPrefs());
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>(() => loadWatchlist());
  const [watchHistory, setWatchHistory] = useState<WatchHistoryEntry[]>(() =>
    loadWatchHistory()
  );

  const [hubMode, setHubMode] = useState<LiveTvHubMode>('livetv');
  const [liveTvGenreFilter, setLiveTvGenreFilter] = useState<Genre | null>(null);
  const [liveTvLanguageFilter, setLiveTvLanguageFilter] = useState<Language | null>(null);

  const [playback, setPlayback] = useState<ActivePlayback | null>(null);
  const [miniPlayerInitialMode, setMiniPlayerInitialMode] = useState<'pip' | 'audio'>('pip');
  const [streamStats, setStreamStats] = useState<StreamStats>({
    activeMode: 'hls-live',
    resolutionLabel: '144p',
    bitrateKbps: 160,
    sessionBytes: 0,
    status: 'connecting',
    hasAudio: true,
  });

  // 4-Digit App PIN Screen Lock
  const [screenLockConfig, setScreenLockConfig] = useState<ScreenLockConfig>(() =>
    loadScreenLockConfig()
  );
  const [lockOverlayMode, setLockOverlayMode] = useState<LockScreenMode | null>(() => {
    const cfg = loadScreenLockConfig();
    return cfg.enabled ? 'unlock' : null;
  });
  const hiddenSinceRef = useRef<number | null>(null);

  // Persist prefs, watchlist, watchHistory
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {}
    document.documentElement.classList.toggle('low-end-mode', prefs.lowEndMode);
  }, [prefs]);

  useEffect(() => {
    try {
      localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
    } catch {}
  }, [watchlist]);

  useEffect(() => {
    try {
      localStorage.setItem(WATCH_HISTORY_KEY, JSON.stringify(watchHistory));
    } catch {}
  }, [watchHistory]);

  // Auto-lock on app hide/return when Screen Lock is enabled
  useEffect(() => {
    if (!screenLockConfig.enabled) return;
    const handleVisibility = () => {
      if (document.hidden) {
        hiddenSinceRef.current = Date.now();
      } else if (hiddenSinceRef.current !== null) {
        const elapsed = Date.now() - hiddenSinceRef.current;
        hiddenSinceRef.current = null;
        const timeoutMs = getAutoLockTimeoutMs(screenLockConfig.autoLockDelay);
        if (timeoutMs !== null && elapsed >= timeoutMs) {
          setLockOverlayMode('unlock');
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [screenLockConfig.enabled, screenLockConfig.autoLockDelay]);

  // Load full real-time Indian channel catalog (/indian-channels.json)
  useEffect(() => {
    let active = true;
    loadFullIndianChannelCatalog()
      .then((catalog) => {
        if (active && catalog.length > 0) {
          setChannels(catalog);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const runRealtimeEpgSync = useCallback(
    async (forceRefresh = false) => {
      setEpgStatus((prev) => ({ ...prev, state: 'syncing' }));
      const result = await syncRealtimeIndianEpg(forceRefresh);
      setEpgStatus(result);
      if (result.state === 'ready') {
        clearScheduleMemoryCache();
        setEpgVersion((v) => v + 1);
        setPlayback((prev) => {
          if (!prev || !prev.isLive) return prev;
          const ch = channels.find((c) => c.id === prev.channelId);
          if (!ch) return prev;
          return { ...prev, program: getCurrentProgramForChannel(ch) };
        });
        if (forceRefresh) {
          showToast(
            `Synced ${result.totalProgrammes.toLocaleString()} live Indian TV shows`,
            'success'
          );
        }
      } else if (forceRefresh) {
        showToast('Using offline 7-day EPG schedule', 'info');
      }
    },
    [channels, showToast]
  );

  // Initial background EPG sync
  useEffect(() => {
    const t = window.setTimeout(() => {
      runRealtimeEpgSync(false);
    }, 900);
    return () => window.clearTimeout(t);
  }, []);

  // Warm offline cache snapshot once
  useEffect(() => {
    if (!prefs.offlineEpgCachedAt) {
      cacheAllOfflineData()
        .then((stats) => {
          setPrefs((prev) => ({
            ...prev,
            offlineEpgCachedAt: stats.epgCachedAt,
          }));
        })
        .catch(() => {});
    }
  }, []);

  const updatePrefs = useCallback((patch: Partial<UserPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const recordWatchHistory = useCallback(
    (ch: Channel, programTitle: string) => {
      if (!prefs.saveWatchHistory) return;
      setWatchHistory((prev) => {
        const entry: WatchHistoryEntry = {
          id: `${ch.id}-${Date.now()}`,
          channelId: ch.id,
          channelName: ch.name,
          programTitle,
          language: ch.language,
          genre: ch.genre,
          logoUrl: ch.logoUrl,
          watchedAt: Date.now(),
        };
        const deduped = prev.filter((item) => item.channelId !== ch.id);
        return [entry, ...deduped].slice(0, 40);
      });
    },
    [prefs.saveWatchHistory]
  );

  const defaultChannel = channels[2] || channels[0];

  const currentChannel = useMemo(() => {
    if (!playback) return defaultChannel;
    return channels.find((c) => c.id === playback.channelId) || defaultChannel;
  }, [playback, channels, defaultChannel]);

  const currentProgram = useMemo(() => {
    if (playback) {
      if (playback.isLive) {
        const liveSlot = getCurrentProgramForChannel(currentChannel);
        if (liveSlot?.isRealtimeEpg || !playback.program.isRealtimeEpg) {
          return liveSlot;
        }
      }
      return playback.program;
    }
    return getCurrentProgramForChannel(defaultChannel);
  }, [playback, currentChannel, defaultChannel, epgVersion]);

  const tuneToChannel = useCallback(
    (ch: Channel, switchToLiveTv = true) => {
      const liveProgram = getCurrentProgramForChannel(ch);
      setPlayback({
        channelId: ch.id,
        program: liveProgram,
        isLive: true,
        isPlaying: true,
        isMuted: false,
        customUrl: prefs.customStreams[ch.id],
      });
      recordWatchHistory(ch, liveProgram.title);
      if (switchToLiveTv) {
        setHubMode('livetv');
        onNavigateToLiveTvTab();
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      showToast(`Tuning ${ch.name} · ${prefs.force144pLock ? '144p Fast' : prefs.selectedQuality}`, 'info');
    },
    [prefs.customStreams, prefs.force144pLock, prefs.selectedQuality, recordWatchHistory, onNavigateToLiveTvTab, showToast]
  );

  const tuneToProgramSlot = useCallback(
    (ch: Channel, slot: ProgramSlot, isLiveSlot: boolean) => {
      setPlayback({
        channelId: ch.id,
        program: slot,
        isLive: isLiveSlot,
        isPlaying: true,
        isMuted: false,
        customUrl: prefs.customStreams[ch.id],
      });
      recordWatchHistory(ch, slot.title);
      showToast(
        isLiveSlot ? `Live: ${ch.name} — ${slot.title}` : `Catch-up: ${slot.title}`,
        'info'
      );
    },
    [prefs.customStreams, recordWatchHistory, showToast]
  );

  const playTrendingItem = useCallback(
    (item: TrendingItem, channel: Channel) => {
      const slot = getCurrentProgramForChannel(channel);
      setPlayback({
        channelId: channel.id,
        program: { ...slot, title: item.title },
        isLive: item.isLive,
        isPlaying: true,
        isMuted: false,
        customUrl: prefs.customStreams[channel.id],
      });
      recordWatchHistory(channel, item.title);
      setHubMode('livetv');
      onNavigateToLiveTvTab();
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [prefs.customStreams, recordWatchHistory, onNavigateToLiveTvTab]
  );

  const isInWatchlist = useCallback(
    (title: string) => watchlist.some((w) => w.title === title),
    [watchlist]
  );

  const toggleHeroWatchlist = useCallback(
    (slide: HeroSlide, ch: Channel) => {
      setWatchlist((prev) => {
        const exists = prev.some((w) => w.title === slide.title);
        if (exists) {
          showToast(`Removed "${slide.title}" from Watchlist`, 'info');
          return prev.filter((w) => w.title !== slide.title);
        }
        showToast(`Saved "${slide.title}" to Watchlist`, 'success');
        return [
          {
            id: `wl-${Date.now()}`,
            title: slide.title,
            channelId: ch.id,
            channelName: ch.name,
            scheduleLabel: slide.metadataLine,
            savedAt: Date.now(),
          },
          ...prev,
        ];
      });
    },
    [showToast]
  );

  const toggleEpgWatchlist = useCallback(
    (ch: Channel, slot: ProgramSlot) => {
      setWatchlist((prev) => {
        const exists = prev.some((w) => w.title === slot.title);
        if (exists) {
          showToast(`Removed "${slot.title}" from Watchlist`, 'info');
          return prev.filter((w) => w.title !== slot.title);
        }
        showToast(`Added "${slot.title}" to Watchlist`, 'success');
        return [
          {
            id: `wl-${Date.now()}`,
            title: slot.title,
            channelId: ch.id,
            channelName: ch.name,
            scheduleLabel: `${ch.name} · ${slot.genre}`,
            savedAt: Date.now(),
          },
          ...prev,
        ];
      });
    },
    [showToast]
  );

  const handleSaveCustomStream = useCallback(
    (channelId: string, url: string) => {
      const trimmed = url.trim();
      setPrefs((prev) => {
        const nextStreams = { ...prev.customStreams };
        if (trimmed) nextStreams[channelId] = trimmed;
        else delete nextStreams[channelId];
        return { ...prev, customStreams: nextStreams };
      });
      setPlayback((prev) =>
        prev && prev.channelId === channelId
          ? { ...prev, customUrl: trimmed || undefined }
          : prev
      );
      showToast(trimmed ? 'Saved custom stream URL' : 'Restored default broadcaster stream', 'success');
    },
    [showToast]
  );

  const handleChangeStreamMode = useCallback(
    (mode: StreamMode) => {
      updatePrefs({ streamMode: mode });
      showToast(
        mode === 'live-144p'
          ? 'Live 144p Video active'
          : mode === 'audio-saver'
            ? 'Audio Saver mode active (ultra-low data)'
            : 'Zero-Data broadcast visualizer mode active',
        'info'
      );
    },
    [updatePrefs, showToast]
  );

  const handleChangeQuality = useCallback(
    (q: QualityOption) => {
      updatePrefs({ selectedQuality: q });
      showToast(
        prefs.force144pLock
          ? '144p Data Saver lock active across all channels'
          : `Live TV quality set to ${q}`,
        'info'
      );
    },
    [prefs.force144pLock, updatePrefs, showToast]
  );

  const handleToggleForce144p = useCallback(
    (val: boolean) => {
      updatePrefs({
        force144pLock: val,
        selectedQuality: val ? '144p' : prefs.selectedQuality,
      });
      showToast(
        val ? '144p Zero-Data lock enabled for all TV channels' : 'Manual TV quality unlocked',
        'info'
      );
    },
    [prefs.selectedQuality, updatePrefs, showToast]
  );

  const handleChangeAudioLanguage = useCallback(
    (lang: Language) => {
      updatePrefs({ audioLanguage: lang });
      showToast(`Audio track switched to ${lang}`, 'info');
    },
    [updatePrefs, showToast]
  );

  const handleChangeAutoLockDelay = useCallback(
    (delay: AutoLockDelay) => {
      const next = updateAutoLockDelay(delay, screenLockConfig);
      setScreenLockConfig(next);
      showToast(
        delay === 'launch'
          ? 'Auto-lock set to App Launch only'
          : delay === 'immediate'
            ? 'Auto-lock set to Immediately on return'
            : delay === '60s'
              ? 'Auto-lock set to 1 minute away'
              : 'Auto-lock set to 5 minutes away',
        'info'
      );
    },
    [screenLockConfig, showToast]
  );

  const handleLockNow = useCallback(() => {
    if (screenLockConfig.enabled) {
      setLockOverlayMode('unlock');
    } else {
      setLockOverlayMode('setup');
    }
  }, [screenLockConfig.enabled]);

  return {
    channels,
    epgStatus,
    epgVersion,
    prefs,
    updatePrefs,
    watchlist,
    setWatchlist,
    watchHistory,
    setWatchHistory,
    hubMode,
    setHubMode,
    liveTvGenreFilter,
    setLiveTvGenreFilter,
    liveTvLanguageFilter,
    setLiveTvLanguageFilter,
    playback,
    setPlayback,
    currentChannel,
    currentProgram,
    miniPlayerInitialMode,
    setMiniPlayerInitialMode,
    streamStats,
    setStreamStats,
    screenLockConfig,
    setScreenLockConfig,
    lockOverlayMode,
    setLockOverlayMode,
    runRealtimeEpgSync,
    tuneToChannel,
    tuneToProgramSlot,
    playTrendingItem,
    isInWatchlist,
    toggleHeroWatchlist,
    toggleEpgWatchlist,
    handleSaveCustomStream,
    handleChangeStreamMode,
    handleChangeQuality,
    handleToggleForce144p,
    handleChangeAudioLanguage,
    handleChangeAutoLockDelay,
    handleLockNow,
  };
}

export type GeoTvController = ReturnType<typeof useGeoTvState>;

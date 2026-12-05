import React, { useEffect, useState } from 'react';
import {
  Tv,
  RefreshCw,
  HardDrive,
  Lock,
  LockKeyhole,
  ShieldCheck,
  Zap,
  Headphones,
  Radio,
  Cpu,
  Bookmark,
  Play,
  Trash2,
  KeyRound,
  Check,
  Clock,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { GeoTvController } from '../useGeoTvState';
import type { StreamMode } from '../types/tv';
import type { AutoLockDelay } from '../utils/screenLock';
import {
  cacheAllOfflineData,
  clearOfflineCache,
  getOfflineCacheStats,
  type OfflineCacheStats,
} from '../utils/offlineCache';

interface GeoTvSettingsSectionProps {
  geotv: GeoTvController;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const STREAM_MODES: Array<{
  id: StreamMode;
  label: string;
  desc: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}> = [
  { id: 'live-144p', label: 'Live 144p', desc: 'Ultra-low data video', icon: Zap },
  { id: 'audio-saver', label: 'Audio Saver', desc: 'Voice-only stream', icon: Headphones },
  { id: 'zero-data', label: 'Zero Data', desc: 'Offline visualizer', icon: Radio },
];

const AUTO_LOCK_DELAYS: Array<{ id: AutoLockDelay; label: string }> = [
  { id: 'launch', label: 'On launch' },
  { id: 'immediate', label: 'Immediately' },
  { id: '60s', label: 'After 1 min' },
  { id: '300s', label: 'After 5 min' },
];

const GROUP_CARD =
  'rounded-[22px] bg-white/85 dark:bg-[#16181F]/90 backdrop-blur-xl border border-black/[0.06] dark:border-white/[0.09] shadow-[0_6px_22px_rgba(15,23,42,0.045)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.34)] overflow-hidden';

const GeoSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={(e) => {
      e.stopPropagation();
      onChange(!checked);
    }}
    className={`relative inline-flex h-[30px] w-[52px] shrink-0 items-center rounded-full p-[3px] transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
      checked ? 'bg-[#30D158]' : 'bg-black/[0.12] dark:bg-white/[0.16]'
    }`}
  >
    <motion.span
      layout
      transition={{ type: 'spring', stiffness: 520, damping: 32 }}
      className={`h-[24px] w-[28px] rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,0.22)] block ${
        checked ? 'ml-auto' : 'ml-0'
      }`}
    />
  </button>
);

const IconBadge: React.FC<{ bg: string; children: React.ReactNode }> = ({ bg, children }) => (
  <span
    className="w-8 h-8 rounded-[10px] text-white flex items-center justify-center shrink-0 shadow-[0_3px_10px_rgba(0,0,0,0.14),inset_0_1px_0_rgba(255,255,255,0.38)]"
    style={{ background: bg }}
  >
    {children}
  </span>
);

export const GeoTvSettingsSection: React.FC<GeoTvSettingsSectionProps> = ({
  geotv,
  onShowToast,
}) => {
  const {
    channels,
    epgStatus,
    prefs,
    updatePrefs,
    watchlist,
    setWatchlist,
    watchHistory,
    setWatchHistory,
    runRealtimeEpgSync,
    tuneToChannel,
    handleToggleForce144p,
    handleChangeStreamMode,
    screenLockConfig,
    setLockOverlayMode,
    handleChangeAutoLockDelay,
    handleLockNow,
  } = geotv;

  const [cacheStats, setCacheStats] = useState<OfflineCacheStats | null>(null);
  const [isCachingOffline, setIsCachingOffline] = useState(false);

  useEffect(() => {
    getOfflineCacheStats()
      .then(setCacheStats)
      .catch(() => {});
  }, [prefs.offlineEpgCachedAt]);

  const handleCacheOffline = async () => {
    setIsCachingOffline(true);
    try {
      const stats = await cacheAllOfflineData();
      setCacheStats(stats);
      updatePrefs({ offlineEpgCachedAt: stats.epgCachedAt });
      onShowToast(
        `Cached ${stats.cachedProgramCount.toLocaleString()} EPG shows (~${stats.estimatedSizeKB} KB) for offline browsing`,
        'success'
      );
    } catch {
      onShowToast('Could not refresh offline EPG cache', 'error');
    } finally {
      setIsCachingOffline(false);
    }
  };

  const handleClearOffline = async () => {
    await clearOfflineCache();
    setCacheStats({
      epgCachedAt: null,
      cachedProgramCount: 0,
      cachedAssetCount: 0,
      estimatedSizeKB: 0,
    });
    updatePrefs({ offlineEpgCachedAt: null });
    onShowToast('Cleared GeoTV offline EPG cache', 'info');
  };

  const isSyncing = epgStatus.state === 'syncing';

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 space-y-5 pb-12 select-none">
      {/* ===================================================================== */}
      {/* 1. LIVE TV STREAM ENGINE                                              */}
      {/* ===================================================================== */}
      <section className="space-y-2">
        <h3 className="px-2 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[#636875] dark:text-[#8E95A5]">
          Live TV Stream Engine · {channels.length} Channels
        </h3>

        <div className={GROUP_CARD}>
          {/* Stream Mode Selector */}
          <div className="p-4 space-y-3 border-b border-black/[0.06] dark:border-white/[0.08]">
            <div className="flex items-center gap-3">
              <IconBadge bg="linear-gradient(145deg, #5E5CE6, #AF52DE)">
                <Tv size={16} />
              </IconBadge>
              <div>
                <div className="text-[14.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
                  Broadcast stream mode
                </div>
                <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0]">
                  Choose video relay, voice-only audio, or offline visualizer
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {STREAM_MODES.map((m) => {
                const Icon = m.icon;
                const active = prefs.streamMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleChangeStreamMode(m.id)}
                    className={`p-3 rounded-[14px] text-left border flex items-center gap-2.5 cursor-pointer transition-all ${
                      active
                        ? 'bg-[var(--accent-primary)]/12 border-[var(--accent-primary)] text-[#0B0C0F] dark:text-white'
                        : 'bg-black/[0.03] dark:bg-white/[0.04] border-transparent text-[#4C515E] dark:text-[#B4BAC8]'
                    }`}
                  >
                    <Icon size={16} className="shrink-0 opacity-85" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[12.5px] font-semibold truncate">{m.label}</div>
                      <div className="text-[11px] opacity-75 truncate">{m.desc}</div>
                    </div>
                    {active && <Check size={14} style={{ color: 'var(--accent-primary)' }} strokeWidth={2.75} />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Force 144p Lock */}
          <div
            onClick={() => handleToggleForce144p(!prefs.force144pLock)}
            className="px-4 py-3.5 flex items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <IconBadge bg="linear-gradient(145deg, #FF9500, #FF6B00)">
                <Zap size={15} />
              </IconBadge>
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
                  Force 144p zero-data lock
                </div>
                <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0]">
                  Locks Live TV relay to ultra-low bandwidth to prevent buffering
                </div>
              </div>
            </div>
            <GeoSwitch
              checked={prefs.force144pLock}
              onChange={handleToggleForce144p}
              label="Force 144p zero-data lock"
            />
          </div>

          {/* Low-End Device Optimization */}
          <div
            onClick={() => {
              const next = !prefs.lowEndMode;
              updatePrefs({ lowEndMode: next });
              onShowToast(
                next ? 'Low-end device optimization enabled' : 'Standard visual fidelity restored',
                'info'
              );
            }}
            className="px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <IconBadge bg="linear-gradient(145deg, #32ADE6, #007AFF)">
                <Cpu size={15} />
              </IconBadge>
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
                  Low-end device optimization
                </div>
                <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0]">
                  Reduces background effects and caps HLS buffer memory
                </div>
              </div>
            </div>
            <GeoSwitch
              checked={prefs.lowEndMode}
              onChange={(next) => {
                updatePrefs({ lowEndMode: next });
                onShowToast(
                  next ? 'Low-end device optimization enabled' : 'Standard visual fidelity restored',
                  'info'
                );
              }}
              label="Low-end device optimization"
            />
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 2. REAL-TIME INDIAN EPG & 7-DAY OFFLINE CACHE                         */}
      {/* ===================================================================== */}
      <section className="space-y-2">
        <h3 className="px-2 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[#636875] dark:text-[#8E95A5]">
          Live EPG &amp; Offline Guide
        </h3>

        <div className={GROUP_CARD}>
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08]">
            <div className="flex items-center gap-3 min-w-0">
              <IconBadge bg="linear-gradient(145deg, #0A84FF, #0284C7)">
                <RefreshCw size={15} className={isSyncing ? 'animate-spin' : ''} />
              </IconBadge>
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
                  Real-time Indian EPG
                </div>
                <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0] tabular-nums">
                  {epgStatus.totalProgrammes > 0
                    ? `${epgStatus.totalProgrammes.toLocaleString()} programmes across ${epgStatus.channelsWithEpg} channels`
                    : 'Sync live XMLTV guide for Indian channels'}
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => runRealtimeEpgSync(true)}
              className="h-9 px-4 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-[12.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
            >
              <RefreshCw size={13} className={isSyncing ? 'animate-spin' : ''} />
              <span>{isSyncing ? 'Syncing...' : 'Refresh EPG'}</span>
            </button>
          </div>

          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <IconBadge bg="linear-gradient(145deg, #34C759, #10B981)">
                <HardDrive size={15} />
              </IconBadge>
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
                  7-day offline EPG cache
                </div>
                <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0] tabular-nums">
                  {cacheStats && cacheStats.cachedProgramCount > 0
                    ? `${cacheStats.cachedProgramCount.toLocaleString()} shows cached (~${cacheStats.estimatedSizeKB} KB)`
                    : 'No offline guide snapshot cached yet'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isCachingOffline}
                onClick={handleCacheOffline}
                className="h-9 px-4 rounded-full text-white text-[12.5px] font-semibold cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                {isCachingOffline ? 'Caching...' : 'Cache 7-Day'}
              </button>
              {cacheStats && cacheStats.cachedProgramCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearOffline}
                  aria-label="Clear offline EPG cache"
                  className="w-9 h-9 rounded-full bg-red-500/12 text-red-600 dark:text-red-400 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 2.5. GEOTV WATCH HISTORY                                              */}
      {/* ===================================================================== */}
      <section className="space-y-2">
        <div className="px-2 flex items-center justify-between gap-2">
          <h3 className="text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[#636875] dark:text-[#8E95A5]">
            GeoTV Watch History ({watchHistory.length})
          </h3>
          {watchHistory.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setWatchHistory([]);
                onShowToast('Cleared GeoTV watch history', 'info');
              }}
              className="text-[12px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
            >
              Clear all
            </button>
          )}
        </div>

        <div className={GROUP_CARD}>
          {/* Toggle Save GeoTV Watch History */}
          <div
            onClick={() => {
              const next = !prefs.saveWatchHistory;
              updatePrefs({ saveWatchHistory: next });
              onShowToast(
                next ? 'GeoTV watch history enabled' : 'GeoTV watch history paused',
                'info'
              );
            }}
            className={`px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] ${
              watchHistory.length > 0 || true
                ? 'border-b border-black/[0.06] dark:border-white/[0.08]'
                : ''
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <IconBadge bg="linear-gradient(145deg, #FF9500, #FF2D55)">
                <Clock size={15} />
              </IconBadge>
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
                  Save Live TV watch history
                </div>
                <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0]">
                  Remember recently watched Indian TV channels &amp; shows
                </div>
              </div>
            </div>
            <GeoSwitch
              checked={prefs.saveWatchHistory}
              onChange={(next) => {
                updatePrefs({ saveWatchHistory: next });
                onShowToast(
                  next ? 'GeoTV watch history enabled' : 'GeoTV watch history paused',
                  'info'
                );
              }}
              label="Save Live TV watch history"
            />
          </div>

          {watchHistory.length === 0 ? (
            <div className="px-4 py-6 text-center">
              <p className="text-[13px] font-medium text-[#636875] dark:text-[#9DA3B0]">
                No Live TV channels watched yet. Channels you watch in GeoTV will appear here.
              </p>
            </div>
          ) : (
            <div className="max-h-[320px] overflow-y-auto divide-y divide-black/[0.06] dark:divide-white/[0.08]">
              {watchHistory.slice(0, 20).map((entry) => {
                const ch = channels.find((c) => c.id === entry.channelId);
                const diffMins = Math.max(0, Math.floor((Date.now() - entry.watchedAt) / 60000));
                const timeAgo =
                  diffMins < 1
                    ? 'Just now'
                    : diffMins < 60
                      ? `${diffMins}m ago`
                      : diffMins < 1440
                        ? `${Math.floor(diffMins / 60)}h ago`
                        : `${Math.floor(diffMins / 1440)}d ago`;

                return (
                  <div
                    key={entry.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-[10px] bg-white border border-black/[0.08] p-1 flex items-center justify-center shrink-0">
                        {entry.logoUrl ? (
                          <img
                            src={entry.logoUrl}
                            alt={entry.channelName}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <span className="text-[9px] font-bold text-[#111318] truncate">
                            {entry.channelName.slice(0, 4)}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] truncate">
                          {entry.programTitle || entry.channelName}
                        </div>
                        <div className="text-[11.5px] text-[#636875] dark:text-[#9DA3B0] truncate tabular-nums">
                          {entry.channelName} · {entry.language} · {timeAgo}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {ch && (
                        <button
                          type="button"
                          onClick={() => tuneToChannel(ch, true)}
                          className="w-8 h-8 rounded-full text-white flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                          style={{ backgroundColor: 'var(--accent-primary)' }}
                          title={`Watch ${entry.channelName}`}
                        >
                          <Play size={12} className="fill-current ml-0.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setWatchHistory((prev) => prev.filter((item) => item.id !== entry.id))
                        }
                        className="w-8 h-8 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-[#636875] dark:text-[#9DA3B0] hover:text-red-500 flex items-center justify-center cursor-pointer"
                        title="Remove from watch history"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 3. SAVED WATCHLIST                                                    */}
      {/* ===================================================================== */}
      {watchlist.length > 0 && (
        <section className="space-y-2">
          <h3 className="px-2 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[#636875] dark:text-[#8E95A5]">
            GeoTV Watchlist ({watchlist.length})
          </h3>

          <div className={`${GROUP_CARD} divide-y divide-black/[0.06] dark:divide-white/[0.08]`}>
            {watchlist.slice(0, 6).map((item) => {
              const ch = channels.find((c) => c.id === item.channelId);
              return (
                <div key={item.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Bookmark size={15} className="text-[var(--accent-primary)] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] truncate">
                        {item.title}
                      </div>
                      <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0] truncate">
                        {item.channelName}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {ch && (
                      <button
                        type="button"
                        onClick={() => tuneToChannel(ch, true)}
                        className="w-8 h-8 rounded-full text-white flex items-center justify-center cursor-pointer"
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                        title={`Watch ${ch.name}`}
                      >
                        <Play size={12} className="fill-current ml-0.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setWatchlist((prev) => prev.filter((w) => w.id !== item.id))}
                      className="w-8 h-8 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-[#636875] dark:text-[#9DA3B0] hover:text-red-500 flex items-center justify-center cursor-pointer"
                      title="Remove from watchlist"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 4. 4-DIGIT PIN SCREEN LOCK                                            */}
      {/* ===================================================================== */}
      <section className="space-y-2">
        <h3 className="px-2 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[#636875] dark:text-[#8E95A5]">
          Privacy &amp; PIN Lock
        </h3>

        <div className={GROUP_CARD}>
          <div className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <IconBadge bg="linear-gradient(145deg, #FF3B30, #FF2D55)">
                {screenLockConfig.enabled ? <ShieldCheck size={16} /> : <Lock size={16} />}
              </IconBadge>
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
                  {screenLockConfig.enabled ? '4-digit PIN lock active' : 'App PIN lock'}
                </div>
                <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0]">
                  Stored locally with salted SHA-256 hash
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {screenLockConfig.enabled ? (
                <>
                  <button
                    type="button"
                    onClick={handleLockNow}
                    className="h-8 px-3 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-[12px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] flex items-center gap-1 cursor-pointer"
                  >
                    <LockKeyhole size={12} />
                    <span>Lock</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLockOverlayMode('change')}
                    className="h-8 px-3 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-[12px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] flex items-center gap-1 cursor-pointer"
                  >
                    <KeyRound size={12} />
                    <span>Change</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLockOverlayMode('verify-disable')}
                    className="h-8 px-3 rounded-full bg-red-500/12 text-red-600 dark:text-red-400 text-[12px] font-semibold cursor-pointer"
                  >
                    Disable
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setLockOverlayMode('setup')}
                  className="h-9 px-4 rounded-full text-white text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <Lock size={13} />
                  <span>Enable PIN</span>
                </button>
              )}
            </div>
          </div>

          {screenLockConfig.enabled && (
            <div className="px-4 py-3.5 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2">
              <span className="text-[12.5px] font-semibold text-[#636875] dark:text-[#9DA3B0] block">
                Auto-lock timing
              </span>
              <div className="flex flex-wrap gap-2">
                {AUTO_LOCK_DELAYS.map((opt) => {
                  const active = screenLockConfig.autoLockDelay === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleChangeAutoLockDelay(opt.id)}
                      className={`h-8 px-3.5 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${
                        active
                          ? 'text-white'
                          : 'bg-black/[0.05] dark:bg-white/[0.08] text-[#4C515E] dark:text-[#B4BAC8]'
                      }`}
                      style={active ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

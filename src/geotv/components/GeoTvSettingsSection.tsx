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
} from 'lucide-react';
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
    onShowToast('Cleared GeoTv offline EPG cache', 'info');
  };

  const isSyncing = epgStatus.state === 'syncing';

  return (
    <>
      {/* ===================================================================== */}
      {/* GEOTV ULTRA LIVE TV, 7-DAY EPG & STREAM ENGINE                        */}
      {/* ===================================================================== */}
      <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-5 space-y-5">
        <div className="flex items-center gap-3.5 border-b border-[var(--m3-outline-variant)] pb-4">
          <div className="w-11 h-11 rounded-[18px] bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-[var(--accent-border)] flex items-center justify-center shrink-0">
            <Tv size={20} />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--m3-on-surface)] tracking-tight">
              GeoTv Ultra &amp; Live EPG
            </h2>
            <p className="text-xs text-[var(--m3-on-surface-variant)]">
              {channels.length} live Indian channels · 144p zero-data relay &amp; 7-day catch-up guide
            </p>
          </div>
        </div>

        {/* Stream Mode Selector */}
        <div className="space-y-2.5">
          <span className="text-xs font-bold text-[var(--m3-on-surface-variant)] block">
            Live TV Stream Mode
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {STREAM_MODES.map((m) => {
              const Icon = m.icon;
              const active = prefs.streamMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleChangeStreamMode(m.id)}
                  className={`p-3.5 rounded-[20px] text-left cursor-pointer m3-expressive-bounce border flex items-center gap-3 ${
                    active
                      ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border-[var(--accent-primary)]/40'
                      : 'm3-sub-card text-[var(--m3-on-surface)]'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-[14px] flex items-center justify-center shrink-0 ${
                      active
                        ? 'text-white'
                        : 'bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)]'
                    }`}
                    style={active ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                  >
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{m.label}</div>
                    <div className="text-[11px] opacity-80 truncate">{m.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Grouped Switches: Force 144p Lock & Low-End Device Mode */}
        <div className="m3-sub-card rounded-[24px] divide-y divide-[var(--m3-outline-variant)] overflow-hidden">
          <div className="p-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-[var(--m3-on-surface)] flex items-center gap-1.5">
                <Zap size={14} className="text-[var(--m3-primary)] shrink-0" />
                <span>Force 144p Zero-Data Lock</span>
              </div>
              <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                Locks all Live TV channels to smooth 144p relay to prevent buffering
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.force144pLock}
              onClick={() => handleToggleForce144p(!prefs.force144pLock)}
              className={`relative inline-flex h-8 w-[52px] shrink-0 items-center rounded-full border-2 transition-colors cursor-pointer ${
                prefs.force144pLock
                  ? 'border-transparent'
                  : 'bg-[var(--m3-surface-container-highest)] border-[var(--m3-outline)]'
              }`}
              style={prefs.force144pLock ? { backgroundColor: 'var(--accent-primary)' } : undefined}
            >
              <span
                className={`inline-block rounded-full transition-transform ${
                  prefs.force144pLock
                    ? 'translate-x-[22px] w-6 h-6 bg-white shadow-sm'
                    : 'translate-x-1 w-4 h-4 bg-[var(--m3-on-surface-variant)]'
                }`}
              />
            </button>
          </div>

          <div className="p-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-[var(--m3-on-surface)] flex items-center gap-1.5">
                <Cpu size={14} className="text-[var(--m3-primary)] shrink-0" />
                <span>Low-End Device Optimization</span>
              </div>
              <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                Reduces background animations and caps HLS buffer memory
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.lowEndMode}
              onClick={() => {
                const next = !prefs.lowEndMode;
                updatePrefs({ lowEndMode: next });
                onShowToast(
                  next ? 'Low-end device optimization enabled' : 'Standard visual fidelity restored',
                  'info'
                );
              }}
              className={`relative inline-flex h-8 w-[52px] shrink-0 items-center rounded-full border-2 transition-colors cursor-pointer ${
                prefs.lowEndMode
                  ? 'border-transparent'
                  : 'bg-[var(--m3-surface-container-highest)] border-[var(--m3-outline)]'
              }`}
              style={prefs.lowEndMode ? { backgroundColor: 'var(--accent-primary)' } : undefined}
            >
              <span
                className={`inline-block rounded-full transition-transform ${
                  prefs.lowEndMode
                    ? 'translate-x-[22px] w-6 h-6 bg-white shadow-sm'
                    : 'translate-x-1 w-4 h-4 bg-[var(--m3-on-surface-variant)]'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Real-Time EPG Sync & 7-Day Offline Cache Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="m3-sub-card p-4 rounded-[22px] flex flex-col justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-[var(--m3-on-surface)] flex items-center gap-1.5">
                <RefreshCw size={14} className={`text-[var(--m3-primary)] ${isSyncing ? 'animate-spin' : ''}`} />
                <span>Real-Time Indian EPG</span>
              </div>
              <p className="text-xs text-[var(--m3-on-surface-variant)] mt-1 tabular-nums">
                {epgStatus.totalProgrammes > 0
                  ? `${epgStatus.totalProgrammes.toLocaleString()} live programmes across ${epgStatus.channelsWithEpg} channels`
                  : 'Sync live XMLTV guide for Indian channels'}
              </p>
            </div>
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => runRealtimeEpgSync(true)}
              className="m3-tonal-btn min-h-[40px] px-4 text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw size={13} className={isSyncing ? 'animate-spin' : ''} />
              <span>{isSyncing ? 'Syncing EPG...' : 'Refresh Live EPG'}</span>
            </button>
          </div>

          <div className="m3-sub-card p-4 rounded-[22px] flex flex-col justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-[var(--m3-on-surface)] flex items-center gap-1.5">
                <HardDrive size={14} className="text-[var(--m3-primary)]" />
                <span>7-Day Offline EPG Cache</span>
              </div>
              <p className="text-xs text-[var(--m3-on-surface-variant)] mt-1 tabular-nums">
                {cacheStats && cacheStats.cachedProgramCount > 0
                  ? `${cacheStats.cachedProgramCount.toLocaleString()} shows cached (~${cacheStats.estimatedSizeKB} KB)`
                  : 'No offline EPG snapshot cached yet'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isCachingOffline}
                onClick={handleCacheOffline}
                className="flex-1 m3-filled-btn min-h-[40px] px-3.5 text-xs cursor-pointer disabled:opacity-60"
              >
                {isCachingOffline ? 'Caching...' : 'Cache 7-Day EPG'}
              </button>
              {cacheStats && cacheStats.cachedProgramCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearOffline}
                  className="min-h-[40px] px-3 rounded-full bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] hover:text-red-500 text-xs font-bold cursor-pointer"
                  title="Clear offline EPG cache"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* GeoTv Saved Watchlist */}
        {watchlist.length > 0 && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--m3-on-surface-variant)] flex items-center gap-1.5">
                <Bookmark size={13} className="text-[var(--m3-primary)]" />
                <span>GeoTv Watchlist ({watchlist.length})</span>
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {watchlist.slice(0, 6).map((item) => {
                const ch = channels.find((c) => c.id === item.channelId);
                return (
                  <div
                    key={item.id}
                    className="m3-sub-card p-3 rounded-[18px] flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--m3-on-surface)] truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                        {item.channelName}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {ch && (
                        <button
                          type="button"
                          onClick={() => tuneToChannel(ch, true)}
                          className="w-8 h-8 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center cursor-pointer"
                          title={`Watch ${ch.name}`}
                        >
                          <Play size={12} className="fill-current ml-0.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setWatchlist((prev) => prev.filter((w) => w.id !== item.id))
                        }
                        className="w-8 h-8 rounded-full bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] hover:text-red-500 flex items-center justify-center cursor-pointer"
                        title="Remove from watchlist"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* APP PRIVACY & 4-DIGIT PIN SCREEN LOCK                                 */}
      {/* ===================================================================== */}
      <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-5 space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--m3-outline-variant)] pb-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-[18px] bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-[var(--accent-border)] flex items-center justify-center shrink-0">
              {screenLockConfig.enabled ? <ShieldCheck size={20} /> : <Lock size={20} />}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--m3-on-surface)] tracking-tight">
                App PIN Lock
              </h2>
              <p className="text-xs text-[var(--m3-on-surface-variant)]">
                {screenLockConfig.enabled
                  ? '4-digit salted SHA-256 screen lock is active'
                  : 'Protect Live TV, subscriptions & history with a 4-digit PIN'}
              </p>
            </div>
          </div>

          {screenLockConfig.enabled && (
            <button
              type="button"
              onClick={handleLockNow}
              className="m3-tonal-btn min-h-[40px] px-4 text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <LockKeyhole size={14} />
              <span>Lock Now</span>
            </button>
          )}
        </div>

        <div className="m3-sub-card p-4 rounded-[22px] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-[var(--m3-on-surface)]">
                {screenLockConfig.enabled ? 'PIN protection enabled' : 'Set up 4-digit PIN'}
              </div>
              <div className="text-xs text-[var(--m3-on-surface-variant)]">
                Stored locally with salted SHA-256 hash — never leaves this device
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {screenLockConfig.enabled ? (
                <>
                  <button
                    type="button"
                    onClick={() => setLockOverlayMode('change')}
                    className="m3-tonal-btn min-h-[38px] px-4 text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <KeyRound size={13} />
                    <span>Change PIN</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLockOverlayMode('verify-disable')}
                    className="min-h-[38px] px-4 rounded-full bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] hover:text-red-500 text-xs font-bold cursor-pointer"
                  >
                    Disable
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setLockOverlayMode('setup')}
                  className="m3-filled-btn min-h-[40px] px-5 text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Lock size={13} />
                  <span>Enable PIN Lock</span>
                </button>
              )}
            </div>
          </div>

          {screenLockConfig.enabled && (
            <div className="pt-3 border-t border-[var(--m3-outline-variant)] space-y-2">
              <span className="text-xs font-bold text-[var(--m3-on-surface-variant)] block">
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
                      className={`h-9 px-3.5 rounded-full text-xs font-bold cursor-pointer m3-expressive-bounce ${
                        active
                          ? 'm3-filled-btn'
                          : 'bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
                      }`}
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
    </>
  );
};

import React from 'react';
import {
  Tv,
  Trophy,
  RefreshCw,
  Radio,
} from 'lucide-react';
import { motion } from 'motion/react';
import { LiveTVScreen } from '../geotv/components/LiveTVScreen';
import type { GeoTvController, LiveTvHubMode } from '../geotv/useGeoTvState';
import { TvView } from './TvView';

interface GeoTvHubViewProps {
  geotv: GeoTvController;
  showToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onEnterMiniPlayer?: () => void;
}

const HUB_MODES: Array<{
  id: LiveTvHubMode;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}> = [
  { id: 'livetv', label: 'Live TV', icon: Tv },
  { id: 'cricfy', label: 'Sports', icon: Trophy },
];

export const GeoTvHubView: React.FC<GeoTvHubViewProps> = ({
  geotv,
  showToast,
  onEnterMiniPlayer,
}) => {
  const {
    channels,
    epgStatus,
    epgVersion,
    prefs,
    hubMode,
    setHubMode,
    liveTvGenreFilter,
    liveTvLanguageFilter,
    playback,
    setPlayback,
    currentChannel,
    currentProgram,
    setStreamStats,
    runRealtimeEpgSync,
    tuneToChannel,
    tuneToProgramSlot,
    isInWatchlist,
    toggleEpgWatchlist,
    handleSaveCustomStream,
    handleChangeStreamMode,
    handleChangeQuality,
    handleToggleForce144p,
    handleChangeAudioLanguage,
  } = geotv;

  const isSyncing = epgStatus.state === 'syncing';
  const effectiveHubMode: 'livetv' | 'cricfy' =
    hubMode === 'cricfy' ? 'cricfy' : 'livetv';

  const isWatchScreenOpen = effectiveHubMode === 'livetv' && Boolean(playback);

  return (
    <div className="w-full min-h-screen bg-[#F8F9FA] dark:bg-[#0B0D11] text-[#111318] dark:text-[#F1F3F4] animate-fade-in">
      {/* ===================================================================== */}
      {/* GOOGLE TV × JIOTV TOP NAVIGATION BAR (hidden on dedicated Watch screen) */}
      {/* ===================================================================== */}
      {!isWatchScreenOpen && (
      <header className="liquid-glass-header w-full border-b border-black/[0.07] dark:border-white/[0.08] bg-white/85 dark:bg-[#0B0D11]/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Google TV High-Contrast Navigation Tabs */}
          <nav
            role="tablist"
            aria-label="Live TV sections"
            className="flex items-center gap-1 overflow-x-auto no-scrollbar"
          >
            {HUB_MODES.map((m) => {
              const Icon = m.icon;
              const isActive = effectiveHubMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setHubMode(m.id)}
                  className={`relative min-h-[40px] px-4 rounded-full text-[13px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    isActive
                      ? 'text-white dark:text-[#111318]'
                      : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#111318] dark:hover:text-[#F1F3F4]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="googleTvHubModePill"
                      transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                      className="absolute inset-0 rounded-full bg-[#111318] dark:bg-[#E8EAED]"
                    />
                  )}
                  <Icon size={14} className="relative z-10 shrink-0" />
                  <span className="relative z-10">{m.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Clean Unboxed Broadcast Metadata + Sync Action */}
          <div className="flex items-center justify-between sm:justify-end gap-3 text-xs shrink-0">
            <div className="flex items-center gap-2 text-[#5F6368] dark:text-[#9AA0A6] font-medium tabular-nums">
              <Radio
                size={13}
                className="shrink-0"
                style={{ color: 'var(--accent-primary)' }}
              />
              <span>{channels.length.toLocaleString()} channels</span>
              {epgStatus.totalProgrammes > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{epgStatus.totalProgrammes.toLocaleString()} EPG shows</span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => runRealtimeEpgSync(true)}
              disabled={isSyncing}
              className="min-h-[36px] px-3.5 rounded-full bg-black/[0.05] hover:bg-black/[0.09] dark:bg-white/[0.08] dark:hover:bg-white/[0.14] text-[12px] font-semibold text-[#111318] dark:text-[#F1F3F4] flex items-center gap-1.5 cursor-pointer disabled:opacity-55 transition-colors whitespace-nowrap shrink-0"
              title="Refresh Real-Time Indian TV EPG Guide"
            >
              <RefreshCw size={12} className={isSyncing ? 'animate-spin' : ''} />
              <span>{isSyncing ? 'Syncing' : 'Sync EPG'}</span>
            </button>
          </div>
        </div>
      </header>
      )}

      {/* ===================================================================== */}
      {/* ACTIVE LIVE TV EXPERIENCE                                             */}
      {/* ===================================================================== */}
      {effectiveHubMode === 'livetv' && (
        <LiveTVScreen
          channels={channels}
          epgStatus={epgStatus}
          epgVersion={epgVersion}
          activeChannel={currentChannel}
          activeProgram={currentProgram}
          hasActivePlayback={Boolean(playback)}
          isLive={playback?.isLive ?? true}
          isPlaying={playback?.isPlaying ?? true}
          isMuted={playback?.isMuted ?? false}
          force144pLock={prefs.force144pLock}
          selectedQuality={prefs.selectedQuality}
          streamMode={prefs.streamMode}
          audioLanguage={prefs.audioLanguage}
          lowEndMode={prefs.lowEndMode}
          customStreamUrl={
            playback?.customUrl ?? prefs.customStreams[currentChannel.id]
          }
          initialGenreFilter={liveTvGenreFilter}
          initialLanguageFilter={liveTvLanguageFilter}
          isInWatchlist={isInWatchlist}
          onRefreshEpg={() => runRealtimeEpgSync(true)}
          onTogglePlay={() =>
            setPlayback((prev) =>
              prev
                ? { ...prev, isPlaying: !prev.isPlaying }
                : {
                    channelId: currentChannel.id,
                    program: currentProgram,
                    isLive: true,
                    isPlaying: false,
                    isMuted: false,
                  }
            )
          }
          onToggleMute={() =>
            setPlayback((prev) =>
              prev
                ? { ...prev, isMuted: !prev.isMuted }
                : {
                    channelId: currentChannel.id,
                    program: currentProgram,
                    isLive: true,
                    isPlaying: true,
                    isMuted: true,
                  }
            )
          }
          onUnmuteExplicit={() =>
            setPlayback((prev) =>
              prev
                ? { ...prev, isMuted: false, isPlaying: true }
                : {
                    channelId: currentChannel.id,
                    program: currentProgram,
                    isLive: true,
                    isPlaying: true,
                    isMuted: false,
                  }
            )
          }
          onGoLive={() => tuneToChannel(currentChannel, false)}
          onChangeQuality={handleChangeQuality}
          onToggleForce144p={handleToggleForce144p}
          onChangeStreamMode={handleChangeStreamMode}
          onChangeAudioLanguage={handleChangeAudioLanguage}
          onSelectChannel={(ch) => tuneToChannel(ch, false)}
          onSelectProgramSlot={tuneToProgramSlot}
          onToggleWatchlist={toggleEpgWatchlist}
          onSaveCustomStream={handleSaveCustomStream}
          onEnterMiniPlayer={onEnterMiniPlayer}
          onClosePlayer={() => setPlayback(null)}
          onStatsUpdate={setStreamStats}
        />
      )}

      {effectiveHubMode === 'cricfy' && <TvView showToast={showToast} />}
    </div>
  );
};

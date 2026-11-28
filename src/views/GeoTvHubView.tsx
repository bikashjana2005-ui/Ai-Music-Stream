import React from 'react';
import {
  Tv,
  Compass,
  Trophy,
  Sparkles,
  RefreshCw,
  Radio,
} from 'lucide-react';
import { HomeScreen } from '../geotv/components/HomeScreen';
import { LiveTVScreen } from '../geotv/components/LiveTVScreen';
import { TierCatalogScreen } from '../geotv/components/TierCatalogScreen';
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
  { id: 'livetv', label: 'Live EPG', icon: Tv },
  { id: 'home', label: 'GeoTv Home', icon: Compass },
  { id: 'free', label: 'Free TV', icon: Sparkles },
  { id: 'cricfy', label: 'Cricfy Cricket', icon: Trophy },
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
    setStreamStats,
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
  } = geotv;

  const isSyncing = epgStatus.state === 'syncing';

  return (
    <div className="w-full min-h-screen bg-[var(--m3-surface)] text-[var(--m3-on-surface)] animate-fade-in">
      {/* ========================================================================= */}
      {/* EDGE-TO-EDGE MATERIAL 3 EXPRESSIVE UNIFIED GEOTV + CRICFY MODE SWITCHER   */}
      {/* ========================================================================= */}
      <section className="m3-edge-section border-t-0 px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Connected Segmented Mode Strip */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <div className="m3-segmented-group shrink-0">
              {HUB_MODES.map((m) => {
                const Icon = m.icon;
                const isActive = hubMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setHubMode(m.id)}
                    className={`h-9 px-3.5 sm:px-4 rounded-full text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer m3-expressive-bounce ${
                      isActive
                        ? 'm3-filled-btn'
                        : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
                    }`}
                  >
                    <Icon size={14} />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Directory & Real-Time EPG Status */}
          <div className="flex items-center justify-between sm:justify-end gap-2.5 text-xs shrink-0">
            <div className="flex items-center gap-2 text-[var(--m3-on-surface-variant)] font-medium tabular-nums">
              <Radio size={13} className="text-[var(--m3-primary)] shrink-0" />
              <span>{channels.length} Indian channels</span>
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
              className="h-8 px-3 rounded-full m3-sub-card text-[11px] font-bold text-[var(--m3-on-surface)] hover:text-[var(--m3-primary)] flex items-center gap-1.5 cursor-pointer disabled:opacity-60 m3-expressive-bounce shrink-0"
              title="Refresh Real-Time Indian TV EPG Guide"
            >
              <RefreshCw size={12} className={isSyncing ? 'animate-spin' : ''} />
              <span>{isSyncing ? 'Syncing' : 'Sync EPG'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* ACTIVE LIVE TV EXPERIENCE                                                 */}
      {/* ========================================================================= */}
      {hubMode === 'livetv' && (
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

      {hubMode === 'home' && (
        <HomeScreen
          channels={channels}
          epgStatus={epgStatus}
          epgVersion={epgVersion}
          activeChannelId={playback?.channelId ?? null}
          lowEndMode={prefs.lowEndMode}
          watchHistory={watchHistory}
          isInWatchlist={isInWatchlist}
          onSelectChannel={(ch) => tuneToChannel(ch, true)}
          onPlayTrendingItem={playTrendingItem}
          onToggleWatchlist={toggleHeroWatchlist}
          onClearWatchHistory={() => {
            setWatchHistory([]);
            showToast?.('Cleared GeoTv watch history', 'info');
          }}
          onOpenCategoryInLiveTV={(genre) => {
            setLiveTvGenreFilter(genre);
            setLiveTvLanguageFilter(null);
            setHubMode('livetv');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onOpenLanguageInLiveTV={(language) => {
            setLiveTvLanguageFilter(language);
            setLiveTvGenreFilter(null);
            setHubMode('livetv');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
        />
      )}

      {hubMode === 'free' && (
        <div className="pt-4 pb-36 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <TierCatalogScreen
            channels={channels}
            epgVersion={epgVersion}
            tier="free"
            activeChannelId={playback?.channelId ?? null}
            onSelectChannel={(ch) => tuneToChannel(ch, true)}
          />
        </div>
      )}

      {hubMode === 'cricfy' && <TvView showToast={showToast} />}
    </div>
  );
};

import React, { useState } from 'react';
import {
  Moon,
  Sun,
  Check,
  Cloud,
  Palette,
  RefreshCw,
  Zap,
  Smartphone,
  Headphones,
  Search,
  Key,
  Eye,
  EyeOff,
  Wifi,
  Gauge,
  Tv,
  Sparkles,
  Trash2,
  X,
  SlidersHorizontal,
  Layers
} from 'lucide-react';
import { motion } from 'motion/react';
import { User } from 'firebase/auth';
import { ACCENT_PRESETS } from '../utils/accentTheme';
import { YouTubeChannelProfile, PlayerEngine } from '../types';
import { MorPankhIcon } from '../components/JanmashtamiEffect';
import { GeoTvSettingsSection } from '../geotv/components/GeoTvSettingsSection';
import type { GeoTvController } from '../geotv/useGeoTvState';

interface SettingsViewProps {
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  accentThemeId: string;
  setAccentThemeId: (id: string) => void;
  customAccentHex: string;
  setCustomAccentHex: (hex: string) => void;
  youtubeApiKey: string;
  setYoutubeApiKey: (key: string) => void;
  audioQuality: string;
  setAudioQuality: (q: string) => void;
  videoQuality?: string;
  setVideoQuality?: (q: string) => void;
  autoPlayOnSelect: boolean;
  setAutoPlayOnSelect: (val: boolean) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  user?: User | null;
  onOpenAuthModal?: () => void;
  onOpenShareModal?: () => void;
  onOpenWebView?: (url?: string, title?: string) => void;
  onOpenAndroidModal?: () => void;
  onSyncGoogleAccount?: () => void;
  onSyncYouTubeAll?: () => Promise<void>;
  onSyncYouTubeSubscriptions?: () => Promise<void>;
  onSyncYouTubeLiked?: () => Promise<void>;
  onSyncYouTubePlaylists?: () => Promise<void>;
  onSyncYouTubeHistory?: () => Promise<void>;
  onOpenMobileConnectModal?: () => void;
  isYouTubeSyncing?: boolean;
  youtubeChannelProfile?: YouTubeChannelProfile | null;
  favoritesCount?: number;
  subscriptionsCount?: number;
  playlistsCount?: number;
  historyCount?: number;
  playerEngine?: PlayerEngine;
  onChangePlayerEngine?: (engine: PlayerEngine) => void;
  isDataSaverMode?: boolean;
  onToggleDataSaverMode?: (enabled: boolean) => void;
  embedded?: boolean;
  geotv?: GeoTvController;
  liquidGlassEnabled?: boolean;
  setLiquidGlassEnabled?: (val: boolean) => void;
}

type SettingsCategory = 'all' | 'video' | 'datasaver' | 'audio' | 'appearance' | 'network' | 'account' | 'storage' | 'geotv';

const GROUP_CARD =
  'liquid-glass-surface rounded-[22px] bg-white/85 dark:bg-[#16181F]/90 backdrop-blur-xl border border-black/[0.06] dark:border-white/[0.09] shadow-[0_6px_22px_rgba(15,23,42,0.045)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.34)] overflow-hidden';

const IOSSwitch: React.FC<{
  checked: boolean;
  onChange: (val: boolean) => void;
  label?: string;
  disabled?: boolean;
}> = ({ checked, onChange, label, disabled }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={(e) => {
      e.stopPropagation();
      onChange(!checked);
    }}
    className={`relative inline-flex h-[30px] w-[52px] shrink-0 items-center rounded-full p-[3px] transition-colors duration-200 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
      checked
        ? 'bg-[#30D158]'
        : 'bg-black/[0.12] dark:bg-white/[0.16]'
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

export const SettingsView: React.FC<SettingsViewProps> = ({
  darkMode,
  setDarkMode,
  accentThemeId,
  setAccentThemeId,
  customAccentHex,
  setCustomAccentHex,
  youtubeApiKey,
  setYoutubeApiKey,
  audioQuality,
  setAudioQuality,
  setVideoQuality,
  autoPlayOnSelect,
  setAutoPlayOnSelect,
  onShowToast,
  user,
  onOpenAuthModal,
  onSyncYouTubeSubscriptions,
  onSyncYouTubeLiked,
  onSyncYouTubePlaylists,
  onSyncYouTubeHistory,
  isYouTubeSyncing = false,
  favoritesCount = 0,
  subscriptionsCount = 0,
  playlistsCount = 0,
  historyCount = 0,
  playerEngine = 'youtube',
  onChangePlayerEngine,
  isDataSaverMode = true,
  onToggleDataSaverMode,
  embedded = false,
  geotv,
  liquidGlassEnabled,
  setLiquidGlassEnabled,
}) => {
  const [localLiquidGlass, setLocalLiquidGlass] = useState<boolean>(() => {
    try {
      return localStorage.getItem('aura_liquid_glass') !== 'false';
    } catch {
      return true;
    }
  });
  const isLiquidGlassOn = liquidGlassEnabled ?? localLiquidGlass;
  const handleToggleLiquidGlass = (next: boolean) => {
    if (setLiquidGlassEnabled) {
      setLiquidGlassEnabled(next);
    } else {
      setLocalLiquidGlass(next);
      try {
        localStorage.setItem('aura_liquid_glass', String(next));
      } catch {}
      document.documentElement.classList.toggle('no-liquid-glass', !next);
    }
    onShowToast(
      next ? 'Liquid Glass design enabled' : 'Liquid Glass design turned off',
      'info'
    );
  };

  const [activeCategory, setActiveCategory] = useState<SettingsCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [equalizerPreset, setEqualizerPreset] = useState('bass');
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [tempApiKey, setTempApiKey] = useState(youtubeApiKey);
  const [isApiKeyVisible, setIsApiKeyVisible] = useState(false);

  const [videoQualityMobile, setVideoQualityMobile] = useState<'auto' | 'higher' | 'data_saver'>(() => {
    return (localStorage.getItem('aura_video_quality_mobile') as 'auto' | 'higher' | 'data_saver') || 'auto';
  });
  const [videoQualityWifi, setVideoQualityWifi] = useState<'auto' | 'higher' | 'data_saver'>(() => {
    return (localStorage.getItem('aura_video_quality_wifi') as 'auto' | 'higher' | 'data_saver') || 'higher';
  });

  const [dataSavingMode, setDataSavingMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('aura_data_saving_mode');
    return saved !== null ? saved === 'true' : isDataSaverMode;
  });
  const [reduceVideoQuality, setReduceVideoQuality] = useState<boolean>(() => {
    const saved = localStorage.getItem('aura_ds_reduce_video');
    return saved !== null ? saved === 'true' : false;
  });
  const [reduceDownloadQuality, setReduceDownloadQuality] = useState<boolean>(() => {
    const saved = localStorage.getItem('aura_ds_reduce_download');
    return saved !== null ? saved === 'true' : true;
  });
  const [reduceSmartDownloadsQuality, setReduceSmartDownloadsQuality] = useState<boolean>(() => {
    const saved = localStorage.getItem('aura_ds_reduce_smart_download');
    return saved !== null ? saved === 'true' : true;
  });
  const [mutedPlaybackInFeeds, setMutedPlaybackInFeeds] = useState<boolean>(() => {
    const saved = localStorage.getItem('aura_ds_muted_playback_wifi');
    return saved !== null ? saved === 'true' : true;
  });
  const [selectQualityEveryVideo, setSelectQualityEveryVideo] = useState<boolean>(() => {
    const saved = localStorage.getItem('aura_ds_select_quality_every');
    return saved !== null ? saved === 'true' : false;
  });

  const handleSelectMobileQuality = (mode: 'auto' | 'higher' | 'data_saver') => {
    setVideoQualityMobile(mode);
    localStorage.setItem('aura_video_quality_mobile', mode);
    if (mode === 'higher') setVideoQuality?.('1080p');
    else if (mode === 'auto') setVideoQuality?.('720p');
    else setVideoQuality?.('144p');
    const label = mode === 'auto' ? 'Auto' : mode === 'higher' ? 'Original HD (1080p)' : 'Data Saver (144p)';
    onShowToast(`Mobile quality: ${label}`, 'success');
  };

  const handleSelectWifiQuality = (mode: 'auto' | 'higher' | 'data_saver') => {
    setVideoQualityWifi(mode);
    localStorage.setItem('aura_video_quality_wifi', mode);
    if (mode === 'higher') setVideoQuality?.('1080p');
    else if (mode === 'auto') setVideoQuality?.('720p');
    else setVideoQuality?.('144p');
    const label = mode === 'auto' ? 'Auto' : mode === 'higher' ? 'Original HD (1080p)' : 'Data Saver (144p)';
    onShowToast(`Wi-Fi quality: ${label}`, 'success');
  };

  const handleToggleMainDataSaving = (val: boolean) => {
    setDataSavingMode(val);
    localStorage.setItem('aura_data_saving_mode', String(val));
    onToggleDataSaverMode?.(val);
    if (val) {
      setReduceVideoQuality(true);
      setReduceDownloadQuality(true);
      setReduceSmartDownloadsQuality(true);
      localStorage.setItem('aura_ds_reduce_video', 'true');
      localStorage.setItem('aura_ds_reduce_download', 'true');
      localStorage.setItem('aura_ds_reduce_smart_download', 'true');
      onShowToast('Data saving mode enabled', 'success');
    } else {
      onShowToast('Data saving mode disabled', 'info');
    }
  };

  const handleClearCache = () => {
    localStorage.removeItem('aura_ai_favorites');
    localStorage.removeItem('aura_ai_playlists');
    localStorage.removeItem('aura_ai_youtube_key');
    localStorage.removeItem('aura_player_width');
    localStorage.removeItem('aura_player_height');
    setShowResetConfirm(false);
    onShowToast('Local cache & playback data cleared', 'info');
  };

  const handleSaveApiKey = () => {
    setYoutubeApiKey(tempApiKey.trim());
    localStorage.setItem('aura_ai_youtube_key', tempApiKey.trim());
    onShowToast(
      tempApiKey.trim() ? 'YouTube API Key saved' : 'Using direct real-time player',
      'success'
    );
    setShowApiKeyInput(false);
  };

  const q = searchQuery.toLowerCase().trim();
  const match = (keywords: string) => !q || keywords.includes(q);

  const showVideo =
    (activeCategory === 'all' || activeCategory === 'video') &&
    match('video quality mobile wifi hd 1080p 144p playback popup player');
  const showDataSaving =
    (activeCategory === 'all' || activeCategory === 'datasaver') &&
    match('data saver bandwidth reduce download wifi muted feed');
  const showAudio =
    (activeCategory === 'all' || activeCategory === 'audio') &&
    match('audio sound bitrate equalizer bass vocal acoustic instant play');
  const showAppearance =
    (activeCategory === 'all' || activeCategory === 'appearance') &&
    match('theme dark light mode color accent palette custom hex festival liquid glass blur frosted solid design');
  const showNetwork =
    (activeCategory === 'all' || activeCategory === 'network') &&
    match('network cloudflare dns engine youtube api key privacy');
  const showAccount =
    (activeCategory === 'all' || activeCategory === 'account') &&
    match('account cloud sync youtube subscriptions liked playlists history');
  const showGeoTv =
    Boolean(geotv) &&
    (activeCategory === 'all' || activeCategory === 'geotv') &&
    match('geotv live tv epg pin lock 144p stream');
  const showStorage =
    (activeCategory === 'all' || activeCategory === 'storage') &&
    match('storage cache reset clear history app');

  const categories: Array<{ id: SettingsCategory; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'video', label: 'Video' },
    { id: 'audio', label: 'Audio' },
    { id: 'appearance', label: 'Appearance' },
    { id: 'datasaver', label: 'Data Saver' },
    { id: 'network', label: 'Engine' },
    { id: 'account', label: 'Account' },
    ...(geotv ? [{ id: 'geotv' as SettingsCategory, label: 'GeoTV' }] : []),
    { id: 'storage', label: 'Storage' },
  ];

  const hasAnySection =
    showVideo || showDataSaving || showAudio || showAppearance || showNetwork || showAccount || showGeoTv || showStorage;

  return (
    <div
      className={`w-full max-w-4xl mx-auto px-4 sm:px-6 space-y-5 select-none ${
        embedded ? 'pb-12' : 'py-5 pb-32'
      }`}
    >
      {/* iOS Search Bar + Sleek Category Strip */}
      <div className="space-y-3">
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6C7280] dark:text-[#8E95A5] pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search AI Music Stream settings..."
            className="w-full h-10 pl-10 pr-9 rounded-[14px] bg-black/[0.05] dark:bg-white/[0.08] border border-transparent focus:border-[var(--accent-primary)]/40 text-[14px] text-[#0B0C0F] dark:text-[#F5F6FA] placeholder:text-[#6C7280] dark:placeholder:text-[#8E95A5] focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/10 dark:bg-white/15 flex items-center justify-center text-[#0B0C0F] dark:text-white cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {categories.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`h-8 px-3.5 rounded-full text-[12.5px] font-semibold shrink-0 cursor-pointer transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[#0B0C0F] text-white dark:bg-white dark:text-[#0B0C0F] shadow-xs'
                    : 'bg-white/75 dark:bg-white/[0.07] text-[#4C515E] dark:text-[#A4AAB8] border border-black/[0.05] dark:border-white/[0.08] hover:text-[#0B0C0F] dark:hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {!hasAnySection && (
        <div className={`${GROUP_CARD} p-8 text-center space-y-2`}>
          <p className="text-[15px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
            No matching settings
          </p>
          <p className="text-[13px] text-[#5C606C] dark:text-[#9DA3B0]">
            Try searching for video, audio, dark mode, or sync.
          </p>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 1. VIDEO PLAYBACK QUALITY                                             */}
      {/* ===================================================================== */}
      {showVideo && (
        <section className="space-y-2">
          <h3 className="px-2 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[#636875] dark:text-[#8E95A5]">
            Video Playback
          </h3>

          <div className={GROUP_CARD}>
            {/* Mobile Quality */}
            <div className="p-4 space-y-3 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center gap-3">
                <IconBadge bg="linear-gradient(145deg, #FF3B30, #FF2D55)">
                  <Tv size={16} />
                </IconBadge>
                <div className="min-w-0">
                  <div className="text-[14.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
                    Mobile network quality
                  </div>
                  <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0]">
                    Preferred resolution on cellular data
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'auto', title: 'Auto', sub: 'Balanced' },
                  { id: 'higher', title: 'Original HD', sub: '1080p' },
                  { id: 'data_saver', title: 'Saver', sub: '144p' },
                ].map((opt) => {
                  const selected = videoQualityMobile === opt.id;
                  return (
                    <button
                      key={`mob-${opt.id}`}
                      type="button"
                      onClick={() => handleSelectMobileQuality(opt.id as 'auto' | 'higher' | 'data_saver')}
                      className={`px-3 py-2.5 rounded-[14px] text-left transition-all cursor-pointer border ${
                        selected
                          ? 'bg-[var(--accent-primary)]/12 border-[var(--accent-primary)] text-[#0B0C0F] dark:text-white'
                          : 'bg-black/[0.03] dark:bg-white/[0.04] border-transparent text-[#4C515E] dark:text-[#B4BAC8] hover:bg-black/[0.05] dark:hover:bg-white/[0.07]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[12.5px] font-semibold truncate">{opt.title}</span>
                        {selected && <Check size={13} style={{ color: 'var(--accent-primary)' }} strokeWidth={2.75} />}
                      </div>
                      <span className="text-[11px] opacity-75 block mt-0.5">{opt.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Wi-Fi Quality */}
            <div className="p-4 space-y-3 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center gap-3">
                <IconBadge bg="linear-gradient(145deg, #007AFF, #5856D6)">
                  <Wifi size={16} />
                </IconBadge>
                <div className="min-w-0">
                  <div className="text-[14.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
                    Wi-Fi quality
                  </div>
                  <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0]">
                    Original real-time streaming quality on Wi-Fi
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'auto', title: 'Auto', sub: 'Balanced' },
                  { id: 'higher', title: 'Original HD', sub: '1080p' },
                  { id: 'data_saver', title: 'Saver', sub: '144p' },
                ].map((opt) => {
                  const selected = videoQualityWifi === opt.id;
                  return (
                    <button
                      key={`wifi-${opt.id}`}
                      type="button"
                      onClick={() => handleSelectWifiQuality(opt.id as 'auto' | 'higher' | 'data_saver')}
                      className={`px-3 py-2.5 rounded-[14px] text-left transition-all cursor-pointer border ${
                        selected
                          ? 'bg-[var(--accent-primary)]/12 border-[var(--accent-primary)] text-[#0B0C0F] dark:text-white'
                          : 'bg-black/[0.03] dark:bg-white/[0.04] border-transparent text-[#4C515E] dark:text-[#B4BAC8] hover:bg-black/[0.05] dark:hover:bg-white/[0.07]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[12.5px] font-semibold truncate">{opt.title}</span>
                        {selected && <Check size={13} style={{ color: 'var(--accent-primary)' }} strokeWidth={2.75} />}
                      </div>
                      <span className="text-[11px] opacity-75 block mt-0.5">{opt.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quality Selector Popup Toggle */}
            <div
              onClick={() => {
                const nextVal = !selectQualityEveryVideo;
                setSelectQualityEveryVideo(nextVal);
                if (nextVal) {
                  localStorage.removeItem('aura_skip_quality_prompt');
                  localStorage.setItem('aura_ds_select_quality_every', 'true');
                  onShowToast('Quality selector prompt enabled', 'success');
                } else {
                  localStorage.setItem('aura_skip_quality_prompt', 'true');
                  localStorage.setItem('aura_ds_select_quality_every', 'false');
                  onShowToast('Direct real-time play enabled', 'info');
                }
              }}
              className="px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <IconBadge bg="linear-gradient(145deg, #AF52DE, #5E5CE6)">
                  <SlidersHorizontal size={15} />
                </IconBadge>
                <div className="min-w-0">
                  <div className="text-[14.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] truncate">
                    Ask quality before playing
                  </div>
                  <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0] truncate">
                    Off plays original video immediately on tap
                  </div>
                </div>
              </div>
              <IOSSwitch
                checked={selectQualityEveryVideo}
                label="Ask quality before playing"
                onChange={(val) => {
                  setSelectQualityEveryVideo(val);
                  if (val) {
                    localStorage.removeItem('aura_skip_quality_prompt');
                    localStorage.setItem('aura_ds_select_quality_every', 'true');
                    onShowToast('Quality selector prompt enabled', 'success');
                  } else {
                    localStorage.setItem('aura_skip_quality_prompt', 'true');
                    localStorage.setItem('aura_ds_select_quality_every', 'false');
                    onShowToast('Direct real-time play enabled', 'info');
                  }
                }}
              />
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 2. AUDIO & EQUALIZER                                                  */}
      {/* ===================================================================== */}
      {showAudio && (
        <section className="space-y-2">
          <h3 className="px-2 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[#636875] dark:text-[#8E95A5]">
            Sound &amp; Audio
          </h3>

          <div className={GROUP_CARD}>
            {/* Bitrate Selector */}
            <div className="p-4 space-y-3 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <IconBadge bg="linear-gradient(145deg, #FF2D55, #FF6482)">
                    <Headphones size={16} />
                  </IconBadge>
                  <div className="min-w-0">
                    <div className="text-[14.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
                      Audio stream bitrate
                    </div>
                    <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0]">
                      Choose fidelity for music playback
                    </div>
                  </div>
                </div>
                <span className="font-mono text-[12px] font-semibold text-[#636875] dark:text-[#9DA3B0] tabular-nums shrink-0">
                  {audioQuality}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { q: '128k', label: '128 kbps', sub: 'Saver' },
                  { q: '192k', label: '192 kbps', sub: 'Standard' },
                  { q: '256k', label: '256 kbps', sub: 'High-Res' },
                  { q: '320k', label: '320 kbps', sub: 'Studio' },
                ].map((item) => {
                  const selected = audioQuality === item.q;
                  return (
                    <button
                      key={`bit-${item.q}`}
                      type="button"
                      onClick={() => {
                        setAudioQuality(item.q);
                        onShowToast(`Audio bitrate set to ${item.label}`, 'success');
                      }}
                      className={`px-3 py-2.5 rounded-[14px] text-left cursor-pointer border transition-all ${
                        selected
                          ? 'bg-[var(--accent-primary)]/12 border-[var(--accent-primary)] text-[#0B0C0F] dark:text-white'
                          : 'bg-black/[0.03] dark:bg-white/[0.04] border-transparent text-[#4C515E] dark:text-[#B4BAC8] hover:bg-black/[0.05] dark:hover:bg-white/[0.07]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[12px] font-bold tabular-nums">{item.label}</span>
                        {selected && <Check size={13} style={{ color: 'var(--accent-primary)' }} strokeWidth={2.75} />}
                      </div>
                      <span className="text-[11px] opacity-75 block mt-0.5">{item.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Instant Play Switch */}
            <div
              onClick={() => {
                const next = !autoPlayOnSelect;
                setAutoPlayOnSelect(next);
                onShowToast(next ? 'Instant play on tap enabled' : 'Auto-play disabled', 'info');
              }}
              className="px-4 py-3.5 flex items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
            >
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
                  Instant play on tap
                </div>
                <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0]">
                  Begin streaming immediately when selecting a track
                </div>
              </div>
              <IOSSwitch
                checked={autoPlayOnSelect}
                label="Instant play on tap"
                onChange={(next) => {
                  setAutoPlayOnSelect(next);
                  onShowToast(next ? 'Instant play enabled' : 'Auto-play disabled', 'info');
                }}
              />
            </div>

            {/* Equalizer Presets */}
            <div className="p-4 space-y-2.5">
              <span className="text-[13px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] block">
                Equalizer preset
              </span>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                {[
                  { id: 'bass', label: 'Bass Boost' },
                  { id: 'vocal', label: 'Vocal Clarity' },
                  { id: 'acoustic', label: 'Acoustic' },
                  { id: 'club', label: 'Club EDM' },
                  { id: 'flat', label: 'Flat Studio' },
                ].map((eq) => {
                  const selected = equalizerPreset === eq.id;
                  return (
                    <button
                      key={eq.id}
                      type="button"
                      onClick={() => {
                        setEqualizerPreset(eq.id);
                        onShowToast(`Equalizer: ${eq.label}`, 'success');
                      }}
                      className={`h-8 px-3.5 rounded-full text-[12.5px] font-semibold shrink-0 cursor-pointer transition-colors whitespace-nowrap ${
                        selected
                          ? 'text-white'
                          : 'bg-black/[0.05] dark:bg-white/[0.07] text-[#4C515E] dark:text-[#B4BAC8]'
                      }`}
                      style={selected ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                    >
                      {eq.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 3. APPEARANCE & THEME                                                 */}
      {/* ===================================================================== */}
      {showAppearance && (
        <section className="space-y-2">
          <h3 className="px-2 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[#636875] dark:text-[#8E95A5]">
            Appearance
          </h3>

          <div className={GROUP_CARD}>
            {/* Dark / Light Mode Segmented Cards */}
            <div className="p-4 space-y-3 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center gap-3">
                <IconBadge bg="linear-gradient(145deg, #5856D6, #007AFF)">
                  <Palette size={16} />
                </IconBadge>
                <div>
                  <div className="text-[14.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
                    Display theme
                  </div>
                  <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0]">
                    Switch between Light and Dark surfaces
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setDarkMode(false);
                    onShowToast('Light Mode enabled', 'info');
                  }}
                  className={`p-3 rounded-[16px] border flex items-center gap-3 cursor-pointer transition-all ${
                    !darkMode
                      ? 'bg-[var(--accent-primary)]/12 border-[var(--accent-primary)] text-[#0B0C0F] dark:text-white'
                      : 'bg-black/[0.03] dark:bg-white/[0.04] border-transparent text-[#4C515E] dark:text-[#B4BAC8]'
                  }`}
                >
                  <span className="w-9 h-9 rounded-[11px] bg-white text-amber-500 border border-black/10 flex items-center justify-center shrink-0">
                    <Sun size={17} />
                  </span>
                  <div className="text-left min-w-0">
                    <span className="text-[13.5px] font-semibold block truncate">Light</span>
                    <span className="text-[11px] opacity-75 block truncate">Crisp daytime</span>
                  </div>
                  {!darkMode && <Check size={15} className="ml-auto shrink-0" style={{ color: 'var(--accent-primary)' }} />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDarkMode(true);
                    onShowToast('Dark Mode enabled', 'info');
                  }}
                  className={`p-3 rounded-[16px] border flex items-center gap-3 cursor-pointer transition-all ${
                    darkMode
                      ? 'bg-[var(--accent-primary)]/12 border-[var(--accent-primary)] text-[#0B0C0F] dark:text-white'
                      : 'bg-black/[0.03] dark:bg-white/[0.04] border-transparent text-[#4C515E] dark:text-[#B4BAC8]'
                  }`}
                >
                  <span className="w-9 h-9 rounded-[11px] bg-[#14161D] text-indigo-300 border border-white/10 flex items-center justify-center shrink-0">
                    <Moon size={17} />
                  </span>
                  <div className="text-left min-w-0">
                    <span className="text-[13.5px] font-semibold block truncate">Dark</span>
                    <span className="text-[11px] opacity-75 block truncate">OLED obsidian</span>
                  </div>
                  {darkMode && <Check size={15} className="ml-auto shrink-0" style={{ color: 'var(--accent-primary)' }} />}
                </button>
              </div>
            </div>

            {/* Liquid Glass Design Toggle */}
            <div
              onClick={() => handleToggleLiquidGlass(!isLiquidGlassOn)}
              className="px-4 py-3.5 flex items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <IconBadge bg="linear-gradient(145deg, #38BDF8, #6366F1)">
                  <Layers size={16} />
                </IconBadge>
                <div className="min-w-0">
                  <div className="text-[14.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] truncate">
                    Liquid Glass design
                  </div>
                  <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0] truncate">
                    {isLiquidGlassOn
                      ? 'Frosted translucent bars, cards & blur effects'
                      : 'Solid opaque surfaces without glass blur'}
                  </div>
                </div>
              </div>
              <IOSSwitch
                checked={isLiquidGlassOn}
                label="Toggle Liquid Glass design"
                onChange={handleToggleLiquidGlass}
              />
            </div>

            {/* Accent Color Swatches */}
            <div className="p-4 space-y-3 border-b border-black/[0.06] dark:border-white/[0.08]">
              <span className="text-[13px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] block">
                Accent tint
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {ACCENT_PRESETS.map((preset) => {
                  const selected = accentThemeId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setAccentThemeId(preset.id);
                        onShowToast(`Theme set to ${preset.name}`, 'success');
                      }}
                      style={selected ? { borderColor: preset.primary } : undefined}
                      className={`p-2.5 rounded-[14px] border flex items-center gap-2.5 cursor-pointer transition-all ${
                        selected
                          ? 'bg-black/[0.04] dark:bg-white/[0.08]'
                          : 'bg-black/[0.025] dark:bg-white/[0.035] border-transparent hover:bg-black/[0.05] dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center shadow-xs"
                        style={{ background: `linear-gradient(135deg, ${preset.primary}, ${preset.secondary})` }}
                      >
                        {selected && <Check size={12} className="text-white stroke-[3]" />}
                      </span>
                      <span className="text-[12.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] truncate">
                        {preset.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Custom Hex Row */}
              <div className="pt-2 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="color"
                    value={customAccentHex || '#d81b4a'}
                    onChange={(e) => {
                      setCustomAccentHex(e.target.value);
                      setAccentThemeId('custom');
                    }}
                    aria-label="Pick custom accent color"
                    className="w-8 h-8 rounded-[10px] cursor-pointer border border-black/15 dark:border-white/15 bg-transparent shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="text-[13px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] block truncate">
                      Custom accent color
                    </span>
                    <span className="text-[11px] font-mono text-[#636875] dark:text-[#9DA3B0]">
                      {customAccentHex || '#d81b4a'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAccentThemeId('custom');
                    onShowToast(`Applied custom tint ${customAccentHex}`, 'success');
                  }}
                  className="h-8 px-3.5 rounded-full text-white text-[12px] font-semibold cursor-pointer shrink-0"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Festival Particles Row */}
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-8 h-8 rounded-[10px] bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                  <MorPankhIcon size={18} />
                </span>
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] truncate">
                    Festival ambient effects
                  </div>
                  <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0] truncate">
                    Toggle seasonal header badge &amp; floating particles
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const current = localStorage.getItem('aura_janmashtami_particles') !== 'false';
                  const next = !current;
                  localStorage.setItem('aura_janmashtami_particles', String(next));
                  window.dispatchEvent(new Event('storage'));
                  onShowToast(next ? 'Festival particles active' : 'Festival particles paused', 'info');
                }}
                className="h-8 px-3.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-[12px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] cursor-pointer shrink-0 flex items-center gap-1.5"
              >
                <Sparkles size={13} />
                <span>Toggle</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 4. DATA SAVER                                                         */}
      {/* ===================================================================== */}
      {showDataSaving && (
        <section className="space-y-2">
          <h3 className="px-2 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[#636875] dark:text-[#8E95A5]">
            Data Saving
          </h3>

          <div className={GROUP_CARD}>
            <div
              onClick={() => handleToggleMainDataSaving(!dataSavingMode)}
              className="px-4 py-3.5 flex items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <IconBadge bg="linear-gradient(145deg, #34C759, #10B981)">
                  <Gauge size={16} />
                </IconBadge>
                <div className="min-w-0">
                  <div className="text-[14.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
                    Master data saver
                  </div>
                  <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0]">
                    Lower bandwidth across downloads and background feeds
                  </div>
                </div>
              </div>
              <IOSSwitch
                checked={dataSavingMode}
                label="Master data saver"
                onChange={handleToggleMainDataSaving}
              />
            </div>

            {[
              {
                id: 'reduceVideo',
                label: 'Prefer low-bitrate streams on cellular',
                value: reduceVideoQuality,
                toggle: (next: boolean) => {
                  setReduceVideoQuality(next);
                  localStorage.setItem('aura_ds_reduce_video', String(next));
                  onShowToast(next ? 'Cellular bitrate saver on' : 'Cellular bitrate saver off', 'info');
                },
              },
              {
                id: 'reduceDownload',
                label: 'Compact offline download size',
                value: reduceDownloadQuality,
                toggle: (next: boolean) => {
                  setReduceDownloadQuality(next);
                  localStorage.setItem('aura_ds_reduce_download', String(next));
                  onShowToast(next ? 'Compact download size enabled' : 'Standard download size', 'info');
                },
              },
              {
                id: 'reduceSmartDownload',
                label: 'Reduce smart download bitrate',
                value: reduceSmartDownloadsQuality,
                toggle: (next: boolean) => {
                  setReduceSmartDownloadsQuality(next);
                  localStorage.setItem('aura_ds_reduce_smart_download', String(next));
                  onShowToast(next ? 'Smart download saver on' : 'Smart download saver off', 'info');
                },
              },
              {
                id: 'mutedPlaybackWifi',
                label: 'Muted feed previews on Wi-Fi only',
                value: mutedPlaybackInFeeds,
                toggle: (next: boolean) => {
                  setMutedPlaybackInFeeds(next);
                  localStorage.setItem('aura_ds_muted_playback_wifi', String(next));
                  onShowToast(next ? 'Feed previews restricted to Wi-Fi' : 'Feed previews allowed everywhere', 'info');
                },
              },
            ].map((item, idx, arr) => (
              <div
                key={item.id}
                onClick={() => item.toggle(!item.value)}
                className={`px-4 py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] ${
                  idx < arr.length - 1 ? 'border-b border-black/[0.06] dark:border-white/[0.08]' : ''
                }`}
              >
                <span className="text-[14px] font-medium text-[#0B0C0F] dark:text-[#F5F6FA] pr-2">
                  {item.label}
                </span>
                <IOSSwitch checked={item.value} label={item.label} onChange={item.toggle} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 5. STREAMING ENGINE & API                                             */}
      {/* ===================================================================== */}
      {showNetwork && (
        <section className="space-y-2">
          <h3 className="px-2 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[#636875] dark:text-[#8E95A5]">
            Streaming Engine
          </h3>

          <div className={GROUP_CARD}>
            <div className="p-4 space-y-3 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <IconBadge bg="linear-gradient(145deg, #FF9500, #FF6B00)">
                    <Zap size={16} />
                  </IconBadge>
                  <div>
                    <div className="text-[14.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
                      Real-time video transport
                    </div>
                    <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0]">
                      Choose direct playback or privacy shield routing
                    </div>
                  </div>
                </div>
                <span className="text-[12px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                  Active
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'youtube' as PlayerEngine, title: 'Original Direct', desc: 'Native real-time video' },
                  { id: 'nocookie' as PlayerEngine, title: 'Privacy Shield', desc: 'No tracking cookies' },
                  { id: 'invidious' as PlayerEngine, title: 'Edge Relay', desc: 'Cloudflare route' },
                ].map((eng) => {
                  const selected = playerEngine === eng.id;
                  return (
                    <button
                      key={eng.id}
                      type="button"
                      onClick={() => {
                        onChangePlayerEngine?.(eng.id);
                        onShowToast(`Engine set to ${eng.title}`, 'success');
                      }}
                      className={`p-3 rounded-[14px] text-left border cursor-pointer transition-all ${
                        selected
                          ? 'bg-[var(--accent-primary)]/12 border-[var(--accent-primary)] text-[#0B0C0F] dark:text-white'
                          : 'bg-black/[0.03] dark:bg-white/[0.04] border-transparent text-[#4C515E] dark:text-[#B4BAC8]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-semibold">{eng.title}</span>
                        {selected && <Check size={13} style={{ color: 'var(--accent-primary)' }} strokeWidth={2.75} />}
                      </div>
                      <span className="text-[11px] opacity-75 block mt-0.5">{eng.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom API Key Row */}
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <IconBadge bg="linear-gradient(145deg, #64748B, #475569)">
                    <Key size={15} />
                  </IconBadge>
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] truncate">
                      Custom YouTube API key
                    </div>
                    <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0] truncate">
                      {youtubeApiKey ? 'Custom key active' : 'Optional for higher search quota'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowApiKeyInput((v) => !v)}
                  className="h-8 px-3.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-[12px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] cursor-pointer shrink-0"
                >
                  {showApiKeyInput ? 'Close' : youtubeApiKey ? 'Edit' : 'Set key'}
                </button>
              </div>

              {showApiKeyInput && (
                <div className="pt-2 space-y-2.5">
                  <div className="relative">
                    <input
                      type={isApiKeyVisible ? 'text' : 'password'}
                      value={tempApiKey}
                      onChange={(e) => setTempApiKey(e.target.value)}
                      placeholder="AIzaSy..."
                      className="w-full h-10 px-3.5 pr-10 rounded-[12px] bg-black/[0.045] dark:bg-white/[0.07] border border-black/[0.08] dark:border-white/[0.12] text-[12.5px] font-mono text-[#0B0C0F] dark:text-[#F5F6FA] focus:outline-none focus:border-[var(--accent-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => setIsApiKeyVisible((v) => !v)}
                      aria-label="Toggle API key visibility"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#636875] dark:text-[#9DA3B0] cursor-pointer"
                    >
                      {isApiKeyVisible ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveApiKey}
                      className="h-8 px-4 rounded-full text-white text-[12.5px] font-semibold cursor-pointer"
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                    >
                      Save key
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 6. CLOUD ACCOUNT & YOUTUBE SYNC                                       */}
      {/* ===================================================================== */}
      {showAccount && (
        <section className="space-y-2">
          <h3 className="px-2 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[#636875] dark:text-[#8E95A5]">
            Account &amp; Cloud Sync
          </h3>

          <div className={GROUP_CARD}>
            <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center gap-3 min-w-0">
                <IconBadge bg="linear-gradient(145deg, #0A84FF, #0284C7)">
                  <Cloud size={16} />
                </IconBadge>
                <div className="min-w-0">
                  <div className="text-[14.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] truncate">
                    YouTube cloud sync
                  </div>
                  <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0] truncate">
                    {user?.email && user.email !== 'bikashjana2005@gmail.com'
                      ? user.email
                      : 'Sync subscriptions, likes, playlists & watch history'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuthModal?.()}
                className="h-9 px-4 rounded-full text-white text-[12.5px] font-semibold cursor-pointer shrink-0"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Connect Account
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-black/[0.06] dark:divide-white/[0.08]">
              {[
                { label: 'Subscriptions', count: subscriptionsCount, onClick: onSyncYouTubeSubscriptions },
                { label: 'Liked', count: favoritesCount, onClick: onSyncYouTubeLiked },
                { label: 'Playlists', count: playlistsCount, onClick: onSyncYouTubePlaylists },
                { label: 'History', count: historyCount, onClick: onSyncYouTubeHistory },
              ].map((stat) => (
                <button
                  key={stat.label}
                  type="button"
                  disabled={isYouTubeSyncing}
                  onClick={() => stat.onClick?.()}
                  className="p-3.5 text-left hover:bg-black/[0.025] dark:hover:bg-white/[0.04] transition-colors cursor-pointer group disabled:opacity-60"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11.5px] font-semibold text-[#636875] dark:text-[#9DA3B0]">
                      {stat.label}
                    </span>
                    <RefreshCw
                      size={12}
                      className={`text-[#8E95A5] group-hover:text-[var(--accent-primary)] ${
                        isYouTubeSyncing ? 'animate-spin' : ''
                      }`}
                    />
                  </div>
                  <div className="text-[20px] font-bold text-[#0B0C0F] dark:text-[#F5F6FA] tabular-nums mt-0.5">
                    {stat.count}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* OPTIONAL EMBEDDED GEOTV SECTION (WHEN STANDALONE)                     */}
      {/* ===================================================================== */}
      {showGeoTv && geotv && (
        <GeoTvSettingsSection geotv={geotv} onShowToast={onShowToast} />
      )}

      {/* ===================================================================== */}
      {/* 7. STORAGE & CACHE                                                    */}
      {/* ===================================================================== */}
      {showStorage && (
        <section className="space-y-2">
          <h3 className="px-2 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[#636875] dark:text-[#8E95A5]">
            Storage &amp; Reset
          </h3>

          <div className={GROUP_CARD}>
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <IconBadge bg="linear-gradient(145deg, #FF3B30, #D70015)">
                  <Smartphone size={16} />
                </IconBadge>
                <div className="min-w-0">
                  <div className="text-[14.5px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
                    Clear local cache
                  </div>
                  <div className="text-[12px] text-[#636875] dark:text-[#9DA3B0]">
                    Resets local storage without deleting cloud backups
                  </div>
                </div>
              </div>

              {showResetConfirm ? (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleClearCache}
                    className="h-8 px-3.5 rounded-full bg-[#FF3B30] text-white text-[12px] font-semibold cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowResetConfirm(false)}
                    className="h-8 px-3.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-[12px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(true)}
                  className="h-8 px-3.5 rounded-full bg-red-500/12 text-red-600 dark:text-red-400 text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer shrink-0 hover:bg-red-500/20 transition-colors"
                >
                  <Trash2 size={13} />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

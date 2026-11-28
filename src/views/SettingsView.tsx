import React, { useState } from 'react';
import { 
  Settings, 
  Moon, 
  Sun, 
  Trash2, 
  Check, 
  Volume2, 
  Cloud, 
  LogIn, 
  LogOut,
  Sparkles, 
  Share2, 
  Copy, 
  Palette, 
  RefreshCw, 
  SlidersHorizontal,
  Zap,
  Smartphone,
  Download,
  Heart,
  Tv,
  ListMusic,
  ChevronRight,
  ChevronDown,
  CheckCheck,
  Headphones,
  Search,
  Key,
  ShieldCheck,
  Activity,
  Eye,
  EyeOff,
  Flame,
  Music2,
  Info,
  Radio,
  SlidersVertical,
  Laptop,
  CheckCircle2,
  Globe,
  Sliders,
  Database,
  Wifi,
  Gauge,
  HelpCircle,
  ExternalLink,
  Shield,
  Layers,
  CheckSquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { User } from 'firebase/auth';
import { ACCENT_PRESETS } from '../utils/accentTheme';
import { logoutUser, DEFAULT_TARGET_YOUTUBE_EMAIL, getTargetYouTubeEmail } from '../lib/firebase';
import { CloudflareConfig, YouTubeChannelProfile, PlayerEngine } from '../types';
import { getSavedCloudflareConfig, saveCloudflareConfig, measureCloudflareLatency } from '../utils/cloudflare';
import { MorPankhIcon } from '../components/JanmashtamiEffect';
import { isJanmashtamiActive } from '../utils/janmashtami';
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
}

type TabType = 'all' | 'geotv' | 'video' | 'datasaver' | 'audio' | 'appearance' | 'network' | 'account' | 'app';

/**
 * Material Design 3 Expressive Switch
 * Follows Google M3 specification:
 * - 52x32px track
 * - Interactive icon inside thumb on active state (Checkmark)
 * - Size morphing thumb: 16px when off -> 24px with checkmark when on
 */
const M3Switch: React.FC<{
  checked: boolean;
  onChange: (val: boolean) => void;
  disabled?: boolean;
}> = ({ checked, onChange, disabled }) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      style={
        checked
          ? { backgroundColor: 'var(--accent-primary)', borderColor: 'var(--accent-primary)' }
          : undefined
      }
      className={`relative inline-flex h-8 w-[52px] shrink-0 cursor-pointer rounded-full border-2 transition-all duration-200 ease-in-out focus:outline-none disabled:opacity-50 select-none ${
        checked
          ? ''
          : 'bg-[var(--m3-surface-container-highest)] border-[var(--m3-outline)]'
      }`}
    >
      <span
        style={checked ? { color: 'var(--accent-primary)' } : undefined}
        className={`pointer-events-none flex items-center justify-center rounded-full transition-all duration-200 ease-in-out ${
          checked
            ? 'h-6 w-6 translate-x-[22px] translate-y-[2px] bg-white shadow-sm'
            : 'h-4 w-4 translate-x-1.5 translate-y-1.5 bg-[var(--m3-on-surface-variant)]'
        }`}
      >
        {checked && <Check size={14} className="stroke-[3]" />}
      </span>
    </button>
  );
};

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
  videoQuality = '144p',
  setVideoQuality,
  autoPlayOnSelect,
  setAutoPlayOnSelect,
  onShowToast,
  user,
  onOpenAuthModal,
  onOpenShareModal,
  onOpenAndroidModal,
  onSyncGoogleAccount,
  onSyncYouTubeAll,
  onSyncYouTubeSubscriptions,
  onSyncYouTubeLiked,
  onSyncYouTubePlaylists,
  onSyncYouTubeHistory,
  onOpenMobileConnectModal,
  isYouTubeSyncing = false,
  youtubeChannelProfile = null,
  favoritesCount = 0,
  subscriptionsCount = 0,
  playlistsCount = 0,
  historyCount = 0,
  playerEngine = 'nocookie',
  onChangePlayerEngine,
  isDataSaverMode = true,
  onToggleDataSaverMode,
  embedded = false,
  geotv
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [equalizerPreset, setEqualizerPreset] = useState('bass');
  const [copiedLink, setCopiedLink] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [tempApiKey, setTempApiKey] = useState(youtubeApiKey);
  const [isApiKeyVisible, setIsApiKeyVisible] = useState(false);

  // Video Quality Preferences State
  const [videoQualityMobile, setVideoQualityMobile] = useState<'auto' | 'higher' | 'data_saver'>(() => {
    return (localStorage.getItem('aura_video_quality_mobile') as any) || 'data_saver';
  });
  const [videoQualityWifi, setVideoQualityWifi] = useState<'auto' | 'higher' | 'data_saver'>(() => {
    return (localStorage.getItem('aura_video_quality_wifi') as any) || 'data_saver';
  });

  const handleSelectMobileQuality = (mode: 'auto' | 'higher' | 'data_saver') => {
    setVideoQualityMobile(mode);
    localStorage.setItem('aura_video_quality_mobile', mode);
    if (mode === 'higher') setVideoQuality?.('1080p');
    else if (mode === 'auto') setVideoQuality?.('720p');
    else if (mode === 'data_saver') setVideoQuality?.('144p');
    const label = mode === 'auto' ? 'Auto (recommended)' : mode === 'higher' ? 'Higher picture quality' : 'Data saver (144p Lowest)';
    onShowToast(`Mobile Video Quality: ${label}`, 'success');
  };

  const handleSelectWifiQuality = (mode: 'auto' | 'higher' | 'data_saver') => {
    setVideoQualityWifi(mode);
    localStorage.setItem('aura_video_quality_wifi', mode);
    if (mode === 'higher') setVideoQuality?.('1080p');
    else if (mode === 'auto') setVideoQuality?.('720p');
    else if (mode === 'data_saver') setVideoQuality?.('144p');
    const label = mode === 'auto' ? 'Auto (recommended)' : mode === 'higher' ? 'Higher picture quality' : 'Data saver (144p Lowest)';
    onShowToast(`Wi-Fi Video Quality: ${label}`, 'success');
  };

  // Data Saving State
  const [dataSavingMode, setDataSavingMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('aura_data_saving_mode');
    return saved !== null ? saved === 'true' : isDataSaverMode;
  });
  const [reduceVideoQuality, setReduceVideoQuality] = useState<boolean>(() => {
    const saved = localStorage.getItem('aura_ds_reduce_video');
    return saved !== null ? saved === 'true' : true;
  });
  const [reduceDownloadQuality, setReduceDownloadQuality] = useState<boolean>(() => {
    const saved = localStorage.getItem('aura_ds_reduce_download');
    return saved !== null ? saved === 'true' : true;
  });
  const [reduceSmartDownloadsQuality, setReduceSmartDownloadsQuality] = useState<boolean>(() => {
    const saved = localStorage.getItem('aura_ds_reduce_smart_download');
    return saved !== null ? saved === 'true' : true;
  });
  const [onlyDownloadOverWifi, setOnlyDownloadOverWifi] = useState<boolean>(() => {
    const saved = localStorage.getItem('aura_ds_only_wifi_download');
    return saved !== null ? saved === 'true' : false;
  });
  const [uploadOverWifiOnly, setUploadOverWifiOnly] = useState<boolean>(() => {
    const saved = localStorage.getItem('aura_ds_upload_wifi_only');
    return saved !== null ? saved === 'true' : false;
  });
  const [mutedPlaybackInFeeds, setMutedPlaybackInFeeds] = useState<boolean>(() => {
    const saved = localStorage.getItem('aura_ds_muted_playback_wifi');
    return saved !== null ? saved === 'true' : true;
  });
  const [selectQualityEveryVideo, setSelectQualityEveryVideo] = useState<boolean>(() => {
    const saved = localStorage.getItem('aura_ds_select_quality_every');
    return saved !== null ? saved === 'true' : true;
  });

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
      onShowToast('Data saving mode activated', 'success');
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
    onShowToast(tempApiKey.trim() ? 'YouTube API Key saved' : 'Using direct YouTube streaming engine', 'success');
    setShowApiKeyInput(false);
  };

  // Search filtering
  const q = searchQuery.toLowerCase().trim();
  const showVideoQuality = (activeTab === 'all' || activeTab === 'video') && (!q || ['video', 'quality', 'preference', 'resolution', '1080p', '720p', 'mobile', 'wifi', 'wi-fi', 'higher picture', 'data saver'].some(k => k.includes(q)));
  const showDataSaving = (activeTab === 'all' || activeTab === 'datasaver') && (!q || ['data', 'saving', 'saver', 'download', 'smart download', 'wifi', 'upload', 'feed', 'monitoring', 'usage', 'reminder'].some(k => k.includes(q)));
  const showAudio = (activeTab === 'all' || activeTab === 'audio') && (!q || ['sound', 'audio', 'bitrate', 'equalizer', 'bass', 'lossless', 'quality', 'autoplay'].some(k => k.includes(q)));
  const showAppearance = (activeTab === 'all' || activeTab === 'appearance') && (!q || ['theme', 'look', 'dark', 'light', 'accent', 'color', 'hex', 'palette', 'mode'].some(k => k.includes(q)));
  const showNetwork = (activeTab === 'all' || activeTab === 'network') && (!q || ['speed', 'network', 'cloudflare', 'dns', '1.1.1.1', 'latency', 'api', 'engine', 'invidious', 'key'].some(k => k.includes(q)));
  const showAccount = (activeTab === 'all' || activeTab === 'account') && (!q || ['account', 'google', 'cloud', 'sync', 'login', 'subscriptions', 'firestore', 'backup', 'profile'].some(k => k.includes(q)));
  const showGeoTv = Boolean(geotv) && (activeTab === 'all' || activeTab === 'geotv') && (!q || ['geotv', 'live', 'tv', 'epg', '144p', 'pin', 'lock', 'security', 'offline', 'watchlist', 'catchup', 'low end'].some(k => k.includes(q)));
  const showApp = (activeTab === 'all' || activeTab === 'app') && (!q || ['app', 'android', 'apk', 'install', 'share', 'cache', 'storage', 'reset', 'clear', 'about', 'version'].some(k => k.includes(q)));

  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'all', label: 'All Settings', icon: <Layers size={14} /> },
    ...(geotv ? [{ id: 'geotv' as TabType, label: 'GeoTv & PIN Lock', icon: <Tv size={14} /> }] : []),
    { id: 'video', label: 'Video Quality', icon: <Tv size={14} /> },
    { id: 'datasaver', label: 'Data Saving', icon: <Gauge size={14} /> },
    { id: 'audio', label: 'Sound & Audio', icon: <Headphones size={14} /> },
    { id: 'appearance', label: 'Themes & Color', icon: <Palette size={14} /> },
    { id: 'network', label: 'Speed & Engine', icon: <Zap size={14} /> },
    { id: 'account', label: 'Account & Cloud', icon: <Cloud size={14} /> },
    { id: 'app', label: 'System & Cache', icon: <Smartphone size={14} /> },
  ];

  const savedMobileUser = (() => {
    try {
      const raw = localStorage.getItem('aura_mobile_auth');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const displayName = user?.displayName || savedMobileUser?.displayName || (user?.email ? user.email.split('@')[0] : 'Bikash Jana');
  const userEmail = user?.email || (savedMobileUser?.phoneNumber ? `Mobile: ${savedMobileUser.phoneNumber}` : (getTargetYouTubeEmail() || 'bikashjana2005@gmail.com'));
  const initialLetter = (displayName.trim()[0] || 'B').toUpperCase();

  return (
    <div className={`w-full space-y-2.5 animate-fade-in select-none px-0 pt-0 font-sans text-[var(--m3-on-surface)] ${embedded ? 'pb-0' : 'pb-44 sm:pb-48'}`}>

      {/* ========================================================================= */}
      {/* MATERIAL DESIGN 3 EXPRESSIVE: HEADER BAR                                  */}
      {/* ========================================================================= */}
      <div className={`m3-edge-section ${embedded ? '' : 'border-t-0'} px-4 sm:px-6 lg:px-8 py-4 sm:py-5 flex items-center justify-between gap-3`}>
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--m3-on-surface)] tracking-tight">
            Settings & preferences
          </h2>
          <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
            Personalize playback, Material You colors, data saving, and account sync.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onSyncYouTubeAll && (
            <button
              type="button"
              onClick={() => onSyncYouTubeAll()}
              disabled={isYouTubeSyncing}
              className="m3-tonal-btn min-h-[40px] px-4 text-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
              title="Sync All YouTube Data"
            >
              <RefreshCw size={14} className={isYouTubeSyncing ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">Sync all</span>
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. M3 EXPRESSIVE HERO USER PROFILE CARD (hidden when embedded in You tab) */}
      {/* ========================================================================= */}
      {!embedded && (
        <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-4 sm:py-5 transition-all">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-[22px] bg-accent-gradient text-white flex items-center justify-center font-display text-xl font-extrabold shadow-accent-glow border border-white/20 shrink-0">
                {initialLetter}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--m3-on-surface)] truncate">
                    {displayName}
                  </h2>
                  {savedMobileUser?.verified ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck size={13} /> Verified OTP
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-[var(--m3-primary)]">
                      · Cloud synced
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--m3-on-surface-variant)] truncate mt-0.5 font-medium">
                  {userEmail}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {(user || savedMobileUser) ? (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      localStorage.removeItem('aura_mobile_auth');
                      localStorage.removeItem('aura_mobile_verified');
                    } catch {}
                    await logoutUser();
                    onShowToast('Signed out of account', 'info');
                  }}
                  className="min-h-[44px] px-4 rounded-full m3-sub-card text-[var(--m3-on-surface)] hover:text-[var(--m3-primary)] text-xs font-bold m3-expressive-bounce flex items-center gap-2 cursor-pointer"
                >
                  <LogOut size={14} />
                  <span>Sign out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenAuthModal && onOpenAuthModal()}
                  className="m3-filled-btn min-h-[44px] px-5 text-xs flex items-center gap-2 cursor-pointer"
                >
                  <LogIn size={14} />
                  <span>Connect account</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* 2. M3 EXPRESSIVE SEARCH & TONAL CHIPS SECTION                             */}
      {/* ========================================================================= */}
      <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-4 space-y-3">
        {/* M3 Pill Search Bar */}
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search all settings..."
            className="w-full h-11 bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface)] text-sm pl-11 pr-10 rounded-full border border-[var(--m3-outline-variant)] focus:outline-none focus:border-[var(--accent-primary)] focus:bg-[var(--m3-surface-container-lowest)] dark:focus:bg-[var(--m3-surface-container-highest)] font-medium placeholder:text-[var(--m3-on-surface-variant)] transition-all"
          />
          <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--m3-on-surface-variant)] pointer-events-none" />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface)] flex items-center justify-center hover:opacity-80 text-xs cursor-pointer"
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>

        {/* M3 Tonal Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-2.5 border-t border-[var(--m3-outline-variant)]">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id && !searchQuery;
            return (
              <button
                type="button"
                key={`settings-tab-${tab.id}`}
                onClick={() => {
                  setActiveTab(tab.id);
                  setSearchQuery('');
                }}
                className={`min-h-[40px] px-4 rounded-full text-xs font-bold shrink-0 transition-all flex items-center gap-2 cursor-pointer m3-expressive-bounce select-none whitespace-nowrap ${
                  isActive
                    ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-[var(--accent-border)]'
                    : 'm3-sub-card text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. M3 EXPRESSIVE GROUPED PREFERENCE SECTIONS                              */}
      {/* ========================================================================= */}
      <div className="space-y-2.5">

        {/* ----------------------------------------------------------------------- */}
        {/* GROUP: VIDEO QUALITY PREFERENCES                                        */}
        {/* ----------------------------------------------------------------------- */}
        {showVideoQuality && (
          <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-5 space-y-5">
            <div className="flex items-center gap-3.5 border-b border-[var(--m3-outline-variant)] pb-4">
              <div className="w-11 h-11 rounded-[18px] bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-[var(--accent-border)] flex items-center justify-center shrink-0">
                <Tv size={20} />
              </div>
              <div>
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--m3-on-surface)] tracking-tight">
                  Video quality preferences
                </h2>
                <p className="text-xs text-[var(--m3-on-surface-variant)]">
                  Select default streaming quality for mobile networks and Wi-Fi.
                </p>
              </div>
            </div>

            {/* Mobile Video Quality */}
            <div className="space-y-2.5">
              <span className="text-xs font-bold text-[var(--m3-on-surface-variant)] block">
                Video quality on mobile networks
              </span>
              <div className="space-y-2">
                {[
                  { id: 'auto', title: 'Auto (recommended)', desc: 'Adjusts to give you the best experience for conditions' },
                  { id: 'higher', title: 'Higher picture quality (1080p)', desc: 'Uses more data' },
                  { id: 'data_saver', title: 'Data saver (144p lowest)', desc: 'Ultra-low bandwidth zero lag' },
                ].map((item) => {
                  const isSelected = videoQualityMobile === item.id;
                  return (
                    <div
                      key={`mob-qual-${item.id}`}
                      onClick={() => handleSelectMobileQuality(item.id as any)}
                      className={`p-4 rounded-[22px] border flex items-center justify-between cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[var(--m3-primary-container)]/55 border-[var(--accent-primary)]'
                          : 'm3-sub-card'
                      }`}
                    >
                      <div className="space-y-0.5 pr-3">
                        <span className="text-xs sm:text-sm font-bold text-[var(--m3-on-surface)] block">
                          {item.title}
                        </span>
                        <span className="text-xs text-[var(--m3-on-surface-variant)] block">
                          {item.desc}
                        </span>
                      </div>
                      <div
                        className="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all"
                        style={{
                          borderColor: isSelected ? 'var(--accent-primary)' : 'var(--m3-outline)'
                        }}
                      >
                        {isSelected && (
                          <div
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: 'var(--accent-primary)' }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Wi-Fi Video Quality */}
            <div className="space-y-2.5">
              <span className="text-xs font-bold text-[var(--m3-on-surface-variant)] block">
                Video quality on Wi-Fi
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'auto', title: 'Auto', desc: 'Balanced' },
                  { id: 'higher', title: 'Higher (1080p)', desc: 'Sharpest video' },
                  { id: 'data_saver', title: 'Data saver (144p)', desc: 'Fastest start' },
                ].map((item) => {
                  const isSelected = videoQualityWifi === item.id;
                  return (
                    <button
                      type="button"
                      key={`wifi-qual-${item.id}`}
                      onClick={() => handleSelectWifiQuality(item.id as any)}
                      className={`p-3.5 rounded-[20px] border text-left transition-all cursor-pointer m3-expressive-bounce ${
                        isSelected
                          ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border-[var(--accent-primary)]'
                          : 'm3-sub-card text-[var(--m3-on-surface)]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold">{item.title}</span>
                        {isSelected && <Check size={14} className="stroke-[2.75]" />}
                      </div>
                      <span className="text-[11px] opacity-80 block mt-0.5">{item.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quality Selector Popup Toggle with M3 Switch */}
            <div
              onClick={() => {
                const nextVal = !selectQualityEveryVideo;
                setSelectQualityEveryVideo(nextVal);
                if (nextVal) {
                  localStorage.removeItem('aura_skip_quality_prompt');
                  localStorage.setItem('aura_ds_select_quality_every', 'true');
                  onShowToast('Quality selector popup enabled on video tap', 'success');
                } else {
                  localStorage.setItem('aura_skip_quality_prompt', 'true');
                  localStorage.setItem('aura_ds_select_quality_every', 'false');
                  onShowToast('Quality selector popup disabled (direct play enabled)', 'info');
                }
              }}
              className="m3-sub-card p-4 rounded-[22px] flex items-center justify-between cursor-pointer"
            >
              <div className="space-y-0.5 pr-3">
                <span className="text-xs sm:text-sm font-bold text-[var(--m3-on-surface)] block">
                  Show quality selector popup on video tap
                </span>
                <span className="text-xs text-[var(--m3-on-surface-variant)] block">
                  Displays resolution options (Auto, High Quality, 144p Data Saver) before playing
                </span>
              </div>
              <M3Switch
                checked={selectQualityEveryVideo}
                onChange={(val) => {
                  setSelectQualityEveryVideo(val);
                  if (val) {
                    localStorage.removeItem('aura_skip_quality_prompt');
                    localStorage.setItem('aura_ds_select_quality_every', 'true');
                    onShowToast('Quality selector popup enabled on video tap', 'success');
                  } else {
                    localStorage.setItem('aura_skip_quality_prompt', 'true');
                    localStorage.setItem('aura_ds_select_quality_every', 'false');
                    onShowToast('Quality selector popup disabled', 'info');
                  }
                }}
              />
            </div>
          </section>
        )}

        {/* ----------------------------------------------------------------------- */}
        {/* GROUP: DATA SAVING                                                      */}
        {/* ----------------------------------------------------------------------- */}
        {showDataSaving && (
          <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-5 space-y-5">
            <div className="flex items-center gap-3.5 border-b border-[var(--m3-outline-variant)] pb-4">
              <div className="w-11 h-11 rounded-[18px] bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-[var(--accent-border)] flex items-center justify-center shrink-0">
                <Gauge size={20} />
              </div>
              <div>
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--m3-on-surface)] tracking-tight">
                  Data saving mode
                </h2>
                <p className="text-xs text-[var(--m3-on-surface-variant)]">
                  Control bandwidth, stream packet reduction, and background Wi-Fi usage.
                </p>
              </div>
            </div>

            {/* Master Data Saving Switch */}
            <div
              onClick={() => handleToggleMainDataSaving(!dataSavingMode)}
              className="m3-sub-card p-4 rounded-[22px] flex items-center justify-between cursor-pointer"
            >
              <div className="space-y-0.5 pr-3">
                <span className="text-xs sm:text-sm font-bold text-[var(--m3-on-surface)] block">
                  Master data saving mode
                </span>
                <span className="text-xs text-[var(--m3-on-surface-variant)] block">
                  Automatically enforces lowest video and audio stream bitrates
                </span>
              </div>
              <M3Switch
                checked={dataSavingMode}
                onChange={handleToggleMainDataSaving}
              />
            </div>

            {/* Granular Data Saving Controls */}
            <div className="space-y-2.5">
              <span className="text-xs font-bold text-[var(--m3-on-surface-variant)] block">
                Detailed data saving settings
              </span>
              <div className="m3-sub-card rounded-[24px] divide-y divide-[var(--m3-outline-variant)] overflow-hidden">
                {[
                  {
                    id: 'reduceVideo',
                    label: 'Reduce video stream quality (144p default)',
                    value: reduceVideoQuality,
                    toggle: (next: boolean) => {
                      setReduceVideoQuality(next);
                      localStorage.setItem('aura_ds_reduce_video', String(next));
                      onShowToast(next ? 'Video quality reduced to save data' : 'Video quality reduction off', 'info');
                    }
                  },
                  {
                    id: 'reduceDownload',
                    label: 'Reduce download quality for offline saving',
                    value: reduceDownloadQuality,
                    toggle: (next: boolean) => {
                      setReduceDownloadQuality(next);
                      localStorage.setItem('aura_ds_reduce_download', String(next));
                      onShowToast(next ? 'Download quality reduced' : 'Download quality standard', 'info');
                    }
                  },
                  {
                    id: 'reduceSmartDownload',
                    label: 'Reduce Smart downloads background bitrate',
                    value: reduceSmartDownloadsQuality,
                    toggle: (next: boolean) => {
                      setReduceSmartDownloadsQuality(next);
                      localStorage.setItem('aura_ds_reduce_smart_download', String(next));
                      onShowToast(next ? 'Smart downloads quality reduced' : 'Smart downloads quality standard', 'info');
                    }
                  },
                  {
                    id: 'mutedPlaybackWifi',
                    label: 'Muted playback in feeds over Wi-Fi only',
                    value: mutedPlaybackInFeeds,
                    toggle: (next: boolean) => {
                      setMutedPlaybackInFeeds(next);
                      localStorage.setItem('aura_ds_muted_playback_wifi', String(next));
                      onShowToast(next ? 'Feed autoplay restricted to Wi-Fi' : 'Feed autoplay allowed', 'info');
                    }
                  },
                ].map((item) => (
                  <div
                    key={`ds-setting-${item.id}`}
                    onClick={() => item.toggle(!item.value)}
                    className="px-4 py-3.5 flex items-center justify-between cursor-pointer hover:bg-[var(--m3-surface-container-high)] transition-colors"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-[var(--m3-on-surface)] pr-3">
                      {item.label}
                    </span>
                    <M3Switch
                      checked={item.value}
                      onChange={item.toggle}
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ----------------------------------------------------------------------- */}
        {/* GROUP: SOUND & AUDIO ENGINE                                             */}
        {/* ----------------------------------------------------------------------- */}
        {showAudio && (
          <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-5 space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--m3-outline-variant)] pb-4 gap-3">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-[18px] bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-[var(--accent-border)] flex items-center justify-center shrink-0">
                  <Headphones size={20} />
                </div>
                <div>
                  <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--m3-on-surface)] tracking-tight">
                    Sound & audio engine
                  </h2>
                  <p className="text-xs text-[var(--m3-on-surface-variant)]">
                    High-fidelity bitrates, acoustic presets, and instant playback.
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-[var(--m3-primary)] tabular-nums shrink-0">
                {audioQuality}
              </span>
            </div>

            {/* Bitrate Selector Grid */}
            <div className="space-y-2.5">
              <span className="text-xs font-bold text-[var(--m3-on-surface-variant)] block">
                Audio stream bitrate
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { q: '128k', label: '128 kbps', sub: 'Data saver' },
                  { q: '192k', label: '192 kbps', sub: 'Standard' },
                  { q: '256k', label: '256 kbps', sub: 'High-res' },
                  { q: '320k', label: '320 kbps', sub: 'Lossless' },
                ].map((item) => {
                  const isSelected = audioQuality === item.q;
                  return (
                    <button
                      type="button"
                      key={`bitrate-btn-${item.q}`}
                      onClick={() => {
                        setAudioQuality(item.q);
                        onShowToast(`Audio bitrate set to ${item.label}`, 'success');
                      }}
                      className={`p-3.5 rounded-[20px] text-left border transition-all cursor-pointer m3-expressive-bounce ${
                        isSelected
                          ? 'bg-[var(--m3-primary-container)] border-[var(--accent-primary)] text-[var(--m3-on-primary-container)]'
                          : 'm3-sub-card text-[var(--m3-on-surface)]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold tabular-nums">{item.label}</span>
                        {isSelected && <Check size={14} className="stroke-[2.75]" />}
                      </div>
                      <span className="text-[11px] opacity-80 block mt-0.5">{item.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Instant Play on Tap with M3 Switch */}
            <div
              onClick={() => {
                const next = !autoPlayOnSelect;
                setAutoPlayOnSelect(next);
                onShowToast(next ? 'Instant playback on click enabled' : 'Auto-play disabled', 'info');
              }}
              className="m3-sub-card p-4 rounded-[22px] flex items-center justify-between cursor-pointer"
            >
              <div className="space-y-0.5 pr-3">
                <span className="text-xs sm:text-sm font-bold text-[var(--m3-on-surface)] block">
                  Instant play on tap
                </span>
                <span className="text-xs text-[var(--m3-on-surface-variant)] block">
                  Immediately start playing video or audio when selecting any item
                </span>
              </div>
              <M3Switch
                checked={autoPlayOnSelect}
                onChange={(next) => {
                  setAutoPlayOnSelect(next);
                  onShowToast(next ? 'Instant playback enabled' : 'Auto-play disabled', 'info');
                }}
              />
            </div>

            {/* Equalizer Tuning */}
            <div className="space-y-2.5">
              <span className="text-xs font-bold text-[var(--m3-on-surface-variant)] block">
                Acoustic equalizer presets
              </span>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                {[
                  { id: 'bass', label: 'Bass Boost' },
                  { id: 'vocal', label: 'Vocal Clarity' },
                  { id: 'acoustic', label: 'Acoustic' },
                  { id: 'club', label: 'Club EDM' },
                  { id: 'flat', label: 'Flat Studio' },
                ].map((eq) => (
                  <button
                    type="button"
                    key={`eq-btn-${eq.id}`}
                    onClick={() => {
                      setEqualizerPreset(eq.id);
                      onShowToast(`Equalizer: ${eq.label}`, 'success');
                    }}
                    className={`min-h-[40px] px-4 rounded-full text-xs font-bold shrink-0 transition-all cursor-pointer m3-expressive-bounce whitespace-nowrap ${
                      equalizerPreset === eq.id
                        ? 'm3-filled-btn'
                        : 'm3-sub-card text-[var(--m3-on-surface)]'
                    }`}
                  >
                    {eq.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ----------------------------------------------------------------------- */}
        {/* GROUP: THEMES & MATERIAL YOU DYNAMIC PALETTES                           */}
        {/* ----------------------------------------------------------------------- */}
        {showAppearance && (
          <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-5 space-y-5">
            <div className="flex items-center gap-3.5 border-b border-[var(--m3-outline-variant)] pb-4">
              <div className="w-11 h-11 rounded-[18px] bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-[var(--accent-border)] flex items-center justify-center shrink-0">
                <Palette size={20} />
              </div>
              <div>
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--m3-on-surface)] tracking-tight">
                  Theme & Material You colors
                </h2>
                <p className="text-xs text-[var(--m3-on-surface-variant)]">
                  Switch Dark or Light mode and personalize your dynamic tonal palette across the entire app.
                </p>
              </div>
            </div>

            {/* Dark / Light Mode Selector */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setDarkMode(true);
                  onShowToast('Dark Mode enabled', 'info');
                }}
                className={`p-4 rounded-[24px] border text-left transition-all flex items-center gap-3 cursor-pointer m3-expressive-bounce ${
                  darkMode
                    ? 'bg-[var(--m3-primary-container)] border-[var(--accent-primary)] text-[var(--m3-on-primary-container)]'
                    : 'm3-sub-card text-[var(--m3-on-surface)]'
                }`}
              >
                <div className="w-10 h-10 rounded-[14px] bg-[#18161d] text-[#ece8f3] flex items-center justify-center shrink-0 border border-white/10">
                  <Moon size={18} />
                </div>
                <div className="min-w-0">
                  <span className="font-display text-sm font-extrabold block truncate">
                    Obsidian dark
                  </span>
                  <span className="text-[11px] opacity-80 block truncate">
                    Tonal dark surface
                  </span>
                </div>
                {darkMode && <Check size={16} className="ml-auto shrink-0 stroke-[2.75]" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  setDarkMode(false);
                  onShowToast('Light Mode enabled', 'info');
                }}
                className={`p-4 rounded-[24px] border text-left transition-all flex items-center gap-3 cursor-pointer m3-expressive-bounce ${
                  !darkMode
                    ? 'bg-[var(--m3-primary-container)] border-[var(--accent-primary)] text-[var(--m3-on-primary-container)]'
                    : 'm3-sub-card text-[var(--m3-on-surface)]'
                }`}
              >
                <div className="w-10 h-10 rounded-[14px] bg-[#faf8fc] text-amber-600 flex items-center justify-center shrink-0 border border-black/10">
                  <Sun size={18} />
                </div>
                <div className="min-w-0">
                  <span className="font-display text-sm font-extrabold block truncate">
                    Porcelain light
                  </span>
                  <span className="text-[11px] opacity-80 block truncate">
                    Daytime tonal surface
                  </span>
                </div>
                {!darkMode && <Check size={16} className="ml-auto shrink-0 stroke-[2.75]" />}
              </button>
            </div>

            {/* Material You Dynamic Palette Swatches */}
            <div className="space-y-2.5">
              <span className="text-xs font-bold text-[var(--m3-on-surface-variant)] block">
                Material You dynamic palette
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {ACCENT_PRESETS.map((preset) => {
                  const isSelected = accentThemeId === preset.id;
                  return (
                    <button
                      type="button"
                      key={`accent-btn-${preset.id}`}
                      onClick={() => {
                        setAccentThemeId(preset.id);
                        onShowToast(`Theme set to ${preset.name}`, 'success');
                      }}
                      style={
                        isSelected
                          ? { borderColor: preset.primary }
                          : undefined
                      }
                      className={`p-3.5 rounded-[22px] border text-left transition-all flex items-center gap-2.5 cursor-pointer m3-expressive-bounce ${
                        isSelected
                          ? 'bg-[var(--m3-surface-container-highest)] shadow-xs'
                          : 'm3-sub-card'
                      }`}
                    >
                      <div
                        className="w-7 h-7 rounded-[10px] shrink-0 shadow-xs border border-white/30 flex items-center justify-center"
                        style={{
                          background: `linear-gradient(135deg, ${preset.primary}, ${preset.secondary})`
                        }}
                      >
                        {isSelected && <Check size={13} className="text-white stroke-[3]" />}
                      </div>
                      <span className="text-xs font-bold text-[var(--m3-on-surface)] truncate">
                        {preset.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Hex Color Picker */}
            <div className="m3-sub-card p-4 rounded-[22px] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={customAccentHex || '#d81b4a'}
                  onChange={(e) => {
                    setCustomAccentHex(e.target.value);
                    setAccentThemeId('custom');
                  }}
                  aria-label="Pick custom accent color"
                  className="w-10 h-10 rounded-[14px] cursor-pointer border border-[var(--m3-outline-variant)] p-0.5 bg-transparent"
                />
                <div>
                  <span className="text-xs sm:text-sm font-bold text-[var(--m3-on-surface)] block">
                    Custom dynamic seed color
                  </span>
                  <span className="text-xs font-mono text-[var(--m3-on-surface-variant)]">
                    {customAccentHex || '#d81b4a'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAccentThemeId('custom');
                  onShowToast(`Applied custom color: ${customAccentHex}`, 'success');
                }}
                className="m3-filled-btn min-h-[40px] px-4 text-xs cursor-pointer shrink-0"
              >
                Apply seed
              </button>
            </div>

            {/* Janmashtami Special Festival Effect (Active until 6th September 2026) */}
            <div className="p-4 rounded-[24px] bg-gradient-to-br from-[#0c1e36] via-[#111c2a] to-[#1e1509] border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 m3-elevation-1">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-[16px] bg-amber-500/20 border border-amber-400/30 flex items-center justify-center shrink-0">
                  <MorPankhIcon size={24} />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-display text-sm font-extrabold text-white">
                      श्रीकृष्ण जन्माष्टमी विशेष
                    </span>
                    <span className="text-[11px] font-semibold text-amber-300">
                      · Active until 6 Sep 2026
                    </span>
                  </div>
                  <span className="text-xs text-zinc-300 block mt-0.5">
                    Peacock feathers, golden sparkles & Krishna bhajans
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const current = localStorage.getItem('aura_janmashtami_particles') !== 'false';
                  const next = !current;
                  localStorage.setItem('aura_janmashtami_particles', String(next));
                  window.dispatchEvent(new Event('storage'));
                  onShowToast(next ? 'Janmashtami particles active' : 'Janmashtami particles paused', 'info');
                }}
                className="min-h-[40px] px-4 rounded-full text-xs font-bold bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/40 transition-all cursor-pointer m3-expressive-bounce self-end sm:self-center shrink-0"
              >
                Toggle particles
              </button>
            </div>
          </section>
        )}

        {/* ----------------------------------------------------------------------- */}
        {/* GROUP: SPEED & NETWORK                                                  */}
        {/* ----------------------------------------------------------------------- */}
        {showNetwork && (
          <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-5 space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--m3-outline-variant)] pb-4 gap-3">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-[18px] bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-[var(--accent-border)] flex items-center justify-center shrink-0">
                  <Zap size={20} />
                </div>
                <div>
                  <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--m3-on-surface)] tracking-tight">
                    Cloudflare 1.1.1.1 & network speed
                  </h2>
                  <p className="text-xs text-[var(--m3-on-surface-variant)]">
                    Anycast edge acceleration, low latency & playback engines.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                <Wifi size={14} />
                <span>Active</span>
              </span>
            </div>

            {/* Playback Engine Selection */}
            <div className="space-y-2.5">
              <span className="text-xs font-bold text-[var(--m3-on-surface-variant)] block">
                Streaming engine
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  { id: 'youtube' as PlayerEngine, title: 'YouTube Direct', desc: 'Direct fast stream' },
                  { id: 'nocookie' as PlayerEngine, title: 'Privacy Shield', desc: 'No tracking cookies' },
                  { id: 'invidious' as PlayerEngine, title: 'Edge Mirror', desc: 'Cloudflare proxy' },
                ].map((eng) => {
                  const isSelected = playerEngine === eng.id;
                  return (
                    <button
                      type="button"
                      key={`engine-btn-${eng.id}`}
                      onClick={() => {
                        onChangePlayerEngine?.(eng.id);
                        onShowToast(`Engine set to ${eng.title}`, 'success');
                      }}
                      className={`p-4 rounded-[22px] text-left border transition-all cursor-pointer m3-expressive-bounce ${
                        isSelected
                          ? 'bg-[var(--m3-primary-container)] border-[var(--accent-primary)] text-[var(--m3-on-primary-container)]'
                          : 'm3-sub-card text-[var(--m3-on-surface)]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="font-display text-sm font-extrabold">
                          {eng.title}
                        </span>
                        {isSelected && <Check size={14} className="stroke-[2.75]" />}
                      </div>
                      <span className="text-xs opacity-80 block">
                        {eng.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional YouTube API Key Drawer */}
            <div className="m3-sub-card p-4 rounded-[22px] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Key size={16} className="text-[var(--m3-on-surface-variant)] shrink-0" />
                  <span className="text-xs sm:text-sm font-bold text-[var(--m3-on-surface)] truncate">
                    Custom YouTube API key (optional)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowApiKeyInput(!showApiKeyInput)}
                  className="min-h-[36px] px-3.5 text-xs font-bold bg-[var(--m3-surface-container-high)] hover:bg-[var(--m3-primary-container)] hover:text-[var(--m3-on-primary-container)] text-[var(--m3-on-surface)] rounded-full cursor-pointer transition-colors shrink-0"
                >
                  {showApiKeyInput ? 'Close' : youtubeApiKey ? 'Edit' : 'Configure'}
                </button>
              </div>

              {showApiKeyInput && (
                <div className="space-y-2.5 pt-3 border-t border-[var(--m3-outline-variant)]">
                  <div className="relative">
                    <input
                      type={isApiKeyVisible ? 'text' : 'password'}
                      value={tempApiKey}
                      onChange={(e) => setTempApiKey(e.target.value)}
                      placeholder="AIzaSy..."
                      className="w-full h-11 bg-[var(--m3-surface-container-high)] text-xs font-mono px-4 pr-10 rounded-[16px] border border-[var(--m3-outline-variant)] text-[var(--m3-on-surface)] focus:outline-none focus:border-[var(--accent-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => setIsApiKeyVisible(!isApiKeyVisible)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]"
                      aria-label="Toggle key visibility"
                    >
                      {isApiKeyVisible ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveApiKey}
                      className="m3-filled-btn min-h-[40px] px-5 text-xs cursor-pointer"
                    >
                      Save key
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ----------------------------------------------------------------------- */}
        {/* GROUP: ACCOUNT & CLOUD                                                  */}
        {/* ----------------------------------------------------------------------- */}
        {showAccount && (
          <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-5 space-y-5">
            <div className="flex items-center gap-3.5 border-b border-[var(--m3-outline-variant)] pb-4">
              <div className="w-11 h-11 rounded-[18px] bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-[var(--accent-border)] flex items-center justify-center shrink-0">
                <Cloud size={20} />
              </div>
              <div>
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--m3-on-surface)] tracking-tight">
                  Cloud account & sync
                </h2>
                <p className="text-xs text-[var(--m3-on-surface-variant)]">
                  Synchronize your favorites, playlists, and subscriptions across devices.
                </p>
              </div>
            </div>

            {/* Target YouTube Account Card */}
            <div className="m3-sub-card p-4 rounded-[24px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className="w-11 h-11 rounded-[16px] text-white flex items-center justify-center shadow-sm shrink-0"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33 2.78 2.78 0 0 0 1.94 2c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.33 29 29 0 0 0-.46-5.33z" />
                    <polygon fill="rgba(0,0,0,0.6)" points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-display text-sm font-extrabold text-[var(--m3-on-surface)]">
                      YouTube sync account
                    </span>
                    {user?.email && user.email !== 'bikashjana2005@gmail.com' ? (
                      <span className="text-xs font-mono font-semibold text-[var(--m3-primary)] truncate">
                        · {user.email}
                      </span>
                    ) : null}
                  </div>
                  <span className="text-xs text-[var(--m3-on-surface-variant)] block mt-0.5">
                    Direct sync for subscriptions, liked songs & playlists
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuthModal && onOpenAuthModal()}
                className="m3-filled-btn min-h-[42px] px-5 text-xs flex items-center justify-center gap-2 shrink-0 cursor-pointer"
              >
                Connect YouTube
              </button>
            </div>

            {/* Sync Counters Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => onSyncYouTubeSubscriptions?.()}
                disabled={isYouTubeSyncing}
                className="m3-sub-card m3-expressive-bounce p-4 rounded-[22px] text-left cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-[var(--m3-on-surface)]">Subscriptions</span>
                  <RefreshCw size={13} className={`text-[var(--m3-on-surface-variant)] group-hover:text-[var(--m3-primary)] ${isYouTubeSyncing ? 'animate-spin' : ''}`} />
                </div>
                <span className="font-display text-lg font-extrabold text-[var(--m3-on-surface)] tabular-nums block">
                  {subscriptionsCount}
                </span>
                <span className="text-[11px] text-[var(--m3-on-surface-variant)]">channels</span>
              </button>

              <button
                type="button"
                onClick={() => onSyncYouTubeLiked?.()}
                disabled={isYouTubeSyncing}
                className="m3-sub-card m3-expressive-bounce p-4 rounded-[22px] text-left cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-[var(--m3-on-surface)]">Liked videos</span>
                  <RefreshCw size={13} className={`text-[var(--m3-on-surface-variant)] group-hover:text-[var(--m3-primary)] ${isYouTubeSyncing ? 'animate-spin' : ''}`} />
                </div>
                <span className="font-display text-lg font-extrabold text-[var(--m3-on-surface)] tabular-nums block">
                  {favoritesCount}
                </span>
                <span className="text-[11px] text-[var(--m3-on-surface-variant)]">tracks</span>
              </button>

              <button
                type="button"
                onClick={() => onSyncYouTubePlaylists?.()}
                disabled={isYouTubeSyncing}
                className="m3-sub-card m3-expressive-bounce p-4 rounded-[22px] text-left cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-[var(--m3-on-surface)]">Playlists</span>
                  <RefreshCw size={13} className={`text-[var(--m3-on-surface-variant)] group-hover:text-[var(--m3-primary)] ${isYouTubeSyncing ? 'animate-spin' : ''}`} />
                </div>
                <span className="font-display text-lg font-extrabold text-[var(--m3-on-surface)] tabular-nums block">
                  {playlistsCount}
                </span>
                <span className="text-[11px] text-[var(--m3-on-surface-variant)]">collections</span>
              </button>

              <button
                type="button"
                onClick={() => onSyncYouTubeHistory?.()}
                disabled={isYouTubeSyncing}
                className="m3-sub-card m3-expressive-bounce p-4 rounded-[22px] text-left cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-[var(--m3-on-surface)]">History</span>
                  <RefreshCw size={13} className={`text-[var(--m3-on-surface-variant)] group-hover:text-[var(--m3-primary)] ${isYouTubeSyncing ? 'animate-spin' : ''}`} />
                </div>
                <span className="font-display text-lg font-extrabold text-[var(--m3-on-surface)] tabular-nums block">
                  {historyCount}
                </span>
                <span className="text-[11px] text-[var(--m3-on-surface-variant)]">videos</span>
              </button>
            </div>
          </section>
        )}

        {/* ----------------------------------------------------------------------- */}
        {/* GROUP: GEOTV ULTRA LIVE EPG & 4-DIGIT PIN LOCK                          */}
        {/* ----------------------------------------------------------------------- */}
        {showGeoTv && geotv && (
          <GeoTvSettingsSection geotv={geotv} onShowToast={onShowToast} />
        )}

        {/* ----------------------------------------------------------------------- */}
        {/* GROUP: APP & STORAGE                                                    */}
        {/* ----------------------------------------------------------------------- */}
        {showApp && (
          <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-5 space-y-5">
            <div className="flex items-center gap-3.5 border-b border-[var(--m3-outline-variant)] pb-4">
              <div className="w-11 h-11 rounded-[18px] bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-[var(--accent-border)] flex items-center justify-center shrink-0">
                <Smartphone size={20} />
              </div>
              <div>
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--m3-on-surface)] tracking-tight">
                  App storage & cache
                </h2>
                <p className="text-xs text-[var(--m3-on-surface-variant)]">
                  Local caching and playback history management.
                </p>
              </div>
            </div>

            {/* Clear Storage */}
            <div className="m3-sub-card p-4 rounded-[22px] flex items-center justify-between gap-3">
              <div>
                <span className="text-xs sm:text-sm font-bold text-[var(--m3-on-surface)] block">
                  Clear local cache & history
                </span>
                <span className="text-xs text-[var(--m3-on-surface-variant)]">
                  Reset local playback cache without deleting cloud records
                </span>
              </div>

              {showResetConfirm ? (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleClearCache}
                    className="m3-filled-btn min-h-[40px] px-4 text-xs cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowResetConfirm(false)}
                    className="min-h-[40px] px-4 m3-sub-card text-[var(--m3-on-surface)] text-xs font-bold rounded-full cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(true)}
                  className="m3-tonal-btn min-h-[40px] px-4 text-xs cursor-pointer shrink-0"
                >
                  Clear cache
                </button>
              )}
            </div>
          </section>
        )}

      </div>

    </div>
  );
};

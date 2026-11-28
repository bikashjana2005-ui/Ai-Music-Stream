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
}

type TabType = 'all' | 'video' | 'datasaver' | 'audio' | 'appearance' | 'network' | 'account' | 'app';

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
      className={`relative inline-flex h-8 w-[52px] shrink-0 cursor-pointer rounded-full border-2 transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50 select-none ${
        checked
          ? 'bg-rose-600 border-rose-600 dark:bg-rose-500 dark:border-rose-500'
          : 'bg-slate-200 border-slate-400 dark:bg-zinc-800 dark:border-zinc-600'
      }`}
    >
      <span
        className={`pointer-events-none flex items-center justify-center rounded-full transition-all duration-200 ease-in-out ${
          checked
            ? 'h-6 w-6 translate-x-[22px] bg-white text-rose-600 shadow-sm'
            : 'h-4 w-4 translate-x-1.5 translate-y-1 bg-slate-500 dark:bg-zinc-400'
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
  onToggleDataSaverMode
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
  const showApp = (activeTab === 'all' || activeTab === 'app') && (!q || ['app', 'android', 'apk', 'install', 'share', 'cache', 'storage', 'reset', 'clear', 'about', 'version'].some(k => k.includes(q)));

  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'all', label: 'All Settings', icon: <Layers size={14} /> },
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
    <div className="w-full space-y-2.5 animate-fade-in pb-44 sm:pb-48 select-none px-0 pt-0 font-sans">
      
      {/* ========================================================================= */}
      {/* MATERIAL DESIGN 3 EXPRESSIVE: TOP APP BAR & TITLE                         */}
      {/* ========================================================================= */}
      <div className="m3-edge-section border-t-0 px-3.5 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-rose-600 dark:text-rose-400 block">
            Material 3 Expressive
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Settings
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {onSyncYouTubeAll && (
            <button
              type="button"
              onClick={() => onSyncYouTubeAll()}
              disabled={isYouTubeSyncing}
              className="min-h-[40px] px-4 rounded-full m3-sub-card text-slate-800 dark:text-zinc-200 text-xs font-bold m3-expressive-bounce flex items-center gap-2 cursor-pointer disabled:opacity-50"
              title="Sync All YouTube Data"
            >
              <RefreshCw size={14} className={isYouTubeSyncing ? 'animate-spin text-rose-500' : ''} />
              <span className="hidden sm:inline">Sync All</span>
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. M3 EXPRESSIVE HERO USER PROFILE CARD                                   */}
      {/* ========================================================================= */}
      <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-4 sm:py-5 transition-all">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-[20px] bg-gradient-to-tr from-rose-600 via-red-600 to-amber-500 text-white flex items-center justify-center text-xl font-black shadow-lg shadow-rose-600/25 border-2 border-white/50 dark:border-white/15 shrink-0">
              {initialLetter}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                  {displayName}
                </h2>
                {savedMobileUser?.verified ? (
                  <span className="px-2.5 py-0.5 rounded-[10px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[10px] font-bold flex items-center gap-1">
                    <ShieldCheck size={11} /> Verified OTP
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-[10px] bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-rose-500/25 text-[10px] font-black uppercase tracking-wider">
                    Cloud Synced
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-zinc-400 truncate mt-0.5 font-medium">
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
                className="min-h-[44px] px-4 rounded-full m3-sub-card text-slate-800 dark:text-zinc-200 hover:text-rose-600 text-xs font-bold m3-expressive-bounce flex items-center gap-2 cursor-pointer"
              >
                <LogOut size={14} />
                <span>Sign out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuthModal && onOpenAuthModal()}
                className="min-h-[44px] px-5 rounded-full bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs font-bold shadow-md shadow-rose-600/30 m3-expressive-bounce flex items-center gap-2 cursor-pointer"
              >
                <LogIn size={14} />
                <span>Connect Account</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. M3 EXPRESSIVE SEARCH & TONAL CHIPS SECTION                             */}
      {/* ========================================================================= */}
      <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-3.5 sm:py-4 space-y-3">
        {/* M3 Search Bar */}
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search all settings..."
            className="w-full h-11 bg-[var(--m3-surface-container-lowest)] dark:bg-[var(--m3-surface-container-high)] text-slate-900 dark:text-white text-xs sm:text-sm pl-11 pr-10 rounded-[18px] border border-[var(--m3-outline-variant)] focus:outline-none focus:border-rose-500 font-medium placeholder:text-slate-500 dark:placeholder:text-zinc-500 transition-colors"
          />
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-zinc-400 pointer-events-none" />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-200 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 flex items-center justify-center hover:opacity-80 text-xs cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>

        {/* M3 Tonal Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-2 border-t border-[var(--m3-outline-variant)]">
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
                className={`min-h-[40px] px-3.5 rounded-[16px] text-xs font-bold shrink-0 transition-all flex items-center gap-2 cursor-pointer m3-expressive-bounce select-none whitespace-nowrap ${
                  isActive
                    ? 'bg-rose-600 text-white shadow-sm border border-rose-500'
                    : 'm3-sub-card text-slate-700 dark:text-zinc-300'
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
      {/* 3. M3 EXPRESSIVE GROUPED CARDS                                            */}
      {/* ========================================================================= */}
      <div className="space-y-2.5">

        {/* ----------------------------------------------------------------------- */}
        {/* GROUP: VIDEO QUALITY PREFERENCES (M3 Expressive Card)                   */}
        {/* ----------------------------------------------------------------------- */}
        {showVideoQuality && (
          <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-5">
            <div className="flex items-center gap-3.5 border-b border-[var(--m3-outline-variant)] pb-4">
              <div className="w-10 h-10 rounded-[16px] bg-[var(--m3-primary-container)] text-rose-600 dark:text-rose-300 border border-rose-500/20 flex items-center justify-center shrink-0">
                <Tv size={20} />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  Video Quality Preferences
                </h2>
                <p className="text-xs text-slate-600 dark:text-zinc-400">
                  Select default streaming quality for mobile networks and Wi-Fi.
                </p>
              </div>
            </div>

            {/* Mobile Video Quality */}
            <div className="space-y-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block">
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
                      className={`p-3.5 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                        isSelected 
                          ? 'border-rose-500 bg-rose-500/10 dark:bg-rose-500/15 shadow-xs' 
                          : 'border-slate-200/80 dark:border-white/[0.06] bg-white dark:bg-[#1a1a20] hover:bg-slate-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <div className="space-y-0.5 pr-3">
                        <span className="text-xs font-bold text-slate-900 dark:text-white block">
                          {item.title}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">
                          {item.desc}
                        </span>
                      </div>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                        isSelected ? 'border-rose-600 dark:border-rose-400' : 'border-slate-400 dark:border-zinc-500'
                      }`}>
                        {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-rose-600 dark:bg-rose-400" />}
                      </div>
                    </div>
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
              className="p-3.5 rounded-2xl bg-white dark:bg-[#1a1a20] border border-slate-200/80 dark:border-white/[0.06] flex items-center justify-between cursor-pointer hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all"
            >
              <div className="space-y-0.5 pr-3">
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  Show quality selector popup on video tap
                </span>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">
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
        {/* GROUP: DATA SAVING (M3 Expressive Card)                                 */}
        {/* ----------------------------------------------------------------------- */}
        {showDataSaving && (
          <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-5">
            <div className="flex items-center gap-3.5 border-b border-[var(--m3-outline-variant)] pb-4">
              <div className="w-10 h-10 rounded-[16px] bg-[var(--m3-primary-container)] text-rose-600 dark:text-rose-300 border border-rose-500/20 flex items-center justify-center shrink-0">
                <Gauge size={20} />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  Data Saving Mode
                </h2>
                <p className="text-xs text-slate-600 dark:text-zinc-400">
                  Control bandwidth, stream packet reduction, and background Wi-Fi usage.
                </p>
              </div>
            </div>

            {/* Master Data Saving Switch */}
            <div 
              onClick={() => handleToggleMainDataSaving(!dataSavingMode)}
              className="p-4 rounded-2xl bg-white dark:bg-[#1a1a20] border border-slate-200/80 dark:border-white/[0.06] flex items-center justify-between cursor-pointer hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all"
            >
              <div className="space-y-0.5 pr-3">
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  Master Data Saving Mode
                </span>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">
                  Automatically enforces lowest video and audio stream bitrates
                </span>
              </div>
              <M3Switch
                checked={dataSavingMode}
                onChange={handleToggleMainDataSaving}
              />
            </div>

            {/* Granular Data Saving Controls */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block">
                Detailed data saving settings
              </span>
              <div className="space-y-2">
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
                    className="p-3.5 rounded-2xl bg-white dark:bg-[#1a1a20] border border-slate-200/80 dark:border-white/[0.06] flex items-center justify-between cursor-pointer hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all"
                  >
                    <span className="text-xs font-bold text-slate-900 dark:text-white pr-3">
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
        {/* GROUP: SOUND & AUDIO ENGINE (M3 Expressive Card)                        */}
        {/* ----------------------------------------------------------------------- */}
        {showAudio && (
          <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--m3-outline-variant)] pb-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-[16px] bg-[var(--m3-primary-container)] text-rose-600 dark:text-rose-300 border border-rose-500/20 flex items-center justify-center shrink-0">
                  <Headphones size={20} />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900 dark:text-white">
                    Sound & Audio Engine
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-zinc-400">
                    High-fidelity bitrates, acoustic presets, and instant playback.
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-rose-600/15 text-rose-600 dark:text-rose-400 text-xs font-mono font-bold border border-rose-500/30">
                {audioQuality}
              </span>
            </div>

            {/* Bitrate Selector Grid */}
            <div className="space-y-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block">
                Audio Stream Bitrate
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { q: '128k', label: '128 kbps', sub: 'Data Saver' },
                  { q: '192k', label: '192 kbps', sub: 'Standard' },
                  { q: '256k', label: '256 kbps', sub: 'High-Res' },
                  { q: '320k', label: '320 kbps', sub: 'Lossless' },
                ].map((item) => {
                  const isSelected = audioQuality === item.q;
                  return (
                    <button
                      key={`bitrate-btn-${item.q}`}
                      onClick={() => {
                        setAudioQuality(item.q);
                        onShowToast(`Audio bitrate set to ${item.label}`, 'success');
                      }}
                      className={`p-3 rounded-2xl text-left border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-rose-500/15 border-rose-500 text-rose-600 dark:text-rose-400 shadow-xs'
                          : 'bg-white dark:bg-[#1a1a20] border-slate-200/80 dark:border-white/[0.06] text-slate-800 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black">{item.label}</span>
                        {isSelected && <Check size={14} className="text-rose-600 dark:text-rose-400" />}
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-zinc-400 block mt-0.5">{item.sub}</span>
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
              className="p-3.5 rounded-2xl bg-white dark:bg-[#1a1a20] border border-slate-200/80 dark:border-white/[0.06] flex items-center justify-between cursor-pointer hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all"
            >
              <div className="space-y-0.5 pr-3">
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  Instant Play on Tap
                </span>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">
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
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block">
                Acoustic Equalizer Presets
              </span>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                {[
                  { id: 'bass', label: 'Bass Boost' },
                  { id: 'vocal', label: 'Vocal Clarity' },
                  { id: 'acoustic', label: 'Acoustic' },
                  { id: 'club', label: 'Club EDM' },
                  { id: 'flat', label: 'Flat Studio' },
                ].map((eq) => (
                  <button
                    key={`eq-btn-${eq.id}`}
                    onClick={() => {
                      setEqualizerPreset(eq.id);
                      onShowToast(`Equalizer: ${eq.label}`, 'success');
                    }}
                    className={`h-9 px-4 rounded-xl text-xs font-bold shrink-0 transition-all border cursor-pointer ${
                      equalizerPreset === eq.id
                        ? 'bg-rose-600 text-white border-rose-600 shadow-md shadow-rose-600/30 dark:bg-rose-500'
                        : 'bg-white dark:bg-[#1a1a20] text-slate-700 dark:text-zinc-300 border-slate-200/80 dark:border-white/[0.06] hover:bg-slate-100 dark:hover:bg-zinc-800'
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
        {/* GROUP: THEMES & MATERIAL YOU PALETTES (M3 Expressive Card)              */}
        {/* ----------------------------------------------------------------------- */}
        {showAppearance && (
          <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-5">
            <div className="flex items-center gap-3.5 border-b border-[var(--m3-outline-variant)] pb-4">
              <div className="w-10 h-10 rounded-[16px] bg-[var(--m3-primary-container)] text-rose-600 dark:text-rose-300 border border-rose-500/20 flex items-center justify-center shrink-0">
                <Palette size={20} />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  Theme & Dynamic Colors
                </h2>
                <p className="text-xs text-slate-600 dark:text-zinc-400">
                  Switch Dark/Light mode and personalize your Material You dynamic palette.
                </p>
              </div>
            </div>

            {/* Dark / Light Mode Selector */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => {
                  setDarkMode(true);
                  onShowToast('Dark Mode enabled', 'info');
                }}
                className={`p-4 rounded-2xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                  darkMode
                    ? 'bg-rose-500/15 border-rose-500 text-rose-600 dark:text-rose-400 shadow-xs'
                    : 'bg-white dark:bg-[#1a1a20] border-slate-200/80 dark:border-white/[0.06] text-slate-700 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-slate-900 text-rose-400 flex items-center justify-center shrink-0 shadow-sm">
                  <Moon size={18} />
                </div>
                <div>
                  <span className="text-xs font-bold block text-slate-900 dark:text-white">Obsidian Dark</span>
                  <span className="text-[10px] text-slate-500 dark:text-zinc-400">Primary AMOLED Dark</span>
                </div>
                {darkMode && <Check size={16} className="ml-auto text-rose-600 dark:text-rose-400" />}
              </button>

              <button
                onClick={() => {
                  setDarkMode(false);
                  onShowToast('Light Mode enabled', 'info');
                }}
                className={`p-4 rounded-2xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                  !darkMode
                    ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-400 shadow-xs'
                    : 'bg-white dark:bg-[#1a1a20] border-slate-200/80 dark:border-white/[0.06] text-slate-700 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-sm">
                  <Sun size={18} />
                </div>
                <div>
                  <span className="text-xs font-bold block text-slate-900 dark:text-white">Crisp Light</span>
                  <span className="text-[10px] text-slate-500 dark:text-zinc-400">Daytime atmosphere</span>
                </div>
                {!darkMode && <Check size={16} className="ml-auto text-amber-600" />}
              </button>
            </div>

            {/* Accent Presets */}
            <div className="space-y-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block">
                Material You Dynamic Palette
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {ACCENT_PRESETS.map((preset) => {
                  const isSelected = accentThemeId === preset.id;
                  return (
                    <button
                      key={`accent-btn-${preset.id}`}
                      onClick={() => {
                        setAccentThemeId(preset.id);
                        onShowToast(`Theme set to ${preset.name}`, 'success');
                      }}
                      className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 cursor-pointer ${
                        isSelected
                          ? 'bg-white dark:bg-zinc-800 border-rose-500 shadow-sm'
                          : 'bg-white dark:bg-[#1a1a20] border-slate-200/80 dark:border-white/[0.06] hover:bg-slate-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <div 
                        className="w-5 h-5 rounded-full shrink-0 shadow-sm ring-2 ring-white/50 dark:ring-white/10"
                        style={{ backgroundColor: preset.primary }}
                      />
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {preset.name}
                      </span>
                      {isSelected && <Check size={14} className="ml-auto text-rose-600 dark:text-rose-400" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Hex Color Picker */}
            <div className="p-4 rounded-2xl bg-white dark:bg-[#1a1a20] border border-slate-200/80 dark:border-white/[0.06] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={customAccentHex || '#dc2626'}
                  onChange={(e) => {
                    setCustomAccentHex(e.target.value);
                    setAccentThemeId('custom');
                  }}
                  className="w-8 h-8 rounded-xl cursor-pointer border-0 p-0 bg-transparent"
                />
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-white block">
                    Custom Accent Color
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-400">
                    {customAccentHex || '#dc2626'}
                  </span>
                </div>
              </div>
              <button
                onClick={() => {
                  setAccentThemeId('custom');
                  onShowToast(`Applied custom color: ${customAccentHex}`, 'success');
                }}
                className="px-4 py-2 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs font-bold rounded-xl cursor-pointer transition-colors shadow-sm"
              >
                Apply Custom
              </button>
            </div>

            {/* Janmashtami Special Festival Effect (Active until 6th September 2026) */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#0c1e36] via-[#111c2a] to-[#1e1509] border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center shrink-0">
                  <MorPankhIcon size={24} />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-white flex items-center gap-1">
                      <span>श्रीकृष्ण जन्माष्टमी विशेष</span>
                      <span>🪈</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-400/20 text-amber-300 border border-amber-400/30">
                      Active until 6 Sep 2026
                    </span>
                  </div>
                  <span className="text-[11px] text-zinc-300 block mt-0.5">
                    Divine peacock feathers, golden sparkles & Krishna bhajans
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const current = localStorage.getItem('aura_janmashtami_particles') !== 'false';
                    const next = !current;
                    localStorage.setItem('aura_janmashtami_particles', String(next));
                    window.dispatchEvent(new Event('storage'));
                    onShowToast(next ? '✨ Janmashtami particles active' : 'Janmashtami particles paused', 'info');
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 transition-all cursor-pointer active:scale-95"
                >
                  Toggle Particles
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ----------------------------------------------------------------------- */}
        {/* GROUP: SPEED & NETWORK (M3 Expressive Card)                             */}
        {/* ----------------------------------------------------------------------- */}
        {showNetwork && (
          <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--m3-outline-variant)] pb-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-[16px] bg-[var(--m3-primary-container)] text-rose-600 dark:text-rose-300 border border-rose-500/20 flex items-center justify-center shrink-0">
                  <Zap size={20} />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900 dark:text-white">
                    Cloudflare 1.1.1.1 & Network Speed
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-zinc-400">
                    Anycast edge acceleration, low latency & playback engines.
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-[12px] bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-1.5 border border-emerald-500/30">
                <Wifi size={13} />
                <span>Active</span>
              </span>
            </div>

            {/* Playback Engine Selection */}
            <div className="space-y-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block">
                Streaming Engine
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
                      key={`engine-btn-${eng.id}`}
                      onClick={() => {
                        onChangePlayerEngine?.(eng.id);
                        onShowToast(`Engine set to ${eng.title}`, 'success');
                      }}
                      className={`p-3.5 rounded-2xl text-left border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-rose-500/15 border-rose-500 text-rose-600 dark:text-rose-400 shadow-xs'
                          : 'bg-white dark:bg-[#1a1a20] border-slate-200/80 dark:border-white/[0.06] text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="text-xs font-black text-slate-900 dark:text-white">
                          {eng.title}
                        </span>
                        {isSelected && <Check size={14} className="text-rose-600 dark:text-rose-400" />}
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-zinc-400 block">
                        {eng.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional YouTube API Key Drawer */}
            <div className="p-4 rounded-2xl bg-white dark:bg-[#1a1a20] border border-slate-200/80 dark:border-white/[0.06] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Key size={16} className="text-slate-500 dark:text-zinc-400" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    Custom YouTube API Key (Optional)
                  </span>
                </div>
                <button
                  onClick={() => setShowApiKeyInput(!showApiKeyInput)}
                  className="px-3 py-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl cursor-pointer transition-colors"
                >
                  {showApiKeyInput ? 'Close' : youtubeApiKey ? 'Edit' : 'Configure'}
                </button>
              </div>

              {showApiKeyInput && (
                <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-white/[0.08]">
                  <div className="relative">
                    <input
                      type={isApiKeyVisible ? 'text' : 'password'}
                      value={tempApiKey}
                      onChange={(e) => setTempApiKey(e.target.value)}
                      placeholder="AIzaSy..."
                      className="w-full bg-slate-100 dark:bg-zinc-900 text-xs font-mono px-3.5 py-2 pr-9 rounded-xl border border-slate-300 dark:border-zinc-700 text-slate-900 dark:text-white focus:outline-none focus:border-rose-500"
                    />
                    <button
                      type="button"
                      onClick={() => setIsApiKeyVisible(!isApiKeyVisible)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white"
                    >
                      {isApiKeyVisible ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                  <div className="flex justify-end">
                    <button
                      onClick={handleSaveApiKey}
                      className="px-4 py-2 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs font-bold rounded-xl cursor-pointer shadow-sm"
                    >
                      Save Key
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ----------------------------------------------------------------------- */}
        {/* GROUP: ACCOUNT & CLOUD (M3 Expressive Card)                             */}
        {/* ----------------------------------------------------------------------- */}
        {showAccount && (
          <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-5">
            <div className="flex items-center gap-3.5 border-b border-[var(--m3-outline-variant)] pb-4">
              <div className="w-10 h-10 rounded-[16px] bg-[var(--m3-primary-container)] text-rose-600 dark:text-rose-300 border border-rose-500/20 flex items-center justify-center shrink-0">
                <Cloud size={20} />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  Cloud Account & Sync
                </h2>
                <p className="text-xs text-slate-600 dark:text-zinc-400">
                  Synchronize your favorites, playlists, and subscriptions across devices.
                </p>
              </div>
            </div>

            {/* Target YouTube Account Card */}
            <div className="p-4 rounded-[20px] bg-gradient-to-r from-rose-500/10 via-red-500/5 to-transparent border-[1.5px] border-rose-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[14px] bg-red-600 text-white flex items-center justify-center font-black text-xs shadow-md shrink-0">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33 2.78 2.78 0 0 0 1.94 2c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.33 29 29 0 0 0-.46-5.33z"/><polygon fill="#e11d48" points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/></svg>
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">YouTube Sync Account</span>
                    {user?.email && user.email !== 'bikashjana2005@gmail.com' ? (
                      <span className="px-2 py-0.5 rounded-lg text-[9px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 font-mono border border-rose-500/20">
                        {user.email}
                      </span>
                    ) : null}
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 block mt-0.5">
                    Direct sync for subscriptions, liked songs & playlists
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuthModal && onOpenAuthModal()}
                className="min-h-[40px] px-4 py-2 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs font-bold rounded-[14px] shadow-xs m3-expressive-bounce flex items-center justify-center gap-2 shrink-0 cursor-pointer"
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
                className="m3-sub-card p-3.5 rounded-[20px] text-left hover:border-rose-500/40 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">Subscriptions</span>
                  <RefreshCw size={12} className={`text-slate-400 group-hover:text-rose-500 ${isYouTubeSyncing ? 'animate-spin' : ''}`} />
                </div>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium tabular-nums">
                  {subscriptionsCount} channels
                </span>
              </button>

              <button
                type="button"
                onClick={() => onSyncYouTubeLiked?.()}
                disabled={isYouTubeSyncing}
                className="m3-sub-card p-3.5 rounded-[20px] text-left hover:border-rose-500/40 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">Liked Videos</span>
                  <RefreshCw size={12} className={`text-slate-400 group-hover:text-rose-500 ${isYouTubeSyncing ? 'animate-spin' : ''}`} />
                </div>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium tabular-nums">
                  {favoritesCount} songs
                </span>
              </button>

              <button
                type="button"
                onClick={() => onSyncYouTubePlaylists?.()}
                disabled={isYouTubeSyncing}
                className="m3-sub-card p-3.5 rounded-[20px] text-left hover:border-rose-500/40 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">Playlists</span>
                  <RefreshCw size={12} className={`text-slate-400 group-hover:text-rose-500 ${isYouTubeSyncing ? 'animate-spin' : ''}`} />
                </div>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium tabular-nums">
                  {playlistsCount} lists
                </span>
              </button>

              <button
                type="button"
                onClick={() => onSyncYouTubeHistory?.()}
                disabled={isYouTubeSyncing}
                className="m3-sub-card p-3.5 rounded-[20px] text-left hover:border-rose-500/40 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">History</span>
                  <RefreshCw size={12} className={`text-slate-400 group-hover:text-rose-500 ${isYouTubeSyncing ? 'animate-spin' : ''}`} />
                </div>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium tabular-nums">
                  {historyCount} videos
                </span>
              </button>
            </div>
          </section>
        )}

        {/* ----------------------------------------------------------------------- */}
        {/* GROUP: APP & STORAGE (M3 Expressive Card)                               */}
        {/* ----------------------------------------------------------------------- */}
        {showApp && (
          <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-5">
            <div className="flex items-center gap-3.5 border-b border-[var(--m3-outline-variant)] pb-4">
              <div className="w-10 h-10 rounded-[16px] bg-[var(--m3-primary-container)] text-rose-600 dark:text-rose-300 border border-rose-500/20 flex items-center justify-center shrink-0">
                <Smartphone size={20} />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  App Storage & Cache
                </h2>
                <p className="text-xs text-slate-600 dark:text-zinc-400">
                  Local caching and playback history management.
                </p>
              </div>
            </div>

            {/* Clear Storage */}
            <div className="m3-sub-card p-4 rounded-[20px] flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  Clear Local Cache & History
                </span>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                  Reset local playback cache without deleting cloud records
                </span>
              </div>

              {showResetConfirm ? (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleClearCache}
                    className="min-h-[40px] px-3.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-[14px] cursor-pointer shadow-sm"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowResetConfirm(false)}
                    className="min-h-[40px] px-3.5 m3-sub-card text-slate-700 dark:text-zinc-300 text-xs font-bold rounded-[14px] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(true)}
                  className="min-h-[40px] px-4 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 rounded-[14px] transition-all cursor-pointer border border-rose-500/25 shrink-0"
                >
                  Clear Cache
                </button>
              )}
            </div>
          </section>
        )}

      </div>

    </div>
  );
};

import React, { useState, useMemo } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  ThumbsUp,
  Clock,
  Download,
  ListMusic,
  Plus,
  MoreHorizontal,
  Play,
  Trash2,
  Share2,
  Zap,
  Music2,
  RefreshCw,
  Compass,
  FolderHeart,
  Tv,
  SlidersHorizontal
} from 'lucide-react';
import { motion } from 'motion/react';
import { YouTubePlaylistDetail } from '../components/YouTubePlaylistDetail';
import { YouTubeLikedVideos } from '../components/YouTubeLikedVideos';
import { YouTubeHistory } from '../components/YouTubeHistory';
import { YouTubeDownloads } from '../components/YouTubeDownloads';
import { extractYouTubeId } from '../utils/youtube';
import { Track, Playlist, DownloadedTrack } from '../types';

interface LibraryViewProps {
  onPlay: (track: Track) => void;
  onDownload: (track: Track) => void;
  onDownloadPlaylist?: (playlist: Playlist) => void;
  currentTrackId?: string;
  favorites: Track[];
  history?: Track[];
  downloadedTracks?: DownloadedTrack[];
  onRemoveDownload?: (trackId: string) => void;
  onClearAllDownloads?: () => void;
  onClearHistory?: () => void;
  onRemoveFromHistory?: (trackId: string) => void;
  onToggleFavorite: (track: Track) => void;
  playlists: Playlist[];
  onCreatePlaylist: (name: string, description: string) => void;
  onUpdatePlaylist?: (playlistId: string, name: string, description: string) => void;
  onDeletePlaylist: (id: string) => void;
  onRemoveTrackFromPlaylist?: (playlistId: string, trackId: string) => void;
  onOpenAddToPlaylist?: (track: Track) => void;
  onOpenMetadata?: (track: Track) => void;
  onOpenChannelDetails?: (channelName: string) => void;
  onOpenAuthModal?: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  userName?: string;
  userEmail?: string;
  userPhoto?: string;
  isDataSaverMode?: boolean;
  onToggleDataSaverMode?: (enabled: boolean) => void;
  videoQuality?: string;
  onChangeVideoQuality?: (quality: string) => void;
  onOpenSettings?: () => void;
  onOpenDownloads?: () => void;
  onOpenShareModal?: () => void;
  onSyncYouTubeHistory?: () => Promise<void>;
  isYouTubeSyncing?: boolean;
  settingsContent?: React.ReactNode;
  musicSettingsContent?: React.ReactNode;
  geoTvSettingsContent?: React.ReactNode;
}

type YouScreen = 'overview' | 'history' | 'saved' | 'music-settings' | 'geotv-settings';
type SavedSubTab = 'liked' | 'downloads';

function resolveTrackThumb(item?: Track): string {
  if (!item) return '';
  const ytid = extractYouTubeId(item.id || item.youtubeUrl || '');
  if (ytid && ytid.length === 11) {
    return `https://i.ytimg.com/vi/${ytid}/hqdefault.jpg`;
  }
  if (item.thumbnail && !item.thumbnail.includes('unsplash')) {
    return item.thumbnail;
  }
  return item.id ? `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg` : '';
}

/** Shared iOS 27 Liquid Glass Panel Utility Classes */
const GLASS_SURFACE =
  'liquid-glass-surface bg-white/74 dark:bg-[#191B22]/72 backdrop-blur-2xl border border-white/85 dark:border-white/[0.11] shadow-[0_8px_28px_rgba(15,23,42,0.055),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_14px_34px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.11)]';

/** iOS 27 Liquid Glass Capsule Switch */
const IOS27Switch: React.FC<{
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
    className={`relative inline-flex h-[30px] w-[54px] shrink-0 items-center rounded-full p-[3px] transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
      checked
        ? 'bg-[#30D158] shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)]'
        : 'bg-black/[0.11] dark:bg-white/[0.15] shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)]'
    }`}
  >
    <motion.span
      layout
      transition={{ type: 'spring', stiffness: 520, damping: 32 }}
      className={`h-[24px] w-[30px] rounded-full bg-white/95 shadow-[0_3px_10px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,1)] block ${
        checked ? 'ml-auto' : 'ml-0'
      }`}
    />
  </button>
);

/** iOS 27 Liquid Glass Tinted Squircle Medallion */
const LiquidGlassTileIcon: React.FC<{
  tintBg: string;
  children: React.ReactNode;
}> = ({ tintBg, children }) => (
  <span
    className="w-[34px] h-[34px] rounded-[11px] text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(0,0,0,0.14),inset_0_1px_0_rgba(255,255,255,0.42)]"
    style={{ background: tintBg }}
  >
    {children}
  </span>
);

export const LibraryView: React.FC<LibraryViewProps> = ({
  onPlay,
  onDownload,
  onDownloadPlaylist,
  currentTrackId,
  favorites,
  history = [],
  downloadedTracks = [],
  onRemoveDownload,
  onClearAllDownloads,
  onClearHistory,
  onRemoveFromHistory,
  onToggleFavorite,
  playlists,
  onCreatePlaylist,
  onUpdatePlaylist,
  onDeletePlaylist,
  onRemoveTrackFromPlaylist,
  onOpenAddToPlaylist,
  onOpenMetadata,
  onOpenChannelDetails,
  onOpenAuthModal,
  onShowToast,
  userName = 'My Account',
  userEmail = '',
  userPhoto,
  isDataSaverMode = true,
  onToggleDataSaverMode,
  videoQuality = '144p',
  onOpenSettings,
  onOpenShareModal,
  onSyncYouTubeHistory,
  isYouTubeSyncing = false,
  settingsContent,
  musicSettingsContent,
  geoTvSettingsContent
}) => {
  const [screen, setScreen] = useState<YouScreen>(
    musicSettingsContent || settingsContent
      ? 'music-settings'
      : geoTvSettingsContent
      ? 'geotv-settings'
      : 'overview'
  );
  const [savedSubTab, setSavedSubTab] = useState<SavedSubTab>('liked');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistDesc, setNewPlaylistDesc] = useState('');

  const resolvedMusicSettings = musicSettingsContent ?? settingsContent;
  const hasSettings = Boolean(resolvedMusicSettings || geoTvSettingsContent);

  const initialLetter = (userName.trim()[0] || 'U').toUpperCase();
  const validEmail =
    userEmail && userEmail !== 'bikashjana2005@gmail.com' ? userEmail : '';
  const userHandle = validEmail
    ? validEmail.includes('@')
      ? `@${validEmail.split('@')[0]}`
      : `@${validEmail}`
    : '@listener';

  const continueTrack = history[0] || null;
  const recentStrip = useMemo(() => history.slice(1, 13), [history]);
  const selectedPlaylist = playlists.find((p) => p.id === selectedPlaylistId);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    onCreatePlaylist(newPlaylistName.trim(), newPlaylistDesc.trim());
    setNewPlaylistName('');
    setNewPlaylistDesc('');
    setShowCreateModal(false);
    onShowToast('Playlist created', 'success');
  };

  const openSaved = (sub: SavedSubTab) => {
    setSavedSubTab(sub);
    setScreen('saved');
  };

  // Dedicated Playlist Detail Screen
  if (selectedPlaylist) {
    return (
      <div className="w-full min-h-screen bg-[#EEF0F6] dark:bg-[#07080C] text-[#0B0C0F] dark:text-[#F5F6FA] pb-32 px-4 sm:px-6 lg:px-8 py-4">
        <div className="max-w-6xl mx-auto">
          <YouTubePlaylistDetail
            playlist={selectedPlaylist}
            onBack={() => setSelectedPlaylistId(null)}
            onPlay={onPlay}
            onDownload={onDownload}
            onDownloadPlaylist={onDownloadPlaylist}
            currentTrackId={currentTrackId}
            isFavorite={(t) => favorites.some((f) => f.id === t.id)}
            onToggleFavorite={onToggleFavorite}
            onRemoveTrackFromPlaylist={onRemoveTrackFromPlaylist}
            onUpdatePlaylist={onUpdatePlaylist}
            onDeletePlaylist={onDeletePlaylist}
            onOpenAddToPlaylist={onOpenAddToPlaylist}
            onOpenMetadata={onOpenMetadata}
            onShowToast={onShowToast}
            userName={userName}
          />
        </div>
      </div>
    );
  }

  const topSegmentValue: 'overview' | 'history' | 'saved' | 'settings' =
    screen === 'music-settings' || screen === 'geotv-settings' ? 'settings' : screen;

  const topSegments: Array<{
    id: 'overview' | 'history' | 'saved' | 'settings';
    label: string;
  }> = [
    ...(hasSettings ? [{ id: 'settings' as const, label: 'Settings' }] : []),
    { id: 'overview', label: 'You' },
    { id: 'history', label: 'History' },
    { id: 'saved', label: 'Saved' },
  ];

  const handleTopSegmentClick = (id: 'overview' | 'history' | 'saved' | 'settings') => {
    if (id === 'settings') {
      if (screen !== 'music-settings' && screen !== 'geotv-settings') {
        setScreen(resolvedMusicSettings ? 'music-settings' : 'geotv-settings');
      }
      return;
    }
    setScreen(id);
  };

  const pageTitle =
    screen === 'music-settings' || screen === 'geotv-settings'
      ? 'Settings'
      : screen === 'history'
      ? 'History'
      : screen === 'saved'
      ? 'Saved'
      : 'You';

  return (
    <div className="relative w-full min-h-screen bg-[#EEF0F6] dark:bg-[#07080C] text-[#0B0C0F] dark:text-[#F5F6FA] pb-36 select-none overflow-x-clip animate-fade-in">
      {/* Subtle iOS 27 Spatial Ambient Backdrop Wash */}
      <div
        aria-hidden="true"
        className="liquid-glass-orb pointer-events-none absolute inset-x-0 top-0 h-[340px] opacity-60 dark:opacity-35"
        style={{
          background:
            'radial-gradient(62% 75% at 15% 0%, var(--accent-orb-1), transparent 72%), radial-gradient(50% 65% at 88% 8%, rgba(88, 86, 214, 0.14), transparent 70%)',
        }}
      />

      {/* ===================================================================== */}
      {/* 1. UNIFIED iOS SETTINGS & YOU HEADER WITH TOP SEGMENTED CAPSULE BAR   */}
      {/* ===================================================================== */}
      <header className="relative z-10 w-full pt-5 sm:pt-7 pb-3">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-[30px] sm:text-[36px] font-bold tracking-[-0.03em] leading-none text-[#0B0C0F] dark:text-[#F5F6FA]">
                {pageTitle}
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {screen === 'saved' && (
                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className={`w-10 h-10 rounded-full ${GLASS_SURFACE} flex items-center justify-center cursor-pointer transition-transform active:scale-95`}
                  style={{ color: 'var(--accent-primary)' }}
                  aria-label="New playlist"
                  title="New playlist"
                >
                  <Plus size={18} strokeWidth={2.3} />
                </button>
              )}

              {onOpenShareModal && (
                <button
                  type="button"
                  onClick={onOpenShareModal}
                  className={`w-10 h-10 rounded-full ${GLASS_SURFACE} flex items-center justify-center cursor-pointer transition-transform active:scale-95`}
                  style={{ color: 'var(--accent-primary)' }}
                  aria-label="Share app"
                  title="Share app"
                >
                  <Share2 size={16} />
                </button>
              )}

              <button
                type="button"
                onClick={onOpenAuthModal}
                className="w-10 h-10 rounded-full p-[2px] bg-white/80 dark:bg-white/15 backdrop-blur-xl shadow-[0_4px_14px_rgba(0,0,0,0.12)] cursor-pointer transition-transform active:scale-95"
                aria-label="Account"
                title={validEmail ? userName : 'Sign in'}
              >
                {userPhoto && userPhoto.trim() ? (
                  <img
                    src={userPhoto}
                    alt={userName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <span
                    className="w-full h-full rounded-full flex items-center justify-center font-display text-sm font-bold text-white"
                    style={{
                      background:
                        'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
                    }}
                  >
                    {initialLetter}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Floating Capsule Segmented Bar (Settings | You | History | Saved) */}
          <div
            role="tablist"
            aria-label="Settings and library sections"
            className="w-full max-w-md rounded-full p-1 bg-white/60 dark:bg-white/[0.08] backdrop-blur-2xl border border-white/75 dark:border-white/[0.11] shadow-[0_4px_18px_rgba(15,23,42,0.05),inset_0_1px_0_rgba(255,255,255,0.8)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.1)] grid"
            style={{ gridTemplateColumns: `repeat(${topSegments.length}, minmax(0, 1fr))` }}
          >
            {topSegments.map((seg) => {
              const active = topSegmentValue === seg.id;
              return (
                <button
                  key={seg.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleTopSegmentClick(seg.id)}
                  className={`relative min-h-[36px] rounded-full text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center ${
                    active
                      ? 'text-[#0B0C0F] dark:text-[#FFFFFF]'
                      : 'text-[#5C606C] dark:text-[#9DA3B0] hover:text-[#0B0C0F] dark:hover:text-[#FFFFFF]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="ios27GlassSegmentThumb"
                      transition={{ type: 'spring', stiffness: 480, damping: 35 }}
                      className="absolute inset-0 rounded-full bg-white/95 dark:bg-white/[0.18] shadow-[0_2px_10px_rgba(15,23,42,0.09),inset_0_1px_0_rgba(255,255,255,1)] dark:shadow-[0_2px_12px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.22)]"
                    />
                  )}
                  <span className="relative z-10">{seg.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* 2. OVERVIEW SCREEN (iOS 27 Liquid Glass Spatial Bento & Inset Groups) */}
      {/* ===================================================================== */}
      {screen === 'overview' && (
        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN (7 cols on desktop): Glass Account Tile, Continue Watching, Recents, Playlists */}
            <div className="lg:col-span-7 space-y-6">
              {/* iOS 27 Spatial Account Glass Card */}
              <button
                type="button"
                onClick={onOpenAuthModal}
                className={`w-full rounded-[26px] p-4 sm:p-5 ${GLASS_SURFACE} flex items-center justify-between gap-4 text-left cursor-pointer transition-transform active:scale-[0.99]`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-[62px] h-[62px] rounded-full p-[2.5px] bg-white/90 dark:bg-white/15 shadow-[0_6px_18px_rgba(0,0,0,0.12)] shrink-0">
                    {userPhoto && userPhoto.trim() ? (
                      <img
                        src={userPhoto}
                        alt={userName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <div
                        className="w-full h-full rounded-full text-white flex items-center justify-center font-display text-[23px] font-bold"
                        style={{
                          background:
                            'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
                        }}
                      >
                        {initialLetter}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="font-display text-[20px] font-bold tracking-[-0.02em] text-[#0B0C0F] dark:text-[#F5F6FA] truncate">
                      {userName}
                    </div>
                    <p className="text-[13px] text-[#5C606C] dark:text-[#9DA3B0] flex flex-wrap items-center gap-x-1.5 mt-0.5">
                      <span>{userHandle}</span>
                      {validEmail ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-[200px]">{validEmail}</span>
                        </>
                      ) : (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Sign in to sync library</span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <span className="w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.08] flex items-center justify-center shrink-0">
                  <ChevronRight size={16} className="text-[#7D8290] dark:text-[#9DA3B0]" />
                </span>
              </button>

              {/* Continue Watching — Concentric Liquid Glass Spotlight */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h2 className="font-display text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0F] dark:text-[#F5F6FA]">
                    Continue Watching
                  </h2>
                  {continueTrack && (
                    <button
                      type="button"
                      onClick={() => setScreen('history')}
                      className="text-[13px] font-semibold cursor-pointer hover:opacity-75 transition-opacity"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      See All
                    </button>
                  )}
                </div>

                <div className={`rounded-[26px] p-2.5 sm:p-3 ${GLASS_SURFACE}`}>
                  {continueTrack ? (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-stretch">
                      <div
                        onClick={() => onPlay(continueTrack)}
                        className="sm:col-span-6 relative aspect-video sm:aspect-auto sm:min-h-[186px] rounded-[18px] bg-black overflow-hidden cursor-pointer group"
                      >
                        <img
                          src={resolveTrackThumb(continueTrack)}
                          alt={continueTrack.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent flex items-center justify-center">
                          <div className="w-12 h-12 rounded-full bg-white/82 dark:bg-black/55 backdrop-blur-xl border border-white/70 dark:border-white/25 text-[#0B0C0F] dark:text-white flex items-center justify-center shadow-lg transition-transform group-hover:scale-105">
                            <Play size={18} className="fill-current ml-0.5" />
                          </div>
                        </div>
                        {continueTrack.duration && (
                          <span className="absolute bottom-2.5 right-2.5 bg-black/65 backdrop-blur-md text-white text-[11px] font-mono px-2 py-0.5 rounded-full tabular-nums">
                            {continueTrack.duration}
                          </span>
                        )}
                      </div>

                      <div className="sm:col-span-6 px-2 py-1.5 sm:py-2 flex flex-col justify-between gap-4">
                        <div>
                          <p className="text-[12px] font-medium text-[#5C606C] dark:text-[#9DA3B0]">
                            Up Next · {isDataSaverMode ? `Data Saver ${videoQuality}` : 'HD'}
                          </p>
                          <h3
                            onClick={() => onPlay(continueTrack)}
                            className="mt-1 font-display text-[17px] font-bold text-[#0B0C0F] dark:text-[#F5F6FA] leading-snug line-clamp-2 cursor-pointer"
                          >
                            {continueTrack.title}
                          </h3>
                          <p className="mt-1 text-[13px] text-[#5C606C] dark:text-[#9DA3B0] truncate">
                            {continueTrack.channel || continueTrack.artist}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onPlay(continueTrack)}
                            className="flex-1 min-h-[42px] px-4 rounded-full text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-transform active:scale-[0.98] shadow-[0_6px_16px_var(--accent-glow)]"
                            style={{ backgroundColor: 'var(--accent-primary)' }}
                          >
                            <Play size={14} className="fill-white" />
                            <span>Resume</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenMetadata?.(continueTrack)}
                            className="w-[42px] h-[42px] rounded-full bg-black/[0.05] dark:bg-white/[0.09] text-[#0B0C0F] dark:text-[#F5F6FA] flex items-center justify-center cursor-pointer hover:opacity-80 shrink-0"
                            aria-label="More options"
                          >
                            <MoreHorizontal size={17} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-6 text-center space-y-1.5">
                      <p className="text-[16px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
                        Nothing Playing Yet
                      </p>
                      <p className="text-[13px] text-[#5C606C] dark:text-[#9DA3B0] max-w-sm mx-auto">
                        Videos and tracks played from Subscriptions or Search appear here for instant resume.
                      </p>
                    </div>
                  )}
                </div>
              </section>

              {/* Recently Watched Horizontal Shelf */}
              {recentStrip.length > 0 && (
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="font-display text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0F] dark:text-[#F5F6FA]">
                      Recently Watched
                    </h2>
                    <button
                      type="button"
                      onClick={() => setScreen('history')}
                      className="text-[13px] font-semibold cursor-pointer hover:opacity-75 transition-opacity"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      See All
                    </button>
                  </div>

                  <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                    {recentStrip.map((item, idx) => (
                      <div
                        key={`ios27-recent-${item.id || idx}-${idx}`}
                        onClick={() => onPlay(item)}
                        className="w-[180px] sm:w-[200px] shrink-0 group cursor-pointer space-y-2"
                      >
                        <div className="aspect-video w-full rounded-[18px] overflow-hidden bg-black/10 dark:bg-white/10 relative border border-white/70 dark:border-white/[0.11] shadow-[0_4px_14px_rgba(15,23,42,0.08)]">
                          <img
                            src={resolveTrackThumb(item)}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                          />
                          <span className="absolute bottom-1.5 right-1.5 bg-black/65 backdrop-blur-md text-white text-[10px] font-mono px-1.5 py-0.5 rounded-full tabular-nums">
                            {item.duration || '3:30'}
                          </span>
                        </div>

                        <div className="flex items-start justify-between gap-1 px-1">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-[13px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] leading-snug line-clamp-2">
                              {item.title}
                            </h3>
                            <p className="text-[12px] text-[#5C606C] dark:text-[#9DA3B0] truncate mt-0.5">
                              {item.channel || item.artist}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenMetadata?.(item);
                            }}
                            className="w-7 h-7 rounded-full flex items-center justify-center text-[#7D8290] hover:text-[#0B0C0F] dark:hover:text-white shrink-0 cursor-pointer"
                            aria-label="Details"
                          >
                            <MoreHorizontal size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Playlists — Liquid Glass Grouped List */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h2 className="font-display text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0F] dark:text-[#F5F6FA]">
                    Playlists
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className={`min-h-[34px] px-3.5 rounded-full ${GLASS_SURFACE} text-[12px] font-semibold flex items-center gap-1 cursor-pointer transition-transform active:scale-95`}
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    <Plus size={14} strokeWidth={2.4} />
                    <span>New</span>
                  </button>
                </div>

                <div className={`rounded-[24px] ${GLASS_SURFACE} overflow-hidden`}>
                  {playlists.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(true)}
                      className="w-full px-4 py-5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-[14px] bg-black/[0.05] dark:bg-white/[0.08] flex items-center justify-center">
                          <Plus size={20} style={{ color: 'var(--accent-primary)' }} />
                        </div>
                        <div>
                          <div className="text-[15px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
                            Create Your First Playlist
                          </div>
                          <div className="text-[12.5px] text-[#5C606C] dark:text-[#9DA3B0]">
                            Curate favorite videos and music into custom lists
                          </div>
                        </div>
                      </div>
                      <ChevronRight size={17} className="text-[#8E93A0]" />
                    </button>
                  ) : (
                    playlists.map((playlist, idx) => {
                      const coverThumb = playlist.tracks[0]?.thumbnail || '';
                      const isLast = idx === playlists.length - 1;
                      return (
                        <div
                          key={`ios27-playlist-${playlist.id}-${idx}`}
                          onClick={() => setSelectedPlaylistId(playlist.id)}
                          className="relative px-4 py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-black/[0.025] dark:hover:bg-white/[0.035] transition-colors"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-12 h-12 rounded-[14px] overflow-hidden bg-black/[0.06] dark:bg-white/[0.08] shrink-0 flex items-center justify-center border border-white/60 dark:border-white/[0.09]">
                              {coverThumb ? (
                                <img
                                  src={coverThumb}
                                  alt={playlist.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <ListMusic size={20} className="text-[#8E93A0]" />
                              )}
                            </div>

                            <div className="min-w-0">
                              <div className="text-[15px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] truncate">
                                {playlist.name}
                              </div>
                              <div className="text-[12.5px] text-[#5C606C] dark:text-[#9DA3B0] tabular-nums">
                                {playlist.tracks.length}{' '}
                                {playlist.tracks.length === 1 ? 'video' : 'videos'}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeletePlaylist(playlist.id);
                                onShowToast('Playlist removed', 'info');
                              }}
                              className="w-9 h-9 rounded-full flex items-center justify-center text-[#8E93A0] hover:text-[#FF3B30] cursor-pointer transition-colors"
                              aria-label={`Delete ${playlist.name}`}
                              title="Delete playlist"
                            >
                              <Trash2 size={15} />
                            </button>
                            <ChevronRight size={17} className="text-[#8E93A0]" />
                          </div>

                          {!isLast && (
                            <span className="pointer-events-none absolute bottom-0 left-[78px] right-4 h-px bg-black/[0.06] dark:bg-white/[0.08]" />
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN (5 cols on desktop): iOS 27 Control Glass Tiles + Separated Settings Groups */}
            <div className="lg:col-span-5 space-y-6">
              {/* GROUP 1: iOS 27 2x2 LIQUID GLASS LIBRARY TILES */}
              <section className="space-y-2">
                <h2 className="px-2 text-[13px] font-semibold text-[#5C606C] dark:text-[#9DA3B0]">
                  Library
                </h2>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setScreen('history')}
                    className={`rounded-[22px] p-4 ${GLASS_SURFACE} text-left flex flex-col justify-between min-h-[112px] cursor-pointer transition-transform active:scale-[0.97] group`}
                  >
                    <div className="flex items-center justify-between">
                      <LiquidGlassTileIcon tintBg="linear-gradient(145deg, #0A84FF, #0066D6)">
                        <Clock size={17} strokeWidth={2.2} />
                      </LiquidGlassTileIcon>
                      <ChevronRight size={16} className="text-[#8E93A0] group-hover:translate-x-0.5 transition-transform" />
                    </div>
                    <div className="mt-3">
                      <div className="font-display text-[22px] font-bold text-[#0B0C0F] dark:text-[#F5F6FA] tabular-nums leading-none">
                        {history.length}
                      </div>
                      <div className="text-[12.5px] font-medium text-[#5C606C] dark:text-[#9DA3B0] mt-1">
                        Watch History
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => openSaved('liked')}
                    className={`rounded-[22px] p-4 ${GLASS_SURFACE} text-left flex flex-col justify-between min-h-[112px] cursor-pointer transition-transform active:scale-[0.97] group`}
                  >
                    <div className="flex items-center justify-between">
                      <LiquidGlassTileIcon tintBg="linear-gradient(145deg, #FF375F, #D70040)">
                        <ThumbsUp size={16} strokeWidth={2.2} />
                      </LiquidGlassTileIcon>
                      <ChevronRight size={16} className="text-[#8E93A0] group-hover:translate-x-0.5 transition-transform" />
                    </div>
                    <div className="mt-3">
                      <div className="font-display text-[22px] font-bold text-[#0B0C0F] dark:text-[#F5F6FA] tabular-nums leading-none">
                        {favorites.length}
                      </div>
                      <div className="text-[12.5px] font-medium text-[#5C606C] dark:text-[#9DA3B0] mt-1">
                        Liked Videos
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => openSaved('downloads')}
                    className={`rounded-[22px] p-4 ${GLASS_SURFACE} text-left flex flex-col justify-between min-h-[112px] cursor-pointer transition-transform active:scale-[0.97] group`}
                  >
                    <div className="flex items-center justify-between">
                      <LiquidGlassTileIcon tintBg="linear-gradient(145deg, #5E5CE6, #3634A3)">
                        <Download size={17} strokeWidth={2.2} />
                      </LiquidGlassTileIcon>
                      <ChevronRight size={16} className="text-[#8E93A0] group-hover:translate-x-0.5 transition-transform" />
                    </div>
                    <div className="mt-3">
                      <div className="font-display text-[22px] font-bold text-[#0B0C0F] dark:text-[#F5F6FA] tabular-nums leading-none">
                        {downloadedTracks.length}
                      </div>
                      <div className="text-[12.5px] font-medium text-[#5C606C] dark:text-[#9DA3B0] mt-1">
                        Downloads
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (playlists.length > 0) setSelectedPlaylistId(playlists[0].id);
                      else setShowCreateModal(true);
                    }}
                    className={`rounded-[22px] p-4 ${GLASS_SURFACE} text-left flex flex-col justify-between min-h-[112px] cursor-pointer transition-transform active:scale-[0.97] group`}
                  >
                    <div className="flex items-center justify-between">
                      <LiquidGlassTileIcon tintBg="linear-gradient(145deg, #FF9F0A, #D97706)">
                        <FolderHeart size={17} strokeWidth={2.2} />
                      </LiquidGlassTileIcon>
                      <ChevronRight size={16} className="text-[#8E93A0] group-hover:translate-x-0.5 transition-transform" />
                    </div>
                    <div className="mt-3">
                      <div className="font-display text-[22px] font-bold text-[#0B0C0F] dark:text-[#F5F6FA] tabular-nums leading-none">
                        {playlists.length}
                      </div>
                      <div className="text-[12.5px] font-medium text-[#5C606C] dark:text-[#9DA3B0] mt-1">
                        Playlists
                      </div>
                    </div>
                  </button>
                </div>
              </section>

              {/* GROUP 2: AI MUSIC STREAM (Separated Liquid Glass Settings Group) */}
              <section className="space-y-2">
                <h2 className="px-2 text-[13px] font-semibold text-[#5C606C] dark:text-[#9DA3B0]">
                  AI Music Stream
                </h2>

                <div className={`rounded-[24px] ${GLASS_SURFACE} overflow-hidden`}>
                  {(resolvedMusicSettings || onOpenSettings) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (resolvedMusicSettings) setScreen('music-settings');
                        else onOpenSettings?.();
                      }}
                      className="relative w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-black/[0.025] dark:hover:bg-white/[0.04] transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <LiquidGlassTileIcon tintBg="linear-gradient(145deg, #FA2D48, #FF5E62)">
                          <Music2 size={17} strokeWidth={2.2} />
                        </LiquidGlassTileIcon>
                        <div className="min-w-0">
                          <div className="text-[15px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] truncate">
                            AI Music Stream Settings
                          </div>
                          <div className="text-[12px] text-[#5C606C] dark:text-[#9DA3B0] truncate">
                            Quality, audio, themes &amp; YouTube sync
                          </div>
                        </div>
                      </div>
                      <ChevronRight size={17} className="text-[#8E93A0] shrink-0" />
                      <span className="pointer-events-none absolute bottom-0 left-[64px] right-4 h-px bg-black/[0.06] dark:bg-white/[0.08]" />
                    </button>
                  )}

                  {onToggleDataSaverMode && (
                    <div className="relative w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <LiquidGlassTileIcon tintBg="linear-gradient(145deg, #30D158, #16A34A)">
                          <Zap size={17} strokeWidth={2.2} />
                        </LiquidGlassTileIcon>
                        <div className="min-w-0">
                          <div className="text-[15px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] truncate">
                            Data Saver
                          </div>
                          <div className="text-[12px] text-[#5C606C] dark:text-[#9DA3B0] truncate">
                            {isDataSaverMode
                              ? `Active · ${videoQuality || '144p'} low-bandwidth`
                              : 'Adaptive HD streaming'}
                          </div>
                        </div>
                      </div>
                      <IOS27Switch
                        checked={isDataSaverMode}
                        onChange={onToggleDataSaverMode}
                        label="Toggle Data Saver Mode"
                      />
                      <span className="pointer-events-none absolute bottom-0 left-[64px] right-4 h-px bg-black/[0.06] dark:bg-white/[0.08]" />
                    </div>
                  )}

                  {onSyncYouTubeHistory && (
                    <button
                      type="button"
                      onClick={() => onSyncYouTubeHistory()}
                      disabled={isYouTubeSyncing}
                      className="relative w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-black/[0.025] dark:hover:bg-white/[0.04] transition-colors disabled:opacity-60"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <LiquidGlassTileIcon tintBg="linear-gradient(145deg, #0A84FF, #0284C7)">
                          <RefreshCw
                            size={16}
                            strokeWidth={2.2}
                            className={isYouTubeSyncing ? 'animate-spin' : ''}
                          />
                        </LiquidGlassTileIcon>
                        <span className="text-[15px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] truncate">
                          {isYouTubeSyncing ? 'Syncing Library...' : 'Sync YouTube Library'}
                        </span>
                      </div>
                      <ChevronRight size={17} className="text-[#8E93A0] shrink-0" />
                      <span className="pointer-events-none absolute bottom-0 left-[64px] right-4 h-px bg-black/[0.06] dark:bg-white/[0.08]" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenChannelDetails) onOpenChannelDetails(userName);
                      else onShowToast(`Viewing channel for ${userName}`, 'info');
                    }}
                    className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-black/[0.025] dark:hover:bg-white/[0.04] transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <LiquidGlassTileIcon tintBg="linear-gradient(145deg, #32ADE6, #0891B2)">
                        <Compass size={17} strokeWidth={2.2} />
                      </LiquidGlassTileIcon>
                      <span className="text-[15px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] truncate">
                        Your Channel
                      </span>
                    </div>
                    <ChevronRight size={17} className="text-[#8E93A0] shrink-0" />
                  </button>
                </div>
              </section>

              {/* GROUP 3: GEOTV (Completely Separate Liquid Glass Settings Group) */}
              {geoTvSettingsContent && (
                <section className="space-y-2">
                  <h2 className="px-2 text-[13px] font-semibold text-[#5C606C] dark:text-[#9DA3B0]">
                    GeoTV
                  </h2>

                  <div className={`rounded-[24px] ${GLASS_SURFACE} overflow-hidden`}>
                    <button
                      type="button"
                      onClick={() => setScreen('geotv-settings')}
                      className="w-full min-h-[60px] px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-black/[0.025] dark:hover:bg-white/[0.04] transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <LiquidGlassTileIcon tintBg="linear-gradient(145deg, #5E5CE6, #AF52DE)">
                          <Tv size={17} strokeWidth={2.2} />
                        </LiquidGlassTileIcon>
                        <div className="min-w-0">
                          <div className="text-[15px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] truncate">
                            GeoTV Settings
                          </div>
                          <div className="text-[12px] text-[#5C606C] dark:text-[#9DA3B0] truncate">
                            Live TV stream mode, 144p lock, EPG cache &amp; PIN lock
                          </div>
                        </div>
                      </div>
                      <ChevronRight size={17} className="text-[#8E93A0] shrink-0" />
                    </button>
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 3. DRILL-DOWN: WATCH HISTORY                                          */}
      {/* ===================================================================== */}
      {screen === 'history' && (
        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <YouTubeHistory
            historyTracks={history}
            onPlay={onPlay}
            onDownload={onDownload}
            currentTrackId={currentTrackId}
            onRemoveFromHistory={onRemoveFromHistory}
            onClearHistory={onClearHistory}
            onOpenAddToPlaylist={onOpenAddToPlaylist}
            onOpenMetadata={onOpenMetadata}
            onShowToast={onShowToast}
            onSyncYouTubeHistory={onSyncYouTubeHistory}
            isSyncing={isYouTubeSyncing}
          />
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4. DRILL-DOWN: SAVED (iOS 27 Glass Capsule Switch: Liked | Downloads) */}
      {/* ===================================================================== */}
      {screen === 'saved' && (
        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-5">
          <div className="w-full max-w-sm rounded-full p-1 bg-white/60 dark:bg-white/[0.08] backdrop-blur-2xl border border-white/75 dark:border-white/[0.11] grid grid-cols-2">
            <button
              type="button"
              onClick={() => setSavedSubTab('liked')}
              className={`relative min-h-[38px] rounded-full text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                savedSubTab === 'liked'
                  ? 'text-[#0B0C0F] dark:text-[#FFFFFF]'
                  : 'text-[#5C606C] dark:text-[#9DA3B0]'
              }`}
            >
              {savedSubTab === 'liked' && (
                <motion.span
                  layoutId="ios27SavedSubThumb"
                  transition={{ type: 'spring', stiffness: 480, damping: 35 }}
                  className="absolute inset-0 rounded-full bg-white/95 dark:bg-white/[0.18] shadow-[0_2px_10px_rgba(15,23,42,0.09)]"
                />
              )}
              <span className="relative z-10">Liked</span>
              <span className="relative z-10 text-[12px] opacity-70 tabular-nums">
                {favorites.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSavedSubTab('downloads')}
              className={`relative min-h-[38px] rounded-full text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                savedSubTab === 'downloads'
                  ? 'text-[#0B0C0F] dark:text-[#FFFFFF]'
                  : 'text-[#5C606C] dark:text-[#9DA3B0]'
              }`}
            >
              {savedSubTab === 'downloads' && (
                <motion.span
                  layoutId="ios27SavedSubThumb"
                  transition={{ type: 'spring', stiffness: 480, damping: 35 }}
                  className="absolute inset-0 rounded-full bg-white/95 dark:bg-white/[0.18] shadow-[0_2px_10px_rgba(15,23,42,0.09)]"
                />
              )}
              <span className="relative z-10">Downloads</span>
              <span className="relative z-10 text-[12px] opacity-70 tabular-nums">
                {downloadedTracks.length}
              </span>
            </button>
          </div>

          {savedSubTab === 'liked' ? (
            <YouTubeLikedVideos
              likedTracks={favorites}
              onPlay={onPlay}
              onDownload={onDownload}
              currentTrackId={currentTrackId}
              onToggleLiked={onToggleFavorite}
              onOpenAddToPlaylist={onOpenAddToPlaylist}
              onOpenMetadata={onOpenMetadata}
              onShowToast={onShowToast}
              userName={userName}
            />
          ) : (
            <YouTubeDownloads
              downloadedTracks={downloadedTracks}
              onPlay={onPlay}
              currentTrackId={currentTrackId}
              onRemoveDownload={onRemoveDownload}
              onClearAllDownloads={onClearAllDownloads}
              onOpenAddToPlaylist={onOpenAddToPlaylist}
              onOpenMetadata={onOpenMetadata}
              onShowToast={onShowToast}
              onBack={() => setScreen('overview')}
            />
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* 5. SETTINGS TAB: SEPARATED AI MUSIC STREAM & GEOTV SWITCHER           */}
      {/* ===================================================================== */}
      {(screen === 'music-settings' || screen === 'geotv-settings') && hasSettings && (
        <div className="relative z-10 w-full pt-1 pb-4 space-y-4">
          {resolvedMusicSettings && geoTvSettingsContent && (
            <div className="w-full max-w-4xl mx-auto px-4 sm:px-6">
              <div className="w-full rounded-[16px] p-1 bg-black/[0.05] dark:bg-white/[0.08] grid grid-cols-2">
                <button
                  type="button"
                  onClick={() => setScreen('music-settings')}
                  className={`relative h-[38px] rounded-[12px] text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                    screen === 'music-settings'
                      ? 'text-[#0B0C0F] dark:text-[#FFFFFF]'
                      : 'text-[#5C606C] dark:text-[#9DA3B0] hover:text-[#0B0C0F] dark:hover:text-[#FFFFFF]'
                  }`}
                >
                  {screen === 'music-settings' && (
                    <motion.span
                      layoutId="ios27SettingsAppThumb"
                      transition={{ type: 'spring', stiffness: 480, damping: 35 }}
                      className="absolute inset-0 rounded-[12px] bg-white dark:bg-[#232630] shadow-[0_2px_8px_rgba(15,23,42,0.09)]"
                    />
                  )}
                  <Music2 size={14} className="relative z-10" />
                  <span className="relative z-10">AI Music Stream</span>
                </button>

                <button
                  type="button"
                  onClick={() => setScreen('geotv-settings')}
                  className={`relative h-[38px] rounded-[12px] text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                    screen === 'geotv-settings'
                      ? 'text-[#0B0C0F] dark:text-[#FFFFFF]'
                      : 'text-[#5C606C] dark:text-[#9DA3B0] hover:text-[#0B0C0F] dark:hover:text-[#FFFFFF]'
                  }`}
                >
                  {screen === 'geotv-settings' && (
                    <motion.span
                      layoutId="ios27SettingsAppThumb"
                      transition={{ type: 'spring', stiffness: 480, damping: 35 }}
                      className="absolute inset-0 rounded-[12px] bg-white dark:bg-[#232630] shadow-[0_2px_8px_rgba(15,23,42,0.09)]"
                    />
                  )}
                  <Tv size={14} className="relative z-10" />
                  <span className="relative z-10">GeoTV</span>
                </button>
              </div>
            </div>
          )}

          {screen === 'music-settings' && resolvedMusicSettings}
          {screen === 'geotv-settings' && geoTvSettingsContent}
        </div>
      )}

      {/* ===================================================================== */}
      {/* 7. iOS 27 LIQUID GLASS SHEET MODAL: NEW PLAYLIST                      */}
      {/* ===================================================================== */}
      {showCreateModal && (
        <div
          onClick={() => setShowCreateModal(false)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-md sm:p-4 select-none animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white/88 dark:bg-[#191B22]/90 backdrop-blur-3xl border border-white/80 dark:border-white/[0.13] rounded-t-[30px] sm:rounded-[28px] shadow-[0_24px_60px_rgba(0,0,0,0.3)] overflow-hidden pb-[env(safe-area-inset-bottom,0px)]"
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1">
              <span className="w-9 h-[5px] rounded-full bg-black/15 dark:bg-white/25" />
            </div>

            <form onSubmit={handleCreate}>
              <div className="px-5 h-14 flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="min-h-[38px] px-3.5 rounded-full bg-black/[0.05] dark:bg-white/[0.09] text-[13px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA] cursor-pointer transition-opacity hover:opacity-80"
                >
                  Cancel
                </button>
                <h3 className="font-display text-[16px] font-bold text-[#0B0C0F] dark:text-[#F5F6FA]">
                  New Playlist
                </h3>
                <button
                  type="submit"
                  disabled={!newPlaylistName.trim()}
                  className="min-h-[38px] px-4 rounded-full text-white text-[13px] font-semibold cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-40"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Create
                </button>
              </div>

              <div className="p-5 space-y-3">
                <div className="rounded-[18px] bg-white/80 dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.09] overflow-hidden divide-y divide-black/[0.06] dark:divide-white/[0.08]">
                  <input
                    type="text"
                    required
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                    placeholder="Playlist title"
                    className="w-full h-12 px-4 bg-transparent text-[15px] text-[#0B0C0F] dark:text-[#F5F6FA] placeholder:text-[#7D8290] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={newPlaylistDesc}
                    onChange={(e) => setNewPlaylistDesc(e.target.value)}
                    placeholder="Description (optional)"
                    className="w-full h-12 px-4 bg-transparent text-[15px] text-[#0B0C0F] dark:text-[#F5F6FA] placeholder:text-[#7D8290] focus:outline-none"
                  />
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

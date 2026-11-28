import React, { useState } from 'react';
import {
  ChevronRight,
  ChevronDown,
  ThumbsUp,
  Clock,
  Download,
  ListPlus,
  Plus,
  MoreVertical,
  Play,
  Trash2,
  Share2,
  Sparkles,
  ShieldCheck,
  Zap,
  Sliders,
  Radio,
  ArrowLeft,
  Tv,
  Wifi,
  Music2,
  Settings
} from 'lucide-react';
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
}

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
  settingsContent
}) => {
  const [activeFilter, setActiveFilter] = useState<'recents' | 'playlists' | 'music'>('recents');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<
    'main' | 'settings' | 'liked' | 'history' | 'watch_later' | 'downloads'
  >('main');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistDesc, setNewPlaylistDesc] = useState('');

  const displayHistory = history;
  const initialLetter = (userName.trim()[0] || 'U').toUpperCase();
  const validEmail =
    userEmail && userEmail !== 'bikashjana2005@gmail.com' ? userEmail : '';
  const userHandle = validEmail
    ? validEmail.includes('@')
      ? `@${validEmail.split('@')[0]}`
      : `@${validEmail}`
    : '@user';

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    onCreatePlaylist(newPlaylistName, newPlaylistDesc);
    setNewPlaylistName('');
    setNewPlaylistDesc('');
    setShowCreateModal(false);
    onShowToast('Playlist created successfully!', 'success');
  };

  const selectedPlaylist = playlists.find((p) => p.id === selectedPlaylistId);

  // Sub-view: Focused Settings (inside merged You & Settings tab)
  if (activeView === 'settings' && settingsContent) {
    return (
      <div className="w-full bg-transparent text-[var(--m3-on-surface)] min-h-screen pb-44 sm:pb-48 px-0 py-0 space-y-2.5 animate-fade-in">
        <div className="m3-edge-section border-t-0 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveView('main')}
            className="min-h-[40px] px-4 m3-sub-card text-[var(--m3-on-surface)] rounded-full text-xs font-bold flex items-center gap-2 cursor-pointer m3-expressive-bounce"
          >
            <ArrowLeft size={15} />
            <span>Back to You</span>
          </button>
          <span className="font-display text-sm font-extrabold text-[var(--m3-on-surface-variant)]">
            Account & Preferences
          </span>
        </div>
        {settingsContent}
      </div>
    );
  }

  // Sub-view: Downloads
  if (activeView === 'downloads') {
    return (
      <div className="w-full bg-transparent text-[var(--m3-on-surface)] min-h-screen pb-36 px-4 sm:px-6 py-3">
        <YouTubeDownloads
          downloadedTracks={downloadedTracks}
          onPlay={onPlay}
          currentTrackId={currentTrackId}
          onRemoveDownload={onRemoveDownload}
          onClearAllDownloads={onClearAllDownloads}
          onOpenAddToPlaylist={onOpenAddToPlaylist}
          onOpenMetadata={onOpenMetadata}
          onShowToast={onShowToast}
          onBack={() => setActiveView('main')}
        />
      </div>
    );
  }

  // Sub-view: Liked Videos
  if (activeView === 'liked') {
    return (
      <div className="w-full bg-transparent text-[var(--m3-on-surface)] min-h-screen pb-36 px-4 sm:px-6 py-3">
        <button
          type="button"
          onClick={() => setActiveView('main')}
          className="mb-4 min-h-[44px] px-4 m3-sub-card text-[var(--m3-on-surface)] rounded-full text-xs font-bold flex items-center gap-2 cursor-pointer m3-expressive-bounce"
        >
          <ArrowLeft size={15} />
          <span>Back to You</span>
        </button>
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
      </div>
    );
  }

  // Sub-view: Full History
  if (activeView === 'history') {
    return (
      <div className="w-full bg-transparent text-[var(--m3-on-surface)] min-h-screen pb-36 px-4 sm:px-6 py-3">
        <button
          type="button"
          onClick={() => setActiveView('main')}
          className="mb-4 min-h-[44px] px-4 m3-sub-card text-[var(--m3-on-surface)] rounded-full text-xs font-bold flex items-center gap-2 cursor-pointer m3-expressive-bounce"
        >
          <ArrowLeft size={15} />
          <span>Back to You</span>
        </button>
        <YouTubeHistory
          historyTracks={displayHistory}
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
    );
  }

  // Sub-view: Playlist Detail
  if (selectedPlaylist) {
    return (
      <div className="w-full bg-transparent text-[var(--m3-on-surface)] min-h-screen pb-36 px-4 sm:px-6 py-3">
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
    );
  }

  return (
    <div className="w-full bg-transparent text-[var(--m3-on-surface)] min-h-screen pb-44 sm:pb-48 px-0 py-0 select-none space-y-2.5 animate-fade-in">
      {/* ========================================================================= */}
      {/* SECTION 1: MATERIAL 3 EXPRESSIVE PROFILE HERO & QUICK ACTIONS             */}
      {/* ========================================================================= */}
      <section className="m3-edge-section border-t-0 px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-4">
        <div className="flex items-center gap-4">
          {userPhoto && userPhoto.trim() ? (
            <img
              src={userPhoto}
              alt={userName}
              referrerPolicy="no-referrer"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-[26px] object-cover border-2 border-[var(--accent-primary)] m3-elevation-1 shrink-0"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          ) : (
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-[26px] bg-accent-gradient text-white flex items-center justify-center font-display text-2xl sm:text-3xl font-extrabold shadow-accent-glow border border-white/20 shrink-0">
              {initialLetter}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--m3-on-surface)] tracking-tight truncate">
                {userName}
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--m3-primary)]">
                <ShieldCheck size={14} />
                <span>Verified</span>
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[var(--m3-on-surface-variant)] font-medium mt-0.5 truncate">
              {userHandle}
              {validEmail ? (
                <>
                  <span className="mx-1.5 opacity-60">·</span>
                  <span className="font-mono text-[var(--m3-primary)]">
                    {validEmail}
                  </span>
                </>
              ) : null}
            </p>

            <div className="flex items-center gap-2 mt-1.5 flex-wrap text-xs font-semibold text-[var(--m3-on-surface-variant)]">
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <Wifi size={12} />
                <span>Real-time sync</span>
              </span>
              <span className="opacity-50">·</span>
              <span className="inline-flex items-center gap-1 text-[var(--m3-primary)]">
                <Zap size={12} className="fill-current" />
                <span>{videoQuality || '144p'} data saver</span>
              </span>
            </div>
          </div>
        </div>

        {/* Expressive Tonal Action Strip */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
          <button
            type="button"
            onClick={() => {
              if (onOpenChannelDetails) {
                onOpenChannelDetails(userName);
              } else {
                onShowToast(`Viewing channel for ${userName}`, 'info');
              }
            }}
            className="min-h-[40px] px-4 rounded-full m3-sub-card text-[var(--m3-on-surface)] text-xs font-bold m3-expressive-bounce shrink-0 cursor-pointer whitespace-nowrap"
          >
            View channel
          </button>

          <button
            type="button"
            onClick={() =>
              onShowToast(
                'Ai Music Stream Premium is active with Ad-Free playback',
                'success'
              )
            }
            className="m3-filled-btn min-h-[40px] px-4 text-xs shrink-0 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
          >
            <Sparkles size={13} className="fill-white" />
            <span>Premium</span>
          </button>

          <button
            type="button"
            onClick={onOpenAuthModal}
            className="m3-tonal-btn min-h-[40px] px-4 text-xs shrink-0 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
          >
            <Play size={13} className="fill-current" />
            <span>Connect YouTube{validEmail ? ` (${validEmail})` : ''}</span>
          </button>

          <button
            type="button"
            onClick={onOpenAuthModal}
            className="min-h-[40px] px-4 rounded-full m3-sub-card text-[var(--m3-on-surface)] text-xs font-bold m3-expressive-bounce shrink-0 cursor-pointer whitespace-nowrap"
          >
            Switch account
          </button>

          {onOpenShareModal && (
            <button
              type="button"
              onClick={onOpenShareModal}
              className="min-h-[40px] px-4 rounded-full m3-sub-card text-[var(--m3-on-surface)] text-xs font-bold m3-expressive-bounce shrink-0 cursor-pointer flex items-center gap-1.5 hover:text-[var(--m3-primary)] whitespace-nowrap"
              title="Share App"
            >
              <Share2 size={13} className="text-[var(--m3-primary)]" />
              <span>Share</span>
            </button>
          )}

          {onToggleDataSaverMode && (
            <button
              type="button"
              onClick={() => onToggleDataSaverMode(!isDataSaverMode)}
              className={`min-h-[40px] px-4 rounded-full text-xs font-bold m3-expressive-bounce shrink-0 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                isDataSaverMode
                  ? 'm3-tonal-btn'
                  : 'm3-sub-card text-[var(--m3-on-surface-variant)]'
              }`}
              title="Toggle Data Saver"
            >
              <Zap size={13} className={isDataSaverMode ? 'fill-current' : ''} />
              <span>{isDataSaverMode ? 'Data saver on' : 'Data saver off'}</span>
            </button>
          )}

          {(settingsContent || onOpenSettings) && (
            <button
              type="button"
              onClick={() => {
                if (settingsContent) setActiveView('settings');
                else onOpenSettings?.();
              }}
              className="w-10 h-10 rounded-full m3-sub-card flex items-center justify-center text-[var(--m3-on-surface)] shrink-0 cursor-pointer m3-expressive-bounce"
              title="Open Settings"
              aria-label="Open Settings"
            >
              <Sliders size={15} />
            </button>
          )}
        </div>

        {/* Expressive Quick Stats Bento Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => setActiveView('history')}
            className="m3-sub-card m3-expressive-bounce p-3.5 rounded-[22px] text-left cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <Clock size={16} className="text-[var(--m3-primary)]" />
              <ChevronRight size={14} className="text-[var(--m3-on-surface-variant)] group-hover:translate-x-0.5 transition-transform" />
            </div>
            <div className="font-display text-xl font-extrabold text-[var(--m3-on-surface)] tabular-nums leading-none">
              {displayHistory.length}
            </div>
            <div className="text-xs font-medium text-[var(--m3-on-surface-variant)] mt-1">
              Watch history
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('liked')}
            className="m3-sub-card m3-expressive-bounce p-3.5 rounded-[22px] text-left cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <ThumbsUp size={16} className="text-[var(--m3-primary)]" />
              <ChevronRight size={14} className="text-[var(--m3-on-surface-variant)] group-hover:translate-x-0.5 transition-transform" />
            </div>
            <div className="font-display text-xl font-extrabold text-[var(--m3-on-surface)] tabular-nums leading-none">
              {favorites.length}
            </div>
            <div className="text-xs font-medium text-[var(--m3-on-surface-variant)] mt-1">
              Liked videos
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              if (playlists.length > 0) setSelectedPlaylistId(playlists[0].id);
              else setShowCreateModal(true);
            }}
            className="m3-sub-card m3-expressive-bounce p-3.5 rounded-[22px] text-left cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <ListPlus size={16} className="text-[var(--m3-primary)]" />
              <ChevronRight size={14} className="text-[var(--m3-on-surface-variant)] group-hover:translate-x-0.5 transition-transform" />
            </div>
            <div className="font-display text-xl font-extrabold text-[var(--m3-on-surface)] tabular-nums leading-none">
              {playlists.length}
            </div>
            <div className="text-xs font-medium text-[var(--m3-on-surface-variant)] mt-1">
              Playlists
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('downloads')}
            className="m3-sub-card m3-expressive-bounce p-3.5 rounded-[22px] text-left cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <Download size={16} className="text-emerald-600 dark:text-emerald-400" />
              <ChevronRight size={14} className="text-[var(--m3-on-surface-variant)] group-hover:translate-x-0.5 transition-transform" />
            </div>
            <div className="font-display text-xl font-extrabold text-[var(--m3-on-surface)] tabular-nums leading-none">
              {downloadedTracks.length}
            </div>
            <div className="text-xs font-medium text-[var(--m3-on-surface-variant)] mt-1">
              Downloads
            </div>
          </button>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-3 border-t border-[var(--m3-outline-variant)]">
          <button
            type="button"
            onClick={() => setActiveView('main')}
            className={`min-h-[40px] px-4 rounded-full text-xs font-bold transition-all cursor-pointer shrink-0 whitespace-nowrap m3-expressive-bounce ${
              activeView === 'main'
                ? 'm3-filled-btn'
                : 'm3-sub-card text-[var(--m3-on-surface-variant)]'
            }`}
          >
            Overview
          </button>

          {settingsContent && (
            <button
              type="button"
              onClick={() => setActiveView('settings')}
              className={`min-h-[40px] px-4 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 whitespace-nowrap m3-expressive-bounce ${
                activeView === 'settings'
                  ? 'm3-filled-btn'
                  : 'm3-sub-card text-[var(--m3-on-surface)]'
              }`}
            >
              <Settings size={13} className="text-[var(--m3-primary)]" />
              <span>Settings</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveView('liked')}
            className={`min-h-[40px] px-4 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 whitespace-nowrap m3-expressive-bounce ${
              activeView === 'liked'
                ? 'm3-filled-btn'
                : 'm3-sub-card text-[var(--m3-on-surface)]'
            }`}
          >
            <ThumbsUp size={13} className="text-[var(--m3-primary)]" />
            <span>Liked</span>
            <span className="font-mono text-[11px] opacity-75 tabular-nums">
              {favorites.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('history')}
            className={`min-h-[40px] px-4 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 whitespace-nowrap m3-expressive-bounce ${
              activeView === 'history'
                ? 'm3-filled-btn'
                : 'm3-sub-card text-[var(--m3-on-surface)]'
            }`}
          >
            <Clock size={13} />
            <span>History</span>
            <span className="font-mono text-[11px] opacity-75 tabular-nums">
              {displayHistory.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('downloads')}
            className={`min-h-[40px] px-4 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 whitespace-nowrap m3-expressive-bounce ${
              activeView === 'downloads'
                ? 'm3-filled-btn'
                : 'm3-sub-card text-[var(--m3-on-surface)]'
            }`}
          >
            <Download size={13} />
            <span>Downloads</span>
            <span className="font-mono text-[11px] opacity-75 tabular-nums">
              {downloadedTracks.length}
            </span>
          </button>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 2: PLAYBACK PROFILE SUMMARY                                       */}
      {/* ========================================================================= */}
      <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-4 sm:py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-[18px] bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-[var(--accent-border)] flex items-center justify-center shrink-0">
            <Radio size={20} />
          </div>
          <div>
            <h3 className="font-display text-sm sm:text-base font-extrabold text-[var(--m3-on-surface)] tracking-tight">
              Playback & Material You engine
            </h3>
            <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
              Active stream profile set to{' '}
              <span className="font-bold text-[var(--m3-primary)]">
                {videoQuality || '144p'}
              </span>{' '}
              for fast, reliable playback.
            </p>
          </div>
        </div>

        {(settingsContent || onOpenSettings) && (
          <button
            type="button"
            onClick={() => {
              if (settingsContent) setActiveView('settings');
              else onOpenSettings?.();
            }}
            className="m3-tonal-btn min-h-[40px] px-4 text-xs shrink-0 cursor-pointer whitespace-nowrap"
          >
            Adjust quality
          </button>
        )}
      </section>

      {/* ========================================================================= */}
      {/* SECTION 3: WATCH HISTORY CAROUSEL SECTION                                 */}
      {/* ========================================================================= */}
      <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-3.5">
        <div
          onClick={() => setActiveView('history')}
          className="flex items-center justify-between cursor-pointer group pb-3 border-b border-[var(--m3-outline-variant)]"
        >
          <div className="flex items-center gap-1.5">
            <h3 className="font-display text-base sm:text-lg font-extrabold text-[var(--m3-on-surface)] group-hover:text-[var(--m3-primary)] transition-colors tracking-tight">
              Watch history
            </h3>
            <ChevronRight
              size={18}
              className="text-[var(--m3-on-surface-variant)] group-hover:text-[var(--m3-primary)] group-hover:translate-x-0.5 transition-all"
            />
          </div>
          <span className="text-xs font-bold text-[var(--m3-primary)]">
            View all
          </span>
        </div>

        {displayHistory.length > 0 ? (
          <div className="flex gap-3 overflow-x-auto no-scrollbar py-0.5">
            {displayHistory.slice(0, 15).map((item, idx) => {
              const ytid = extractYouTubeId(item.id || item.youtubeUrl || '');
              const thumbUrl =
                ytid && ytid.length === 11
                  ? `https://i.ytimg.com/vi/${ytid}/hqdefault.jpg`
                  : item.thumbnail && !item.thumbnail.includes('unsplash')
                  ? item.thumbnail
                  : `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`;

              return (
                <div
                  key={`hist-${item.id || idx}-${idx}`}
                  onClick={() => onPlay(item)}
                  className="m3-sub-card p-2.5 rounded-[22px] w-48 sm:w-52 shrink-0 space-y-2.5 cursor-pointer group"
                >
                  <div className="aspect-video w-full rounded-[15px] overflow-hidden bg-[var(--m3-surface-container-highest)] border border-[var(--m3-outline-variant)] relative">
                    {idx === 0 && (
                      <span
                        className="absolute top-1.5 left-1.5 z-10 px-2 py-0.5 rounded-full text-white text-[10px] font-bold flex items-center gap-1"
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                      >
                        <Tv size={10} />
                        Last played
                      </span>
                    )}
                    <img
                      src={thumbUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        if (ytid) {
                          (e.target as HTMLImageElement).src = `https://i.ytimg.com/vi/${ytid}/mqdefault.jpg`;
                        }
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <div
                        className="w-9 h-9 rounded-[14px] text-white flex items-center justify-center shadow-md"
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                      >
                        <Play size={15} className="fill-white translate-x-0.5" />
                      </div>
                    </div>
                    <span className="absolute bottom-1.5 right-1.5 bg-black/80 text-white text-[10px] font-mono px-1.5 py-0.5 rounded-md tabular-nums">
                      {item.duration || '3:30'}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-1 px-0.5">
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-bold text-[var(--m3-on-surface)] leading-snug line-clamp-2 group-hover:text-[var(--m3-primary)] transition-colors">
                        {item.title}
                      </h4>
                      <p className="text-[11px] text-[var(--m3-on-surface-variant)] mt-0.5 truncate">
                        {item.channel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onOpenMetadata) onOpenMetadata(item);
                      }}
                      className="w-8 h-8 flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] rounded-full transition-colors shrink-0"
                      aria-label="Track details"
                    >
                      <MoreVertical size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="m3-sub-card py-7 px-4 rounded-[22px] text-center">
            <p className="font-display text-sm font-bold text-[var(--m3-on-surface)]">
              No watch history yet
            </p>
            <p className="text-xs text-[var(--m3-on-surface-variant)] mt-1">
              Videos you play are saved here automatically in real time.
            </p>
          </div>
        )}
      </section>

      {/* ========================================================================= */}
      {/* SECTION 4: PLAYLISTS & COLLECTIONS SECTION                                */}
      {/* ========================================================================= */}
      <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--m3-outline-variant)]">
          <h3 className="font-display text-base sm:text-lg font-extrabold text-[var(--m3-on-surface)] tracking-tight">
            Playlists & collections
          </h3>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="m3-tonal-btn min-h-[40px] px-4 flex items-center gap-1.5 text-xs cursor-pointer whitespace-nowrap"
          >
            <Plus size={15} />
            <span>New playlist</span>
          </button>
        </div>

        {/* M3 Segmented Filter Bar */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveFilter('recents')}
            className={`min-h-[40px] px-4 rounded-full text-xs font-bold flex items-center gap-1 transition-all cursor-pointer shrink-0 whitespace-nowrap m3-expressive-bounce ${
              activeFilter === 'recents'
                ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-[var(--accent-border)]'
                : 'm3-sub-card text-[var(--m3-on-surface-variant)]'
            }`}
          >
            <span>Recents</span>
            <ChevronDown size={14} />
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('playlists')}
            className={`min-h-[40px] px-4 rounded-full text-xs font-bold transition-all cursor-pointer shrink-0 whitespace-nowrap m3-expressive-bounce ${
              activeFilter === 'playlists'
                ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-[var(--accent-border)]'
                : 'm3-sub-card text-[var(--m3-on-surface-variant)]'
            }`}
          >
            Playlists
          </button>

          <button
            type="button"
            onClick={() => setActiveView('liked')}
            className="min-h-[40px] px-4 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 whitespace-nowrap m3-sub-card text-[var(--m3-on-surface)] m3-expressive-bounce"
          >
            <ThumbsUp size={12} className="text-[var(--m3-primary)]" />
            <span className="tabular-nums">Liked ({favorites.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('music')}
            className={`min-h-[40px] px-4 rounded-full text-xs font-bold transition-all cursor-pointer shrink-0 whitespace-nowrap m3-expressive-bounce ${
              activeFilter === 'music'
                ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-[var(--accent-border)]'
                : 'm3-sub-card text-[var(--m3-on-surface-variant)]'
            }`}
          >
            Music
          </button>
        </div>

        {/* Bordered M3 Playlist Rows */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* ITEM 1: Liked videos */}
          <div
            onClick={() => setActiveView('liked')}
            className="m3-sub-card p-3 rounded-[24px] flex items-center justify-between gap-3 group cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-28 sm:w-32 aspect-video rounded-[16px] overflow-hidden bg-accent-gradient border border-[var(--m3-outline-variant)] relative shrink-0 flex items-center justify-center">
                {favorites[0] ? (
                  <img
                    src={
                      extractYouTubeId(favorites[0].id || favorites[0].youtubeUrl || '')
                        ? `https://i.ytimg.com/vi/${extractYouTubeId(
                            favorites[0].id || favorites[0].youtubeUrl || ''
                          )}/hqdefault.jpg`
                        : favorites[0].thumbnail
                    }
                    alt="Liked videos"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : null}
                <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                  <ThumbsUp size={18} className="fill-white text-white" />
                </div>
                <span className="absolute bottom-1.5 right-1.5 bg-black/80 text-white text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md tabular-nums">
                  {favorites.length}
                </span>
              </div>

              <div className="min-w-0">
                <h4 className="font-display text-sm sm:text-base font-extrabold text-[var(--m3-on-surface)] group-hover:text-[var(--m3-primary)] transition-colors truncate">
                  Liked videos
                </h4>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5 tabular-nums">
                  Auto-updated · {favorites.length}{' '}
                  {favorites.length === 1 ? 'video' : 'videos'}
                </p>
                {favorites[0] && (
                  <p className="text-[11px] text-[var(--m3-primary)] truncate mt-0.5 font-semibold">
                    Latest: {favorites[0].title}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onShowToast('Liked videos playlist options', 'info');
              }}
              className="w-10 h-10 flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] rounded-full transition-colors shrink-0"
              aria-label="Liked videos options"
            >
              <MoreVertical size={18} />
            </button>
          </div>

          {/* ITEM 2: Downloads */}
          <div
            onClick={() => setActiveView('downloads')}
            className="m3-sub-card p-3 rounded-[24px] flex items-center justify-between gap-3 group cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-28 sm:w-32 aspect-video rounded-[16px] overflow-hidden bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 border border-[var(--m3-outline-variant)] relative shrink-0 flex items-center justify-center">
                {downloadedTracks.length > 0 && downloadedTracks[0].thumbnail ? (
                  <img
                    src={downloadedTracks[0].thumbnail}
                    alt="Downloads"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                ) : null}
                <div className="absolute inset-0 bg-emerald-950/35 flex items-center justify-center">
                  <Download size={20} className="text-white drop-shadow-md" />
                </div>
                <span className="absolute bottom-1.5 right-1.5 bg-emerald-700/95 text-white text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md tabular-nums">
                  {downloadedTracks.length > 0
                    ? `${downloadedTracks.length} saved`
                    : 'Offline'}
                </span>
              </div>

              <div className="min-w-0">
                <h4 className="font-display text-sm sm:text-base font-extrabold text-[var(--m3-on-surface)] group-hover:text-[var(--m3-primary)] transition-colors truncate">
                  Downloads
                </h4>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5 truncate tabular-nums">
                  {downloadedTracks.length > 0
                    ? `${downloadedTracks.length} tracks · Saved on device`
                    : 'Saved on device · Offline ready'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveView('downloads');
              }}
              className="w-10 h-10 flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] rounded-full transition-colors shrink-0"
              aria-label="Open downloads"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          {/* ITEM 3: Playlist "Song" */}
          <div
            onClick={() => {
              if (playlists.length > 0) {
                setSelectedPlaylistId(playlists[0].id);
              } else {
                onCreatePlaylist('Song', 'Public Playlist');
                onShowToast('Opened playlist: Song', 'info');
              }
            }}
            className="m3-sub-card p-3 rounded-[24px] flex items-center justify-between gap-3 group cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-28 sm:w-32 aspect-video rounded-[16px] overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 border border-[var(--m3-outline-variant)] relative shrink-0 flex items-center justify-center">
                {playlists[0]?.tracks?.[0]?.thumbnail ? (
                  <img
                    src={playlists[0].tracks[0].thumbnail}
                    alt="Song"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <Music2 size={24} className="text-white/90" />
                )}
                <div className="absolute right-0 top-0 bottom-0 w-10 bg-black/65 border-l border-white/15 flex items-center justify-center">
                  <ListPlus size={16} className="text-white" />
                </div>
              </div>

              <div className="min-w-0">
                <h4 className="font-display text-sm sm:text-base font-extrabold text-[var(--m3-on-surface)] group-hover:text-[var(--m3-primary)] transition-colors truncate">
                  Song
                </h4>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  Public · Playlist
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onShowToast('Playlist options for Song', 'info');
              }}
              className="w-10 h-10 flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] rounded-full transition-colors shrink-0"
              aria-label="Playlist options"
            >
              <MoreVertical size={18} />
            </button>
          </div>

          {/* Dynamic User Playlists */}
          {playlists.map((playlist, idx) => {
            if (playlist.name === 'Song') return null;
            const coverThumb = playlist.tracks[0]?.thumbnail || '';

            return (
              <div
                key={`lib-playlist-${playlist.id}-${idx}`}
                onClick={() => setSelectedPlaylistId(playlist.id)}
                className="m3-sub-card p-3 rounded-[24px] flex items-center justify-between gap-3 group cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-28 sm:w-32 aspect-video rounded-[16px] overflow-hidden bg-[var(--m3-surface-container-highest)] border border-[var(--m3-outline-variant)] relative shrink-0 flex items-center justify-center">
                    {coverThumb ? (
                      <img
                        src={coverThumb}
                        alt={playlist.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <Music2 size={22} className="text-[var(--m3-primary)]" />
                    )}
                    <div className="absolute right-0 top-0 bottom-0 w-10 bg-black/65 border-l border-white/15 flex flex-col items-center justify-center text-white">
                      <span className="text-[10px] font-mono font-bold tabular-nums">
                        {playlist.tracks.length}
                      </span>
                      <ListPlus size={14} />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <h4 className="font-display text-sm sm:text-base font-extrabold text-[var(--m3-on-surface)] group-hover:text-[var(--m3-primary)] transition-colors truncate">
                      {playlist.name}
                    </h4>
                    <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5 tabular-nums">
                      Playlist · {playlist.tracks.length}{' '}
                      {playlist.tracks.length === 1 ? 'video' : 'videos'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeletePlaylist(playlist.id);
                    onShowToast('Playlist removed', 'info');
                  }}
                  className="w-10 h-10 flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-primary)] rounded-full transition-colors shrink-0"
                  title="Delete playlist"
                  aria-label={`Delete ${playlist.name}`}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 5: MERGED SETTINGS & PREFERENCES (INLINE EDGE-TO-EDGE)            */}
      {/* ========================================================================= */}
      {settingsContent && (
        <div id="you-settings-section" className="w-full space-y-2.5">
          {settingsContent}
        </div>
      )}

      {/* Material 3 Expressive Create Playlist Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 select-none animate-fade-in">
          <div className="w-full max-w-md bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline)] rounded-[30px] p-6 m3-elevation-3 space-y-4">
            <h3 className="font-display text-lg font-extrabold text-[var(--m3-on-surface)] flex items-center gap-3">
              <div className="w-10 h-10 rounded-[16px] bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center">
                <ListPlus size={18} />
              </div>
              <span>Create playlist</span>
            </h3>

            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-[var(--m3-on-surface-variant)] block mb-1.5">
                  Playlist title
                </label>
                <input
                  type="text"
                  required
                  value={newPlaylistName}
                  onChange={(e) => setNewPlaylistName(e.target.value)}
                  placeholder="e.g. Late Night Favorites"
                  className="w-full h-11 px-4 bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)] rounded-[16px] text-sm font-medium text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--m3-on-surface-variant)] block mb-1.5">
                  Description (optional)
                </label>
                <input
                  type="text"
                  value={newPlaylistDesc}
                  onChange={(e) => setNewPlaylistDesc(e.target.value)}
                  placeholder="e.g. Hand-picked songs for chill vibes"
                  className="w-full h-11 px-4 bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)] rounded-[16px] text-sm font-medium text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 min-h-[44px] text-xs font-bold text-[var(--m3-on-surface)] m3-sub-card rounded-full cursor-pointer m3-expressive-bounce"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] text-xs m3-filled-btn cursor-pointer"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

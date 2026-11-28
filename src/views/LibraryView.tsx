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
  Music2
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
  isYouTubeSyncing = false
}) => {
  const [activeFilter, setActiveFilter] = useState<'recents' | 'playlists' | 'music'>('recents');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<
    'main' | 'liked' | 'history' | 'watch_later' | 'downloads'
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

  // Sub-view: Downloads
  if (activeView === 'downloads') {
    return (
      <div className="w-full bg-transparent text-slate-900 dark:text-white min-h-screen pb-36 px-3.5 sm:px-6 py-3">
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
      <div className="w-full bg-transparent text-slate-900 dark:text-white min-h-screen pb-36 px-3.5 sm:px-6 py-3">
        <button
          type="button"
          onClick={() => setActiveView('main')}
          className="mb-4 min-h-[44px] px-4 m3-sub-card text-slate-800 dark:text-white rounded-full text-xs font-bold flex items-center gap-2 cursor-pointer m3-expressive-bounce"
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
      <div className="w-full bg-transparent text-slate-900 dark:text-white min-h-screen pb-36 px-3.5 sm:px-6 py-3">
        <button
          type="button"
          onClick={() => setActiveView('main')}
          className="mb-4 min-h-[44px] px-4 m3-sub-card text-slate-800 dark:text-white rounded-full text-xs font-bold flex items-center gap-2 cursor-pointer m3-expressive-bounce"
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
      <div className="w-full bg-transparent text-slate-900 dark:text-white min-h-screen pb-36 px-3.5 sm:px-6 py-3">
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
    <div className="w-full bg-transparent text-slate-900 dark:text-white min-h-screen pb-44 sm:pb-48 px-0 py-0 select-none space-y-2.5 animate-fade-in">
      {/* ========================================================================= */}
      {/* SECTION 1: MATERIAL 3 EXPRESSIVE PROFILE & ACCOUNT NAVIGATION SECTION     */}
      {/* ========================================================================= */}
      <section className="m3-edge-section border-t-0 px-3.5 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
        <div className="flex items-center gap-4">
          {userPhoto && userPhoto.trim() ? (
            <img
              src={userPhoto}
              alt={userName}
              referrerPolicy="no-referrer"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-[22px] object-cover border-2 border-rose-500/40 shadow-md shrink-0"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          ) : (
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-[22px] bg-gradient-to-tr from-rose-600 via-red-600 to-amber-500 text-white flex items-center justify-center text-2xl sm:text-3xl font-black shadow-md border-2 border-white/30 dark:border-white/15 shrink-0">
              {initialLetter}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                {userName}
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[10px] bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-rose-500/20 text-[10px] font-bold">
                <ShieldCheck size={12} className="text-rose-500" />
                <span>Verified</span>
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 font-medium mt-0.5 truncate">
              {userHandle}
              {validEmail ? (
                <>
                  <span className="text-slate-400 dark:text-zinc-600 mx-1.5">·</span>
                  <span className="text-rose-600 dark:text-rose-400 font-mono">
                    {validEmail}
                  </span>
                </>
              ) : null}
            </p>

            <div className="flex items-center gap-2.5 mt-1.5 flex-wrap text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <Wifi size={12} />
                <span>Real-Time Sync Connected</span>
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                <Zap size={12} className="fill-current" />
                <span>Default: {videoQuality || '144p'} Data Saver</span>
              </span>
            </div>
          </div>
        </div>

        {/* M3 Tonal Action Strip */}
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
            className="min-h-[40px] px-4 rounded-[16px] m3-sub-card text-slate-800 dark:text-white text-xs font-bold m3-expressive-bounce shrink-0 cursor-pointer whitespace-nowrap"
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
            className="min-h-[40px] px-4 rounded-[16px] bg-gradient-to-r from-rose-600 to-red-600 text-white text-xs font-bold m3-expressive-bounce shrink-0 cursor-pointer flex items-center gap-1.5 shadow-sm shadow-rose-600/25 whitespace-nowrap"
          >
            <Sparkles size={13} className="fill-white" />
            <span>Get Premium</span>
          </button>

          <button
            type="button"
            onClick={onOpenAuthModal}
            className="min-h-[40px] px-4 rounded-[16px] bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-rose-500/25 text-xs font-bold m3-expressive-bounce shrink-0 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
          >
            <Play size={13} className="fill-current text-rose-600 dark:text-rose-400" />
            <span>Connect YouTube{validEmail ? ` (${validEmail})` : ''}</span>
          </button>

          <button
            type="button"
            onClick={onOpenAuthModal}
            className="min-h-[40px] px-4 rounded-[16px] m3-sub-card text-slate-800 dark:text-white text-xs font-bold m3-expressive-bounce shrink-0 cursor-pointer whitespace-nowrap"
          >
            Switch account
          </button>

          {onOpenShareModal && (
            <button
              type="button"
              onClick={onOpenShareModal}
              className="min-h-[40px] px-4 rounded-[16px] m3-sub-card text-slate-800 dark:text-white text-xs font-bold m3-expressive-bounce shrink-0 cursor-pointer flex items-center gap-1.5 hover:text-rose-600 dark:hover:text-rose-400 whitespace-nowrap"
              title="View Deployment Status & Live Sharing Link"
            >
              <Share2 size={13} className="text-rose-500" />
              <span>Share App</span>
            </button>
          )}

          {onToggleDataSaverMode && (
            <button
              type="button"
              onClick={() => onToggleDataSaverMode(!isDataSaverMode)}
              className={`min-h-[40px] px-4 rounded-[16px] text-xs font-bold m3-expressive-bounce shrink-0 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                isDataSaverMode
                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/35'
                  : 'm3-sub-card text-slate-700 dark:text-zinc-300'
              }`}
              title="Toggle Data Saver"
            >
              <Zap
                size={13}
                className={isDataSaverMode ? 'fill-current text-rose-500' : 'text-zinc-400'}
              />
              <span>{isDataSaverMode ? 'Data Saver: ON' : 'Data Saver: OFF'}</span>
            </button>
          )}

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="w-10 h-10 rounded-[16px] m3-sub-card flex items-center justify-center text-slate-700 dark:text-zinc-200 shrink-0 cursor-pointer m3-expressive-bounce"
              title="Open Settings"
            >
              <Sliders size={15} />
            </button>
          )}
        </div>

        {/* Section Navigation Tabs (separated by hairline border) */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-3 border-t border-[var(--m3-outline-variant)]">
          <button
            type="button"
            onClick={() => setActiveView('main')}
            className={`min-h-[40px] px-4 rounded-[16px] text-xs font-bold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
              activeView === 'main'
                ? 'bg-rose-600 text-white shadow-sm border border-rose-500'
                : 'm3-sub-card text-slate-700 dark:text-zinc-300'
            }`}
          >
            Overview
          </button>

          <button
            type="button"
            onClick={() => setActiveView('liked')}
            className={`min-h-[40px] px-4 rounded-[16px] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 whitespace-nowrap ${
              activeView === 'liked'
                ? 'bg-rose-600 text-white shadow-sm border border-rose-500'
                : 'm3-sub-card text-slate-700 dark:text-zinc-300'
            }`}
          >
            <ThumbsUp size={13} className="fill-current text-rose-500" />
            <span>Liked videos</span>
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-black bg-rose-500/15 text-rose-600 dark:text-rose-400 tabular-nums">
              {favorites.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('history')}
            className={`min-h-[40px] px-4 rounded-[16px] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 whitespace-nowrap ${
              activeView === 'history'
                ? 'bg-rose-600 text-white shadow-sm border border-rose-500'
                : 'm3-sub-card text-slate-700 dark:text-zinc-300'
            }`}
          >
            <Clock size={13} />
            <span>History</span>
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-black bg-slate-200 dark:bg-zinc-700 tabular-nums">
              {displayHistory.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('downloads')}
            className={`min-h-[40px] px-4 rounded-[16px] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 whitespace-nowrap ${
              activeView === 'downloads'
                ? 'bg-rose-600 text-white shadow-sm border border-rose-500'
                : 'm3-sub-card text-slate-700 dark:text-zinc-300'
            }`}
          >
            <Download size={13} />
            <span>Downloads</span>
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-black bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 tabular-nums">
              {downloadedTracks.length}
            </span>
          </button>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 2: THEME & QUALITY STATUS STRIP                                   */}
      {/* ========================================================================= */}
      <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-4 sm:py-5 border-rose-500/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-[18px] bg-[var(--m3-primary-container)] text-rose-600 dark:text-rose-300 border border-rose-500/25 flex items-center justify-center shrink-0">
            <Radio size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                Playback & Theme Engine
              </span>
              <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-rose-600 text-white">
                Ai Music Red & Rose
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-600 dark:text-zinc-300 mt-0.5">
              Default playback configured for smooth streaming with{' '}
              <span className="font-bold text-rose-600 dark:text-rose-400">
                {videoQuality || '144p'}
              </span>{' '}
              active profile.
            </p>
          </div>
        </div>

        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[40px] px-4 m3-sub-card text-slate-800 dark:text-white text-xs font-bold rounded-[16px] shrink-0 cursor-pointer m3-expressive-bounce whitespace-nowrap"
          >
            Adjust Quality Settings
          </button>
        )}
      </section>

      {/* ========================================================================= */}
      {/* SECTION 3: WATCH HISTORY CAROUSEL SECTION                                 */}
      {/* ========================================================================= */}
      <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-3.5">
        <div
          onClick={() => setActiveView('history')}
          className="flex items-center justify-between cursor-pointer group pb-3 border-b border-[var(--m3-outline-variant)]"
        >
          <div className="flex items-center gap-1.5">
            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
              History
            </h3>
            <ChevronRight
              size={18}
              className="text-slate-400 group-hover:text-rose-600 dark:group-hover:text-rose-400 group-hover:translate-x-0.5 transition-all"
            />
          </div>
          <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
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
                  className="m3-sub-card p-2 rounded-[20px] w-44 sm:w-48 shrink-0 space-y-2 cursor-pointer group"
                >
                  <div className="aspect-video w-full rounded-[14px] overflow-hidden bg-slate-900 border border-[var(--m3-outline-variant)] relative">
                    {idx === 0 && (
                      <span className="absolute top-1.5 left-1.5 z-10 px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[9px] font-black uppercase tracking-wider flex items-center gap-1">
                        <Tv size={10} />
                        Last Played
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
                      <div className="w-8 h-8 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-md">
                        <Play size={14} className="fill-white translate-x-0.5" />
                      </div>
                    </div>
                    <span className="absolute bottom-1.5 right-1.5 bg-black/85 text-white text-[10px] font-mono px-1.5 py-0.5 rounded tabular-nums">
                      {item.duration || '3:30'}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-1 px-0.5">
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-semibold text-slate-900 dark:text-white leading-snug line-clamp-2 group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
                        {item.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 truncate">
                        {item.channel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onOpenMetadata) onOpenMetadata(item);
                      }}
                      className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-full transition-colors shrink-0"
                    >
                      <MoreVertical size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="m3-sub-card py-7 px-4 rounded-[20px] text-center">
            <p className="text-xs font-bold text-slate-700 dark:text-zinc-200">
              No watch history yet
            </p>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
              Videos you watch are saved here automatically in real-time.
            </p>
          </div>
        )}
      </section>

      {/* ========================================================================= */}
      {/* SECTION 4: PLAYLISTS & COLLECTIONS SECTION                                */}
      {/* ========================================================================= */}
      <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--m3-outline-variant)]">
          <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
            Playlists & Collections
          </h3>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="min-h-[40px] px-3.5 rounded-[16px] bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-rose-500/25 flex items-center gap-1.5 text-xs font-bold cursor-pointer m3-expressive-bounce whitespace-nowrap"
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
            className={`min-h-[40px] px-4 rounded-[16px] text-xs font-bold flex items-center gap-1 transition-all cursor-pointer shrink-0 whitespace-nowrap ${
              activeFilter === 'recents'
                ? 'bg-rose-600 text-white shadow-sm border border-rose-500'
                : 'm3-sub-card text-slate-700 dark:text-zinc-300'
            }`}
          >
            <span>Recents</span>
            <ChevronDown size={14} />
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('playlists')}
            className={`min-h-[40px] px-4 rounded-[16px] text-xs font-bold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
              activeFilter === 'playlists'
                ? 'bg-rose-600 text-white shadow-sm border border-rose-500'
                : 'm3-sub-card text-slate-700 dark:text-zinc-300'
            }`}
          >
            Playlists
          </button>

          <button
            type="button"
            onClick={() => setActiveView('liked')}
            className={`min-h-[40px] px-4 rounded-[16px] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 whitespace-nowrap ${
              activeView === 'liked'
                ? 'bg-rose-600 text-white shadow-sm border border-rose-500'
                : 'm3-sub-card text-slate-700 dark:text-zinc-300'
            }`}
          >
            <ThumbsUp size={12} className="fill-current text-rose-500" />
            <span className="tabular-nums">Liked ({favorites.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('music')}
            className={`min-h-[40px] px-4 rounded-[16px] text-xs font-bold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
              activeFilter === 'music'
                ? 'bg-rose-600 text-white shadow-sm border border-rose-500'
                : 'm3-sub-card text-slate-700 dark:text-zinc-300'
            }`}
          >
            Music
          </button>
        </div>

        {/* Bordered M3 Playlist Rows */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
          {/* ITEM 1: Liked videos */}
          <div
            onClick={() => setActiveView('liked')}
            className="m3-sub-card p-3 rounded-[20px] flex items-center justify-between gap-3 group cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-28 sm:w-32 aspect-video rounded-[14px] overflow-hidden bg-gradient-to-br from-rose-600 via-red-600 to-amber-500 border border-[var(--m3-outline-variant)] relative shrink-0 flex items-center justify-center">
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
                <div className="absolute inset-0 bg-rose-950/35 flex items-center justify-center">
                  <ThumbsUp size={18} className="fill-white text-white" />
                </div>
                <span className="absolute bottom-1 right-1.5 bg-black/80 text-white text-[10px] font-bold px-1.5 py-0.5 rounded tabular-nums">
                  {favorites.length}
                </span>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors truncate">
                    Liked videos
                  </h4>
                  <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400">
                    Auto
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                  Auto-updated · {favorites.length}{' '}
                  {favorites.length === 1 ? 'video' : 'videos'}
                </p>
                {favorites[0] && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400 truncate mt-0.5 font-medium">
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
              className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-full transition-colors shrink-0"
            >
              <MoreVertical size={18} />
            </button>
          </div>

          {/* ITEM 2: Downloads */}
          <div
            onClick={() => setActiveView('downloads')}
            className="m3-sub-card p-3 rounded-[20px] flex items-center justify-between gap-3 group cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-28 sm:w-32 aspect-video rounded-[14px] overflow-hidden bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 border border-[var(--m3-outline-variant)] relative shrink-0 flex items-center justify-center">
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
                <span className="absolute bottom-1 right-1.5 bg-emerald-700/95 text-white text-[9px] font-bold px-1.5 py-0.5 rounded tabular-nums">
                  {downloadedTracks.length > 0
                    ? `${downloadedTracks.length} Offline`
                    : 'Offline'}
                </span>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors truncate">
                    Downloads
                  </h4>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                    Ready
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 truncate tabular-nums">
                  {downloadedTracks.length > 0
                    ? `${downloadedTracks.length} tracks · Saved to device`
                    : 'Saved on device · High quality ready'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <span className="text-xs font-bold text-rose-600 dark:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity hidden sm:inline">
                Open
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveView('downloads');
                }}
                className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-full transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>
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
            className="m3-sub-card p-3 rounded-[20px] flex items-center justify-between gap-3 group cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-28 sm:w-32 aspect-video rounded-[14px] overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-rose-600 border border-[var(--m3-outline-variant)] relative shrink-0 flex items-center justify-center">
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
                <div className="absolute right-0 top-0 bottom-0 w-10 bg-slate-950/75 border-l border-white/15 flex items-center justify-center">
                  <ListPlus size={16} className="text-white" />
                </div>
              </div>

              <div className="min-w-0">
                <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors truncate">
                  Song
                </h4>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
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
              className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-full transition-colors shrink-0"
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
                className="m3-sub-card p-3 rounded-[20px] flex items-center justify-between gap-3 group cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-28 sm:w-32 aspect-video rounded-[14px] overflow-hidden bg-gradient-to-br from-slate-800 via-zinc-800 to-rose-900 border border-[var(--m3-outline-variant)] relative shrink-0 flex items-center justify-center">
                    {coverThumb ? (
                      <img
                        src={coverThumb}
                        alt={playlist.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <Music2 size={22} className="text-rose-300" />
                    )}
                    <div className="absolute right-0 top-0 bottom-0 w-10 bg-slate-950/75 border-l border-white/15 flex flex-col items-center justify-center text-white">
                      <span className="text-[10px] font-bold tabular-nums">
                        {playlist.tracks.length}
                      </span>
                      <ListPlus size={14} />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors truncate">
                      {playlist.name}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums">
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
                  className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-rose-500 rounded-full transition-colors shrink-0"
                  title="Delete playlist"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Create Playlist Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 select-none animate-fade-in">
          <div className="w-full max-w-md bg-[var(--m3-surface-container-low)] dark:bg-zinc-900 border-[1.5px] border-[var(--m3-outline)] rounded-[28px] p-5 sm:p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-[14px] bg-gradient-to-r from-rose-600 to-red-600 flex items-center justify-center text-white">
                <ListPlus size={17} />
              </div>
              <span>Create Custom Playlist</span>
            </h3>

            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-zinc-300 block mb-1">
                  Playlist Title
                </label>
                <input
                  type="text"
                  required
                  value={newPlaylistName}
                  onChange={(e) => setNewPlaylistName(e.target.value)}
                  placeholder="e.g. My Favorite Hits"
                  className="w-full h-11 px-3.5 bg-[var(--m3-surface-container-lowest)] dark:bg-zinc-800 border border-[var(--m3-outline-variant)] rounded-[16px] text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-zinc-300 block mb-1">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={newPlaylistDesc}
                  onChange={(e) => setNewPlaylistDesc(e.target.value)}
                  placeholder="e.g. Hand-picked songs for chill vibes"
                  className="w-full h-11 px-3.5 bg-[var(--m3-surface-container-lowest)] dark:bg-zinc-800 border border-[var(--m3-outline-variant)] rounded-[16px] text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 min-h-[44px] text-xs font-bold text-slate-700 dark:text-zinc-300 m3-sub-card rounded-[16px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] text-xs font-bold text-white bg-gradient-to-r from-rose-600 to-red-600 rounded-[16px] shadow-md shadow-rose-600/25 m3-expressive-bounce cursor-pointer"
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

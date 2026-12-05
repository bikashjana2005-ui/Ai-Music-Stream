import React, { useEffect, useRef, useState, useMemo } from 'react';
import Hls from 'hls.js';
import {
  Tv,
  Search,
  Play,
  Maximize2,
  RotateCw,
  Plus,
  Server,
  AlertCircle,
  X,
  Zap,
  Trash2,
  Video,
  ArrowLeft,
  Tv2,
  Trophy,
  Activity,
  Wifi,
  Layers,
  Star,
  Radio,
  Film,
  Music2,
  Newspaper,
  Sparkles,
  Flame
} from 'lucide-react';
import {
  DEFAULT_IPTV_CHANNELS,
  TvChannel,
  RBS_SAMPLE_STREAM,
  CRICFY_LIVE_MATCHES,
  CricfyMatch,
  parseM3uPlaylist,
  fetchXtreamChannels
} from '../data/iptvChannels';
import { IMG_ASSETS } from '../geotv/data/channels';
import { useAmbientPalette } from '../geotv/utils/ambientColor';

interface TvCategory {
  id: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const TV_CATEGORIES: TvCategory[] = [
  { id: 'live_matches', label: 'Live Matches', icon: Trophy },
  { id: 'sports', label: 'Sports', icon: Flame },
  { id: 'top_indian', label: 'All Channels', icon: Tv },
  { id: 'favorites', label: 'Favorites', icon: Star },
  { id: 'entertainment', label: 'Entertainment', icon: Sparkles },
  { id: 'news', label: 'News 24/7', icon: Newspaper },
  { id: 'movies', label: 'Movies HD', icon: Film },
  { id: 'music', label: 'Music', icon: Music2 },
  { id: 'religious', label: 'Devotional', icon: Radio },
  { id: 'dailymotion', label: 'Dailymotion', icon: Video }
];

export const TvView: React.FC<{
  showToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}> = ({ showToast }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [isPlayerFullscreen, setIsPlayerFullscreen] = useState(false);

  const [customChannels, setCustomChannels] = useState<TvChannel[]>(() => {
    try {
      const saved = localStorage.getItem('aura_custom_iptv_channels');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('aura_cricfy_favorites');
      return saved
        ? JSON.parse(saved)
        : ['cricfy-starsports-1', 'cricfy-starsports-hindi', 'cricfy-sonysports-1'];
    } catch {
      return ['cricfy-starsports-1', 'cricfy-starsports-hindi'];
    }
  });

  const toggleFavorite = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id];
      try {
        localStorage.setItem('aura_cricfy_favorites', JSON.stringify(next));
      } catch {}
      showToast?.(
        prev.includes(id) ? 'Removed from favorites' : 'Added to Live TV favorites',
        'info'
      );
      return next;
    });
  };

  const allChannels = useMemo(() => {
    return [...customChannels, ...DEFAULT_IPTV_CHANNELS];
  }, [customChannels]);

  const [currentChannel, setCurrentChannel] = useState<TvChannel | null>(null);
  const [currentMatch, setCurrentMatch] = useState<CricfyMatch | null>(null);
  const [activeServerIndex, setActiveServerIndex] = useState<number>(0);

  const [activeCategory, setActiveCategory] = useState<string>('live_matches');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [isBuffering, setIsBuffering] = useState<boolean>(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [volume] = useState<number>(0.9);
  const [isStrict144pMode, setIsStrict144pMode] = useState<boolean>(true);
  const [stats, setStats] = useState<{ quality: string; bitrate: string; bufferSec: number }>({
    quality: '144p Smooth',
    bitrate: '320 kbps',
    bufferSec: 5
  });

  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [modalTab, setModalTab] = useState<'xtream' | 'm3u_url' | 'dailymotion' | 'single'>(
    'xtream'
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const [xtreamServer, setXtreamServer] = useState<string>('');
  const [xtreamUser, setXtreamUser] = useState<string>('');
  const [xtreamPass, setXtreamPass] = useState<string>('');
  const [m3uUrlInput, setM3uUrlInput] = useState<string>('');
  const [dailymotionInput, setDailymotionInput] = useState<string>('');
  const [singleName, setSingleName] = useState<string>('');
  const [singleUrl, setSingleUrl] = useState<string>('');
  const [singleGroup, setSingleGroup] = useState<string>('Custom');

  const activeCategoryLabel =
    TV_CATEGORIES.find((c) => c.id === activeCategory)?.label || 'Live Channels';

  const filteredChannels = useMemo(() => {
    return allChannels.filter((c) => {
      const matchesSearch =
        !searchQuery ||
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.group.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      if (activeCategory === 'top_indian') return true;
      if (activeCategory === 'favorites') return favoriteIds.includes(c.id);
      if (activeCategory === 'live_matches' || activeCategory === 'sports')
        return c.group === 'Sports';
      if (activeCategory === 'entertainment') return c.group === 'Entertainment';
      if (activeCategory === 'news') return c.group === 'News';
      if (activeCategory === 'movies') return c.group === 'Movies';
      if (activeCategory === 'music') return c.group === 'Music';
      if (activeCategory === 'religious') return c.group === 'Religious';
      if (activeCategory === 'dailymotion')
        return c.group === 'Dailymotion' || c.url.includes('dailymotion');
      return true;
    });
  }, [allChannels, activeCategory, searchQuery, favoriteIds]);

  const filteredMatches = useMemo(() => {
    if (!searchQuery) return CRICFY_LIVE_MATCHES;
    const q = searchQuery.toLowerCase();
    return CRICFY_LIVE_MATCHES.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.tournament.toLowerCase().includes(q) ||
        m.teamA.name.toLowerCase().includes(q) ||
        m.teamB.name.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const currentStreamInfo = useMemo(() => {
    if (currentMatch) {
      const server = currentMatch.servers[activeServerIndex] || currentMatch.servers[0];
      return {
        title: currentMatch.title,
        subtitle: currentMatch.tournament,
        url: server.url,
        type: server.type || (server.url.includes('dailymotion') ? 'dailymotion' : 'hls'),
        serverName: server.name,
        badge: server.badge || 'LIVE'
      };
    }
    if (currentChannel) {
      const isDm =
        currentChannel.url.includes('dailymotion') || currentChannel.group === 'Dailymotion';
      return {
        title: currentChannel.name,
        subtitle: `${currentChannel.group} · Live Stream`,
        url: currentChannel.url,
        type: isDm ? 'dailymotion' : 'hls',
        serverName: 'Primary HLS',
        badge: currentChannel.resolution || 'HD'
      };
    }
    return null;
  }, [currentMatch, currentChannel, activeServerIndex]);

  const activeThumbnailUrl = useMemo(() => {
    if (currentMatch) return IMG_ASSETS.cricket;
    if (currentChannel) {
      if (currentChannel.logo && currentChannel.logo.startsWith('http')) {
        return currentChannel.logo;
      }
      if (currentChannel.group === 'Sports') return IMG_ASSETS.cricket;
      if (currentChannel.group === 'News') return IMG_ASSETS.news;
      if (currentChannel.group === 'Movies') return IMG_ASSETS.cinema;
      if (currentChannel.group === 'Music') return IMG_ASSETS.music;
      return IMG_ASSETS.royalDrama;
    }
    return IMG_ASSETS.cricket;
  }, [currentMatch, currentChannel]);

  const sportsAmbientPalette = useAmbientPalette({
    imageUrls: [activeThumbnailUrl, IMG_ASSETS.cricket],
    fallbackPrimary: '#D90026',
    fallbackSecondary: '#0EA5E9',
    enabled: Boolean(currentMatch || currentChannel),
  });

  const getDailymotionEmbedUrl = (url: string) => {
    if (!url) return null;
    if (url.includes('dailymotion.com/embed/video/')) {
      return url + (url.includes('?') ? '&' : '?') + 'autoplay=1&mute=0';
    }
    const match = url.match(/(?:dailymotion\.com\/(?:video|embed\/video)|dai\.ly)\/([a-zA-Z0-9]+)/);
    if (match && match[1]) {
      return `https://www.dailymotion.com/embed/video/${match[1]}?autoplay=1&mute=0`;
    }
    return null;
  };

  const dailymotionEmbed = useMemo(() => {
    if (!currentStreamInfo) return null;
    if (currentStreamInfo.type === 'dailymotion') {
      return getDailymotionEmbedUrl(currentStreamInfo.url);
    }
    return null;
  }, [currentStreamInfo]);

  const startStream = (url: string, name: string) => {
    const dmEmbed = getDailymotionEmbedUrl(url);
    if (dmEmbed) {
      setIsBuffering(false);
      setPlaybackError(null);
      showToast?.(`Streaming ${name}`, 'success');
      return;
    }

    const video = videoRef.current;
    if (!video) return;

    setPlaybackError(null);
    setIsBuffering(true);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    video.volume = volume;
    video.muted = isMuted;

    if (Hls.isSupported()) {
      const hls = new Hls({
        lowLatencyMode: true,
        maxBufferLength: 8,
        maxMaxBufferLength: 15,
        maxBufferSize: 2 * 1024 * 1024,
        backBufferLength: 4,
        enableWorker: true,
        liveSyncDurationCount: 3,
        liveMaxLatencyDurationCount: 6,
        fragLoadingTimeOut: 12000,
        manifestLoadingTimeOut: 12000,
        levelLoadingTimeOut: 12000
      });

      hlsRef.current = hls;
      hls.loadSource(url);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setIsBuffering(false);
        if (hls.levels && hls.levels.length > 0) {
          let targetIndex = 0;
          let minHeight = 99999;
          let minBitrate = Infinity;

          hls.levels.forEach((lvl, idx) => {
            const h = lvl.height || 0;
            const b = lvl.bitrate || 0;
            if (h > 0 && h <= 144) {
              targetIndex = idx;
              minHeight = h;
            } else if (minHeight > 144) {
              if (h > 0 && h < minHeight) {
                minHeight = h;
                targetIndex = idx;
              } else if (b > 0 && b < minBitrate) {
                minBitrate = b;
                targetIndex = idx;
              }
            }
          });

          if (isStrict144pMode) {
            hls.currentLevel = targetIndex;
            hls.loadLevel = targetIndex;
            hls.autoLevelCapping = targetIndex;
          }

          const chosen = hls.levels[targetIndex];
          setStats({
            quality: chosen?.height ? `${chosen.height}p` : '144p',
            bitrate: chosen?.bitrate ? `${Math.round(chosen.bitrate / 1000)} kbps` : '320 kbps',
            bufferSec: 5
          });
        }

        video.play().catch(() => {
          video.muted = true;
          setIsMuted(true);
          video.play().catch(() => {});
        });

        showToast?.(`Streaming ${name}`, 'success');
      });

      hls.on(Hls.Events.ERROR, (_, errorData) => {
        if (errorData.fatal) {
          switch (errorData.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              setPlaybackError('Stream unavailable. Try another server or channel.');
              hls.destroy();
              break;
          }
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = url;
      video.play().catch(() => {
        video.muted = true;
        setIsMuted(true);
        video.play().catch(() => {});
      });
      setIsBuffering(false);
    } else {
      setPlaybackError('HLS playback is not supported on this browser.');
      setIsBuffering(false);
    }
  };

  const handlePlayMatch = (match: CricfyMatch, serverIdx = 0) => {
    setCurrentChannel(null);
    setCurrentMatch(match);
    setActiveServerIndex(serverIdx);
    const server = match.servers[serverIdx] || match.servers[0];
    startStream(server.url, `${match.title} (${server.name})`);
  };

  const handlePlayChannel = (channel: TvChannel) => {
    setCurrentMatch(null);
    setCurrentChannel(channel);
    setActiveServerIndex(0);
    startStream(channel.url, channel.name);
  };

  const handleSwitchServer = (serverIdx: number) => {
    if (!currentMatch) return;
    setActiveServerIndex(serverIdx);
    const server = currentMatch.servers[serverIdx];
    if (server) {
      startStream(server.url, `${currentMatch.title} (${server.name})`);
      showToast?.(`Switched to ${server.name}`, 'info');
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsPlayerFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, []);

  const handleFullscreen = () => {
    const target = playerContainerRef.current || videoRef.current;
    if (dailymotionEmbed || !target) return;
    if (!document.fullscreenElement && target.requestFullscreen) {
      target.requestFullscreen().catch(() => {});
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleRefreshStream = () => {
    if (currentStreamInfo) {
      startStream(currentStreamInfo.url, currentStreamInfo.title);
      showToast?.('Reconnecting stream', 'info');
    }
  };

  const handleAddSingleChannel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!singleName.trim() || !singleUrl.trim()) return;

    const newChannel: TvChannel = {
      id: `custom-${Date.now()}`,
      name: singleName.trim(),
      group: singleGroup.trim() || 'Custom',
      logo: '',
      url: singleUrl.trim(),
      resolution: 'Custom'
    };

    const updated = [newChannel, ...customChannels];
    setCustomChannels(updated);
    try {
      localStorage.setItem('aura_custom_iptv_channels', JSON.stringify(updated));
    } catch {}

    handlePlayChannel(newChannel);
    setIsAddModalOpen(false);
    setSingleName('');
    setSingleUrl('');
    showToast?.(`Added ${newChannel.name}`, 'success');
  };

  const handleAddDailymotion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dailymotionInput.trim()) return;
    const embedUrl = getDailymotionEmbedUrl(dailymotionInput.trim());
    if (!embedUrl) {
      showToast?.('Invalid Dailymotion URL or Video ID', 'error');
      return;
    }

    const newChannel: TvChannel = {
      id: `dailymotion-${Date.now()}`,
      name: `Dailymotion (${dailymotionInput.slice(0, 12)})`,
      group: 'Dailymotion',
      logo: '',
      url: embedUrl,
      resolution: 'HD'
    };

    const updated = [newChannel, ...customChannels];
    setCustomChannels(updated);
    try {
      localStorage.setItem('aura_custom_iptv_channels', JSON.stringify(updated));
    } catch {}

    handlePlayChannel(newChannel);
    setIsAddModalOpen(false);
    setDailymotionInput('');
    showToast?.('Added Dailymotion stream', 'success');
  };

  const handleAddM3uUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!m3uUrlInput.trim()) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(m3uUrlInput.trim());
      const text = await res.text();
      const parsed = parseM3uPlaylist(text);
      if (parsed.length === 0) {
        showToast?.('No valid channels found in M3U playlist', 'error');
        setIsSubmitting(false);
        return;
      }

      const updated = [...parsed, ...customChannels];
      setCustomChannels(updated);
      try {
        localStorage.setItem('aura_custom_iptv_channels', JSON.stringify(updated));
      } catch {}

      handlePlayChannel(parsed[0]);
      setIsAddModalOpen(false);
      setM3uUrlInput('');
      showToast?.(`Imported ${parsed.length} channels`, 'success');
    } catch (err: any) {
      showToast?.(`Failed to import M3U: ${err.message || 'Network error'}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddXtream = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!xtreamServer || !xtreamUser || !xtreamPass) return;
    setIsSubmitting(true);
    try {
      const parsed = await fetchXtreamChannels(
        xtreamServer.trim(),
        xtreamUser.trim(),
        xtreamPass.trim()
      );
      if (parsed.length === 0) {
        showToast?.('No live channels retrieved from Xtream server', 'error');
        setIsSubmitting(false);
        return;
      }

      const updated = [...parsed, ...customChannels];
      setCustomChannels(updated);
      try {
        localStorage.setItem('aura_custom_iptv_channels', JSON.stringify(updated));
      } catch {}

      handlePlayChannel(parsed[0]);
      setIsAddModalOpen(false);
      setXtreamServer('');
      setXtreamUser('');
      setXtreamPass('');
      showToast?.(`Loaded ${parsed.length} Xtream channels`, 'success');
    } catch (err: any) {
      showToast?.(`Xtream connection failed: ${err.message || 'Invalid credentials'}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCustomChannel = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customChannels.filter((c) => c.id !== id);
    setCustomChannels(updated);
    try {
      localStorage.setItem('aura_custom_iptv_channels', JSON.stringify(updated));
    } catch {}
    showToast?.('Removed custom channel', 'info');
  };

  return (
    <div className="w-full space-y-3 pb-44 sm:pb-48 select-none text-[var(--m3-on-surface)] animate-fade-in">
      {/* ========================================================================= */}
      {/* SECTION 1: MATERIAL 3 EXPRESSIVE CRICFY LIVE TV HEADER & CATEGORY RAIL    */}
      {/* ========================================================================= */}
      <section className="m3-edge-section border-t-0 px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {(currentMatch || currentChannel) && (
              <button
                type="button"
                onClick={() => {
                  setCurrentMatch(null);
                  setCurrentChannel(null);
                }}
                className="h-10 px-3.5 rounded-full m3-sub-card text-[var(--m3-on-surface)] text-xs font-bold flex items-center gap-1.5 m3-expressive-bounce cursor-pointer shrink-0"
              >
                <ArrowLeft size={15} />
                <span>Back</span>
              </button>
            )}

            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--m3-on-surface)] leading-tight">
                Cricfy Live TV
              </h1>
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--m3-on-surface-variant)] tabular-nums mt-0.5">
                <span className="text-[var(--m3-primary)] font-semibold">
                  {filteredMatches.length} live matches
                </span>
                <span aria-hidden="true">·</span>
                <span>{allChannels.length} channels</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                const next = !isStrict144pMode;
                setIsStrict144pMode(next);
                showToast?.(next ? '144p Zero-Lag Mode enabled' : 'Auto HD Mode enabled', 'info');
              }}
              className={`h-11 px-4 rounded-full text-xs font-bold flex items-center gap-1.5 m3-expressive-bounce cursor-pointer border whitespace-nowrap ${
                isStrict144pMode
                  ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border-[var(--accent-primary)]/30'
                  : 'm3-sub-card text-[var(--m3-on-surface-variant)]'
              }`}
              title="Toggle 144p Zero-Lag Mode"
            >
              <Zap size={14} className={isStrict144pMode ? 'fill-current' : ''} />
              <span>{isStrict144pMode ? '144p Fast' : 'Auto HD'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="h-11 px-4.5 m3-filled-btn text-xs flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus size={15} />
              <span>Add Stream</span>
            </button>
          </div>
        </div>

        {/* M3 Pill Search Field */}
        <div className="relative w-full">
          <Search
            size={16}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--m3-on-surface-variant)] pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search live cricket matches, sports, or Indian TV channels"
            className="w-full h-11 pl-11 pr-10 rounded-full bg-[var(--m3-surface-container-high)] border border-transparent focus:border-[var(--accent-primary)] focus:bg-[var(--m3-surface-container-lowest)] dark:focus:bg-[var(--m3-surface-container)] focus:outline-none text-sm font-medium text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-highest)] cursor-pointer"
              title="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Expressive Category Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
          {TV_CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            const Icon = cat.icon;
            return (
              <button
                type="button"
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`h-10 px-4 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer m3-expressive-bounce flex items-center gap-1.5 shrink-0 ${
                  isActive
                    ? 'm3-filled-btn'
                    : 'm3-sub-card text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
                }`}
              >
                <Icon size={14} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 2: EMBEDDED EXPRESSIVE STREAM PLAYER (ACTIVE WHEN STREAMING)      */}
      {/* ========================================================================= */}
      {(currentMatch || currentChannel) && currentStreamInfo && (
        <section className="relative overflow-x-clip m3-edge-section px-4 sm:px-6 lg:px-8 py-5 space-y-4 animate-fade-in">
          <div className="relative w-full max-w-5xl mx-auto">
            {/* Soft Blurred Ambient Glow Extracted from Thumbnail */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-5 sm:-inset-8 z-0 rounded-[40px] opacity-[0.42] dark:opacity-[0.72] transition-[background] duration-700 ease-out geotv-ambient-breathe"
              style={{
                background: `
                  radial-gradient(64% 58% at 24% 30%, rgba(${sportsAmbientPalette.primary.rgb}, 0.82) 0%, rgba(${sportsAmbientPalette.primary.rgb}, 0.22) 50%, transparent 80%),
                  radial-gradient(60% 56% at 78% 72%, rgba(${sportsAmbientPalette.secondary.rgb}, 0.68) 0%, rgba(${sportsAmbientPalette.secondary.rgb}, 0.16) 50%, transparent 80%)
                `,
                filter: 'blur(64px)',
              }}
            />

            <div
              ref={playerContainerRef}
              className={`relative z-10 w-full ${
                isPlayerFullscreen
                  ? 'h-full bg-[#06070A] flex items-center justify-center'
                  : 'aspect-video max-h-[68vh] bg-black rounded-[26px] border border-[var(--m3-outline-variant)]'
              } overflow-hidden flex items-center justify-center transition-shadow duration-700`}
              style={
                !isPlayerFullscreen
                  ? {
                      boxShadow: `0 22px 64px -16px rgba(${sportsAmbientPalette.primary.rgb}, 0.36), 0 10px 30px -12px rgba(${sportsAmbientPalette.secondary.rgb}, 0.22)`,
                    }
                  : undefined
              }
            >
              {isPlayerFullscreen && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
                >
                  <div
                    className="absolute -inset-16 geotv-ambient-breathe"
                    style={{
                      background: `
                        radial-gradient(62% 58% at 24% 28%, rgba(${sportsAmbientPalette.primary.rgb}, 0.56) 0%, rgba(${sportsAmbientPalette.primary.rgb}, 0.16) 44%, transparent 76%),
                        radial-gradient(58% 54% at 78% 72%, rgba(${sportsAmbientPalette.secondary.rgb}, 0.48) 0%, rgba(${sportsAmbientPalette.secondary.rgb}, 0.14) 44%, transparent 76%)
                      `,
                      filter: 'blur(78px)',
                    }}
                  />
                </div>
              )}

              {dailymotionEmbed ? (
                <iframe
                  src={dailymotionEmbed}
                  className="relative z-[1] w-full h-full border-0 bg-black"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  title={currentStreamInfo.title}
                />
              ) : (
                <video
                  ref={videoRef}
                  controls
                  playsInline
                  className={`relative z-[1] w-full h-full object-contain ${
                    isPlayerFullscreen ? 'bg-transparent max-w-[96vw] max-h-[94vh]' : 'bg-black'
                  }`}
                />
              )}

            {isBuffering && !dailymotionEmbed && (
              <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-3 z-10 pointer-events-none">
                <div
                  className="w-9 h-9 rounded-full border-3 border-t-transparent animate-spin"
                  style={{ borderColor: 'var(--accent-primary)', borderTopColor: 'transparent' }}
                />
                <div className="text-xs font-semibold text-white">
                  Connecting zero-lag stream...
                </div>
              </div>
            )}

            {playbackError && !dailymotionEmbed && (
              <div className="absolute inset-0 bg-black/92 flex flex-col items-center justify-center p-5 text-center z-10">
                <div className="w-12 h-12 rounded-[18px] bg-red-500/20 text-red-400 flex items-center justify-center mb-3">
                  <AlertCircle size={22} />
                </div>
                <div className="font-display text-base font-bold text-white">Stream Unavailable</div>
                <p className="text-xs text-zinc-400 mt-1 max-w-xs">{playbackError}</p>

                {currentMatch && currentMatch.servers.length > 1 && (
                  <div className="flex flex-wrap gap-2 mt-4 justify-center">
                    {currentMatch.servers.map((srv, idx) => (
                      <button
                        type="button"
                        key={srv.id}
                        onClick={() => handleSwitchServer(idx)}
                        className={`h-9 px-3.5 rounded-full text-xs font-bold cursor-pointer ${
                          activeServerIndex === idx
                            ? 'm3-filled-btn'
                            : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                        }`}
                      >
                        {srv.name}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleRefreshStream}
                  className="mt-4 h-10 px-5 m3-filled-btn text-xs cursor-pointer"
                >
                  Retry Stream
                </button>
              </div>
            )}
            </div>
          </div>

          {/* Multi-Server Switcher Strip */}
          {currentMatch && currentMatch.servers.length > 0 && (
            <div className="max-w-5xl mx-auto w-full m3-sub-card p-3.5 rounded-[22px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--m3-on-surface)]">
                <Server size={15} className="text-[var(--m3-primary)] shrink-0" />
                <span>Stream Servers</span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {currentMatch.servers.map((srv, idx) => {
                  const isSelected = activeServerIndex === idx;
                  return (
                    <button
                      type="button"
                      key={srv.id}
                      onClick={() => handleSwitchServer(idx)}
                      className={`h-9 px-3.5 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer m3-expressive-bounce ${
                        isSelected
                          ? 'm3-filled-btn'
                          : 'bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
                      }`}
                    >
                      <span>{srv.name}</span>
                      <span className="opacity-75 font-mono text-[10px]">{srv.quality}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Stream Details & Playback Controls */}
          <div className="max-w-5xl mx-auto w-full m3-sub-card p-4 rounded-[22px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-[var(--m3-on-surface)] truncate">
                {currentStreamInfo.title}
              </h2>
              <div className="flex items-center gap-2 mt-1 text-xs text-[var(--m3-on-surface-variant)] flex-wrap tabular-nums">
                <span>{currentStreamInfo.subtitle}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-medium text-[var(--m3-primary)]">
                  <Activity size={12} />
                  {dailymotionEmbed ? 'Dailymotion HD' : stats.quality}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{stats.bitrate}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                  <Wifi size={12} /> Low latency
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleRefreshStream}
                className="h-10 px-4 rounded-full m3-tonal-btn text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCw size={14} />
                <span>Reconnect</span>
              </button>
              {!dailymotionEmbed && (
                <button
                  type="button"
                  onClick={handleFullscreen}
                  className="h-10 px-4.5 m3-filled-btn text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Maximize2 size={14} />
                  <span>Fullscreen</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Channel Surfing Rail */}
          <div className="max-w-5xl mx-auto w-full space-y-2 pt-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--m3-on-surface-variant)]">
              <Layers size={14} className="text-[var(--m3-primary)]" />
              <span>Quick Switch Channels</span>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {allChannels.slice(0, 18).map((ch) => (
                <button
                  type="button"
                  key={`quick-${ch.id}`}
                  onClick={() => handlePlayChannel(ch)}
                  className="h-10 px-3 rounded-full m3-sub-card flex items-center gap-2 cursor-pointer m3-expressive-bounce shrink-0"
                >
                  <div className="w-6 h-6 rounded-lg bg-[var(--m3-surface-container-high)] flex items-center justify-center overflow-hidden shrink-0">
                    {ch.logo && ch.logo.startsWith('http') ? (
                      <img
                        src={ch.logo}
                        alt={ch.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Tv size={12} className="text-[var(--m3-on-surface-variant)]" />
                    )}
                  </div>
                  <span className="text-xs font-semibold text-[var(--m3-on-surface)] truncate max-w-[120px]">
                    {ch.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* SECTION 3: CRICFY LIVE CRICKET & MATCH SCORECARDS                         */}
      {/* ========================================================================= */}
      <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-4">
        <div className="flex items-baseline justify-between pb-3 border-b border-[var(--m3-outline-variant)]">
          <div className="flex items-center gap-2">
            <Trophy size={18} className="text-[var(--m3-primary)]" />
            <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--m3-on-surface)] tracking-tight">
              Live Cricket & Fixtures
            </h2>
          </div>
          <span className="text-xs font-semibold text-[var(--m3-primary)] tabular-nums">
            {filteredMatches.length} live now
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMatches.map((match) => (
            <div
              key={match.id}
              className="m3-sub-card p-4 sm:p-5 rounded-[26px] flex flex-col justify-between space-y-4"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[var(--m3-primary)] truncate">
                  {match.tournament}
                </span>
                <span className="text-[11px] font-semibold text-red-600 dark:text-red-400 shrink-0">
                  Live
                </span>
              </div>

              {/* Tabular Match Scoreboard */}
              <div className="rounded-[18px] bg-[var(--m3-surface-container)] p-3.5 space-y-2.5 border border-[var(--m3-outline-variant)]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-lg shrink-0">{match.teamA.flag}</span>
                    <span className="text-sm font-bold text-[var(--m3-on-surface)] truncate">
                      {match.teamA.name}
                    </span>
                  </div>
                  <span className="font-mono text-sm font-bold text-[var(--m3-on-surface)] tabular-nums shrink-0">
                    {match.teamA.score || 'Yet to bat'}
                  </span>
                </div>

                <div className="h-px bg-[var(--m3-outline-variant)]" />

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-lg shrink-0">{match.teamB.flag}</span>
                    <span className="text-sm font-bold text-[var(--m3-on-surface)] truncate">
                      {match.teamB.name}
                    </span>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[var(--m3-on-surface-variant)] tabular-nums shrink-0">
                    {match.teamB.score || 'Yet to bat'}
                  </span>
                </div>
              </div>

              <p className="text-xs font-medium text-[var(--m3-on-surface-variant)]">
                {match.statusText}
              </p>

              <div className="pt-3 border-t border-[var(--m3-outline-variant)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {match.servers.map((srv, idx) => (
                    <button
                      type="button"
                      key={srv.id}
                      onClick={() => handlePlayMatch(match, idx)}
                      className="h-9 px-3 rounded-full bg-[var(--m3-surface-container-high)] hover:bg-[var(--m3-primary-container)] text-[var(--m3-on-surface)] hover:text-[var(--m3-on-primary-container)] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {srv.name}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handlePlayMatch(match, 0)}
                  className="h-10 px-4.5 m3-filled-btn text-xs flex items-center gap-1.5 cursor-pointer ml-auto"
                >
                  <Play size={13} className="fill-current" />
                  <span>Watch Live</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 4: LIVE TV CHANNELS DIRECTORY                                     */}
      {/* ========================================================================= */}
      <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-4">
        <div className="flex items-baseline justify-between pb-3 border-b border-[var(--m3-outline-variant)]">
          <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--m3-on-surface)] tracking-tight">
            {activeCategoryLabel}
          </h2>
          <span className="text-xs font-semibold text-[var(--m3-on-surface-variant)] tabular-nums">
            {filteredChannels.length} channels · 144p ready
          </span>
        </div>

        {filteredChannels.length === 0 ? (
          <div className="m3-sub-card py-12 flex flex-col items-center justify-center text-center p-6 rounded-[28px] border-dashed border-[var(--m3-outline)] max-w-md mx-auto">
            <Tv2 size={32} className="text-[var(--m3-on-surface-variant)] mb-2" />
            <div className="font-display text-base font-bold text-[var(--m3-on-surface)]">
              No channels in this category
            </div>
            <p className="text-xs text-[var(--m3-on-surface-variant)] mt-1">
              Switch categories or import an M3U playlist to watch live streams.
            </p>
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="mt-4 h-10 px-5 m3-filled-btn text-xs cursor-pointer"
            >
              Add Stream
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {filteredChannels.map((ch) => {
              const isCustom = ch.id.startsWith('custom-') || ch.id.startsWith('dailymotion-');
              const isPlaying = currentChannel?.id === ch.id;
              const isFav = favoriteIds.includes(ch.id);

              return (
                <div
                  key={ch.id}
                  onClick={() => handlePlayChannel(ch)}
                  className={`m3-sub-card p-3.5 rounded-[22px] group flex flex-col justify-between cursor-pointer relative overflow-hidden m3-expressive-bounce ${
                    isPlaying
                      ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40 bg-[var(--m3-primary-container)]/25'
                      : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-12 h-12 rounded-[16px] bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] flex items-center justify-center overflow-hidden shrink-0">
                        {ch.logo && ch.logo.startsWith('http') ? (
                          <img
                            src={ch.logo}
                            alt={ch.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain p-1"
                          />
                        ) : (
                          <Tv size={20} className="text-[var(--m3-on-surface-variant)]" />
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => toggleFavorite(ch.id, e)}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
                          title={isFav ? 'Remove favorite' : 'Favorite channel'}
                        >
                          <Star
                            size={14}
                            className={isFav ? 'fill-amber-400 text-amber-500' : ''}
                          />
                        </button>

                        <div
                          className={`w-8 h-8 rounded-[12px] flex items-center justify-center transition-colors ${
                            isPlaying
                              ? 'text-white'
                              : 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                          }`}
                          style={isPlaying ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                        >
                          <Play size={12} className="fill-current ml-0.5" />
                        </div>
                      </div>
                    </div>

                    <h3 className="text-xs sm:text-sm font-bold text-[var(--m3-on-surface)] group-hover:text-[var(--m3-primary)] transition-colors line-clamp-2 leading-snug">
                      {ch.name}
                    </h3>
                  </div>

                  <div className="flex items-center justify-between mt-3 pt-2 border-t border-[var(--m3-outline-variant)] text-[11px] text-[var(--m3-on-surface-variant)] tabular-nums">
                    <span className="truncate max-w-[85px]">{ch.group}</span>
                    <span className="font-mono font-semibold text-[var(--m3-primary)]">
                      {ch.resolution || '144p'}
                    </span>
                  </div>

                  {isCustom && (
                    <button
                      type="button"
                      onClick={(e) => handleDeleteCustomChannel(ch.id, e)}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface-variant)] hover:text-red-500 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      title="Remove custom stream"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ========================================================================= */}
      {/* M3 EXPRESSIVE ADD STREAM MODAL                                            */}
      {/* ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)] rounded-[30px] w-full max-w-md p-6 m3-elevation-3 relative space-y-4 animate-scale-in">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] flex items-center justify-center cursor-pointer"
              title="Close"
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-3 pr-8">
              <div className="w-11 h-11 rounded-[16px] bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center shrink-0">
                <Video size={20} />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold">Add Live Stream</h2>
                <p className="text-xs text-[var(--m3-on-surface-variant)]">
                  Import via Xtream, M3U playlist, Dailymotion, or HLS URL
                </p>
              </div>
            </div>

            {/* Connected Tab Strip */}
            <div className="m3-segmented-group w-full grid grid-cols-4">
              {(
                [
                  { id: 'xtream', label: 'Xtream' },
                  { id: 'm3u_url', label: 'M3U' },
                  { id: 'dailymotion', label: 'DM' },
                  { id: 'single', label: 'Direct' }
                ] as const
              ).map((t) => (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => setModalTab(t.id)}
                  className={`h-9 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                    modalTab === t.id
                      ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                      : 'text-[var(--m3-on-surface-variant)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {modalTab === 'xtream' && (
              <form onSubmit={handleAddXtream} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--m3-on-surface-variant)] mb-1">
                    Server URL
                  </label>
                  <input
                    type="url"
                    value={xtreamServer}
                    onChange={(e) => setXtreamServer(e.target.value)}
                    placeholder="http://server.com:8080"
                    required
                    className="w-full h-11 bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)] rounded-[16px] px-3.5 text-sm text-[var(--m3-on-surface)] outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--m3-on-surface-variant)] mb-1">
                      Username
                    </label>
                    <input
                      type="text"
                      value={xtreamUser}
                      onChange={(e) => setXtreamUser(e.target.value)}
                      placeholder="Username"
                      required
                      className="w-full h-11 bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)] rounded-[16px] px-3.5 text-sm text-[var(--m3-on-surface)] outline-none focus:border-[var(--accent-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--m3-on-surface-variant)] mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      value={xtreamPass}
                      onChange={(e) => setXtreamPass(e.target.value)}
                      placeholder="Password"
                      required
                      className="w-full h-11 bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)] rounded-[16px] px-3.5 text-sm text-[var(--m3-on-surface)] outline-none focus:border-[var(--accent-primary)]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-11 m3-filled-btn text-xs cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? 'Connecting...' : 'Connect Xtream'}
                </button>
              </form>
            )}

            {modalTab === 'm3u_url' && (
              <form onSubmit={handleAddM3uUrl} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--m3-on-surface-variant)] mb-1">
                    M3U Playlist URL
                  </label>
                  <input
                    type="url"
                    value={m3uUrlInput}
                    onChange={(e) => setM3uUrlInput(e.target.value)}
                    placeholder="https://example.com/playlist.m3u"
                    required
                    className="w-full h-11 bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)] rounded-[16px] px-3.5 text-sm text-[var(--m3-on-surface)] outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-11 m3-filled-btn text-xs cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? 'Importing...' : 'Import M3U'}
                </button>
              </form>
            )}

            {modalTab === 'dailymotion' && (
              <form onSubmit={handleAddDailymotion} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--m3-on-surface-variant)] mb-1">
                    Dailymotion URL or Video ID
                  </label>
                  <input
                    type="text"
                    value={dailymotionInput}
                    onChange={(e) => setDailymotionInput(e.target.value)}
                    placeholder="https://www.dailymotion.com/video/x8o192b"
                    required
                    className="w-full h-11 bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)] rounded-[16px] px-3.5 text-sm text-[var(--m3-on-surface)] outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full h-11 m3-filled-btn text-xs cursor-pointer"
                >
                  Add Dailymotion Stream
                </button>
              </form>
            )}

            {modalTab === 'single' && (
              <form onSubmit={handleAddSingleChannel} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--m3-on-surface-variant)] mb-1">
                    Channel Name
                  </label>
                  <input
                    type="text"
                    value={singleName}
                    onChange={(e) => setSingleName(e.target.value)}
                    placeholder="Star Sports 1 HD"
                    required
                    className="w-full h-11 bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)] rounded-[16px] px-3.5 text-sm text-[var(--m3-on-surface)] outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--m3-on-surface-variant)] mb-1">
                    HLS Stream URL (.m3u8)
                  </label>
                  <input
                    type="url"
                    value={singleUrl}
                    onChange={(e) => setSingleUrl(e.target.value)}
                    placeholder="https://.../master.m3u8"
                    required
                    className="w-full h-11 bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)] rounded-[16px] px-3.5 text-sm text-[var(--m3-on-surface)] outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--m3-on-surface-variant)] mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={singleGroup}
                    onChange={(e) => setSingleGroup(e.target.value)}
                    placeholder="Sports, News, Entertainment"
                    className="w-full h-11 bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)] rounded-[16px] px-3.5 text-sm text-[var(--m3-on-surface)] outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full h-11 m3-filled-btn text-xs cursor-pointer"
                >
                  Save & Play
                </button>
              </form>
            )}

            <div className="pt-3 border-t border-[var(--m3-outline-variant)] flex items-center justify-between text-xs text-[var(--m3-on-surface-variant)]">
              <span>Quick Test</span>
              <button
                type="button"
                onClick={() => {
                  handlePlayChannel({
                    id: 'sample-rbs',
                    name: 'RBS Live HD Stream',
                    group: 'Sports',
                    logo: '',
                    url: RBS_SAMPLE_STREAM
                  });
                  setIsAddModalOpen(false);
                }}
                className="font-bold text-[var(--m3-primary)] hover:underline cursor-pointer"
              >
                RBS 144p Test Stream
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

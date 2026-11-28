import React, { useEffect, useRef, useState, useMemo } from 'react';
import Hls from 'hls.js';
import { 
  Tv, Search, Play, Volume2, VolumeX, Maximize2, Radio, Sparkles, 
  RotateCw, Plus, Server, Check, AlertCircle, X, ExternalLink, 
  ShieldCheck, Zap, Trash2, Video, ArrowLeft, Tv2, Flame, 
  TrendingUp, Trophy, Activity, Wifi, Layers, Star, Heart
} from 'lucide-react';
import { 
  DEFAULT_IPTV_CHANNELS, 
  TvChannel, 
  RBS_SAMPLE_STREAM, 
  CRICFY_LIVE_MATCHES,
  CricfyMatch,
  CricfyServer,
  parseM3uPlaylist, 
  fetchXtreamChannels 
} from '../data/iptvChannels';

export const TvView: React.FC<{ showToast?: (msg: string, type?: 'success' | 'error' | 'info') => void }> = ({ showToast }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  // Custom channels persisted in localStorage
  const [customChannels, setCustomChannels] = useState<TvChannel[]>(() => {
    try {
      const saved = localStorage.getItem('aura_custom_iptv_channels');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Favorite channel IDs
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('aura_cricfy_favorites');
      return saved ? JSON.parse(saved) : ['cricfy-starsports-1', 'cricfy-starsports-hindi', 'cricfy-sonysports-1'];
    } catch {
      return ['cricfy-starsports-1', 'cricfy-starsports-hindi'];
    }
  });

  const toggleFavorite = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setFavoriteIds(prev => {
      const next = prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id];
      try {
        localStorage.setItem('aura_cricfy_favorites', JSON.stringify(next));
      } catch {}
      showToast?.(prev.includes(id) ? 'Removed from Favorites' : '⭐ Added to Cricfy Favorites', 'info');
      return next;
    });
  };

  const allChannels = useMemo(() => {
    return [...customChannels, ...DEFAULT_IPTV_CHANNELS];
  }, [customChannels]);

  // Active playing item: either a TvChannel or a CricfyMatch
  const [currentChannel, setCurrentChannel] = useState<TvChannel | null>(null);
  const [currentMatch, setCurrentMatch] = useState<CricfyMatch | null>(null);
  const [activeServerIndex, setActiveServerIndex] = useState<number>(0);

  // Filter & Search states
  const [activeCategory, setActiveCategory] = useState<string>("🏏 Live Matches");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Playback & Stream State
  const [isBuffering, setIsBuffering] = useState<boolean>(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.9);
  const [isStrict144pMode, setIsStrict144pMode] = useState<boolean>(true);
  const [stats, setStats] = useState<{ quality: string; bitrate: string; bufferSec: number }>({
    quality: '144p Smooth',
    bitrate: '320 kbps',
    bufferSec: 5
  });

  // Modal for Adding Xtream Codes / M3U / Dailymotion
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [modalTab, setModalTab] = useState<'xtream' | 'm3u_url' | 'dailymotion' | 'single'>('xtream');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Form states
  const [xtreamServer, setXtreamServer] = useState<string>('');
  const [xtreamUser, setXtreamUser] = useState<string>('');
  const [xtreamPass, setXtreamPass] = useState<string>('');
  const [m3uUrlInput, setM3uUrlInput] = useState<string>('');
  const [dailymotionInput, setDailymotionInput] = useState<string>('');
  const [singleName, setSingleName] = useState<string>('');
  const [singleUrl, setSingleUrl] = useState<string>('');
  const [singleGroup, setSingleGroup] = useState<string>('Custom');

  // Categories list tailored for Cricfy TV
  const categories = useMemo(() => {
    return [
      "🏏 Live Matches",
      "⚽ Sports",
      "🔥 Top Indian Channels",
      "⭐ Favorites",
      "🎭 Entertainment",
      "📰 News 24/7",
      "🎬 Movies HD",
      "🎵 Music Hits",
      "🙏 Religious",
      "📺 Dailymotion"
    ];
  }, []);

  // Filtered Channels
  const filteredChannels = useMemo(() => {
    return allChannels.filter(c => {
      const matchesSearch = !searchQuery || 
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        c.group.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      if (activeCategory === "🔥 Top Indian Channels") return true;
      if (activeCategory === "⭐ Favorites") return favoriteIds.includes(c.id);
      if (activeCategory === "🏏 Live Matches") return c.group === "Sports";
      if (activeCategory === "⚽ Sports") return c.group === "Sports";
      if (activeCategory === "🎭 Entertainment") return c.group === "Entertainment";
      if (activeCategory === "📰 News 24/7") return c.group === "News";
      if (activeCategory === "🎬 Movies HD") return c.group === "Movies";
      if (activeCategory === "🎵 Music Hits") return c.group === "Music";
      if (activeCategory === "🙏 Religious") return c.group === "Religious";
      if (activeCategory === "📺 Dailymotion") return c.group === "Dailymotion" || c.url.includes("dailymotion");
      return c.group === activeCategory;
    });
  }, [allChannels, activeCategory, searchQuery, favoriteIds]);

  // Filtered Live Matches
  const filteredMatches = useMemo(() => {
    if (!searchQuery) return CRICFY_LIVE_MATCHES;
    return CRICFY_LIVE_MATCHES.filter(m => 
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.tournament.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.teamA.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.teamB.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  // Current stream URL and type helper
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
      const isDm = currentChannel.url.includes('dailymotion') || currentChannel.group === 'Dailymotion';
      return {
        title: currentChannel.name,
        subtitle: `${currentChannel.group} • Cricfy Live Stream`,
        url: currentChannel.url,
        type: isDm ? 'dailymotion' : 'hls',
        serverName: 'Server 1 (Default HLS)',
        badge: currentChannel.resolution || 'HD'
      };
    }
    return null;
  }, [currentMatch, currentChannel, activeServerIndex]);

  // Helper for Dailymotion embed URL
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

  // Play stream function with strict 144p zero-lag buffering
  const startStream = (url: string, name: string) => {
    const dmEmbed = getDailymotionEmbedUrl(url);
    if (dmEmbed) {
      setIsBuffering(false);
      setPlaybackError(null);
      showToast?.(`Streaming ${name} on Dailymotion Player`, 'success');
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

        showToast?.(`Streaming ${name} • Cricfy Live TV`, 'success');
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
              setPlaybackError('Stream unavailable. Try switching to Server 2 or another channel.');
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
      setPlaybackError('HLS playback not supported on this browser.');
      setIsBuffering(false);
    }
  };

  // Launch Live Match
  const handlePlayMatch = (match: CricfyMatch, serverIdx = 0) => {
    setCurrentChannel(null);
    setCurrentMatch(match);
    setActiveServerIndex(serverIdx);
    const server = match.servers[serverIdx] || match.servers[0];
    startStream(server.url, `${match.title} (${server.name})`);
  };

  // Launch Tv Channel
  const handlePlayChannel = (channel: TvChannel) => {
    setCurrentMatch(null);
    setCurrentChannel(channel);
    setActiveServerIndex(0);
    startStream(channel.url, channel.name);
  };

  // Server switch handler
  const handleSwitchServer = (serverIdx: number) => {
    if (!currentMatch) return;
    setActiveServerIndex(serverIdx);
    const server = currentMatch.servers[serverIdx];
    if (server) {
      startStream(server.url, `${currentMatch.title} (${server.name})`);
      showToast?.(`Switched to ${server.name} (${server.quality})`, 'info');
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, []);

  const handleFullscreen = () => {
    const video = videoRef.current;
    if (dailymotionEmbed || !video) return;
    if (video.requestFullscreen) {
      video.requestFullscreen().catch(() => {});
    }
  };

  const handleRefreshStream = () => {
    if (currentStreamInfo) {
      startStream(currentStreamInfo.url, currentStreamInfo.title);
      showToast?.('Reconnecting Cricfy stream...', 'info');
    }
  };

  // Add custom stream handlers
  const handleAddSingleChannel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!singleName.trim() || !singleUrl.trim()) return;

    const newChannel: TvChannel = {
      id: `custom-${Date.now()}`,
      name: singleName.trim(),
      group: singleGroup.trim() || 'Custom',
      logo: '📺',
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
    showToast?.(`Added & streaming ${newChannel.name}`, 'success');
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
      name: `Dailymotion Stream (${dailymotionInput.slice(0, 12)}...)`,
      group: 'Dailymotion',
      logo: 'https://images.seeklogo.com/logo-png/33/2/dailymotion-logo-png_seeklogo-339243.png',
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
    showToast?.('Added Dailymotion stream to Cricfy TV', 'success');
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
      showToast?.(`Imported ${parsed.length} channels to Cricfy TV`, 'success');
    } catch (err: any) {
      showToast?.(`Failed to download M3U: ${err.message || 'Network error'}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddXtream = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!xtreamServer || !xtreamUser || !xtreamPass) return;
    setIsSubmitting(true);
    try {
      const parsed = await fetchXtreamChannels(xtreamServer.trim(), xtreamUser.trim(), xtreamPass.trim());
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
      showToast?.(`Connected Xtream! Loaded ${parsed.length} channels`, 'success');
    } catch (err: any) {
      showToast?.(`Xtream connection failed: ${err.message || 'Invalid credentials'}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCustomChannel = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customChannels.filter(c => c.id !== id);
    setCustomChannels(updated);
    try {
      localStorage.setItem('aura_custom_iptv_channels', JSON.stringify(updated));
    } catch {}
    showToast?.('Removed custom channel', 'info');
  };

  return (
    <div className="min-h-[calc(100vh-50px)] bg-[#07070b] text-white flex flex-col pb-28 select-none font-sans">
      
      {/* ========================================================================= */}
      {/* 1. CRICFY TV STYLED MOBILE APP HEADER WITH FIRE LOGO                      */}
      {/* ========================================================================= */}
      <header className="sticky top-0 z-30 bg-[#0c0c14]/95 backdrop-blur-2xl border-b border-red-500/25 px-3 sm:px-6 py-2.5 sm:py-3 shadow-2xl">
        <div className="max-w-7xl mx-auto flex flex-col gap-2.5">
          
          {/* Top Bar Row */}
          <div className="flex items-center justify-between gap-2">
            
            {/* Left: Cricfy TV Brand Badge */}
            <div className="flex items-center gap-2.5">
              {(currentMatch || currentChannel) && (
                <button
                  onClick={() => {
                    setCurrentMatch(null);
                    setCurrentChannel(null);
                  }}
                  className="h-8.5 px-2.5 rounded-xl bg-zinc-900 border border-red-500/40 hover:bg-zinc-800 text-white transition cursor-pointer flex items-center gap-1 text-xs font-bold active:scale-95 shadow-md shrink-0"
                  title="Back to Cricfy Home"
                >
                  <ArrowLeft size={14} /> Back
                </button>
              )}

              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-red-600 via-rose-600 to-amber-500 p-0.5 shadow-lg shadow-red-600/40 shrink-0">
                  <div className="w-full h-full bg-[#12121a] rounded-[10px] flex items-center justify-center">
                    <span className="text-lg">🏏</span>
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-base sm:text-lg font-black tracking-tight bg-gradient-to-r from-red-500 via-rose-400 to-amber-400 bg-clip-text text-transparent">
                      CRICFY TV
                    </span>
                    <span className="px-1.5 py-0.2 rounded-md bg-red-600/20 text-red-400 border border-red-500/30 text-[8.5px] font-black uppercase tracking-wider flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" /> LIVE
                    </span>
                  </div>
                  <p className="text-[10px] text-zinc-400 font-medium hidden xs:block -mt-0.5">
                    Live Cricket, Multi-Server IPTV & Sports
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Quick Action Buttons */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Zero-Lag 144p Switch */}
              <button
                onClick={() => {
                  const next = !isStrict144pMode;
                  setIsStrict144pMode(next);
                  showToast?.(next ? '144p Zero-Lag Mode (320kbps buffer) ON' : 'HD Auto Quality ON', 'info');
                }}
                className={`h-8 sm:h-8.5 px-2.5 rounded-xl text-[10px] font-black flex items-center gap-1 border transition cursor-pointer active:scale-95 ${
                  isStrict144pMode 
                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/30' 
                    : 'bg-zinc-900 text-zinc-400 border-white/10'
                }`}
                title="Toggle 144p Zero-Lag Mode"
              >
                <Zap size={11} className={isStrict144pMode ? 'fill-amber-400 text-amber-400' : ''} />
                <span>{isStrict144pMode ? '144p Fast' : 'HD Auto'}</span>
              </button>

              {/* Add Stream Button */}
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="h-8 sm:h-8.5 px-2.5 sm:px-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-[11px] font-black tracking-wide uppercase shadow-md shadow-red-600/30 flex items-center gap-1 transition active:scale-95 cursor-pointer shrink-0"
              >
                <Plus size={13} /> Add
              </button>
            </div>
          </div>

          {/* Search Input Bar */}
          <div className="relative w-full">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
            <input 
              value={searchQuery} 
              onChange={e => setSearchQuery(e.target.value)} 
              placeholder="Search live cricket, matches, channels..." 
              className="w-full h-8.5 bg-zinc-900/90 border border-white/10 rounded-xl pl-8.5 pr-8 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500/30 font-medium" 
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer w-4.5 h-4.5 rounded-full bg-zinc-800 flex items-center justify-center text-[9px]">
                ✕
              </button>
            )}
          </div>

          {/* Cricfy Breaking News / Live Ticker */}
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-red-950/40 border border-red-500/20 text-[10px] text-zinc-300 overflow-hidden">
            <span className="font-black text-amber-400 uppercase tracking-wider flex items-center gap-1 shrink-0">
              <Flame size={12} className="text-red-500 animate-bounce" /> LIVE NOW:
            </span>
            <div className="truncate font-medium text-zinc-300">
              🏏 ICC T20 & IPL 2026 Mega Clash • Star Sports 1 HD, Sports18, Sony Ten & Dailymotion Live Streams
            </div>
          </div>

          {/* Cricfy Horizontal Categories Pills */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none pt-0.5">
            {categories.map(cat => {
              const isActive = activeCategory === cat;
              return (
                <button 
                  key={cat} 
                  onClick={() => setActiveCategory(cat)} 
                  className={`h-7.5 px-3 rounded-lg text-[11px] font-black tracking-wide whitespace-nowrap transition-all cursor-pointer active:scale-95 select-none flex items-center gap-1 ${
                    isActive 
                      ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/30 border border-red-400/40' 
                      : 'bg-zinc-900/90 text-zinc-400 hover:bg-zinc-800 hover:text-white border border-white/[0.06]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* ========================================================================= */}
      {/* 2. MAIN BODY: EMBEDDED CRICFY PLAYER OR FULL CRICFY TV SCREEN            */}
      {/* ========================================================================= */}
      <main className="max-w-7xl mx-auto w-full px-3 sm:px-6 mt-3 sm:mt-5 flex-1 flex flex-col space-y-5">
        
        {/* ========================================================================= */}
        {/* A. EMBEDDED CRICFY TV PLAYER (When Match or Channel is active)             */}
        {/* ========================================================================= */}
        {(currentMatch || currentChannel) && currentStreamInfo && (
          <div className="flex flex-col gap-3.5 animate-in fade-in duration-200">
            
            {/* Player Container */}
            <div className="w-full max-w-5xl mx-auto aspect-video max-h-[68vh] bg-black rounded-2xl overflow-hidden border border-red-500/40 shadow-[0_16px_50px_rgba(225,29,72,0.3)] relative flex items-center justify-center">
              {dailymotionEmbed ? (
                <iframe
                  src={dailymotionEmbed}
                  className="w-full h-full border-0 bg-black"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  title={currentStreamInfo.title}
                />
              ) : (
                <video 
                  ref={videoRef} 
                  controls 
                  playsInline 
                  className="w-full h-full object-contain bg-black" 
                />
              )}

              {/* Buffering Indicator */}
              {isBuffering && !dailymotionEmbed && (
                <div className="absolute inset-0 bg-black/80 backdrop-blur-xs flex flex-col items-center justify-center gap-2 z-10 pointer-events-none">
                  <div className="w-9 h-9 rounded-full border-3 border-red-500 border-t-transparent animate-spin" />
                  <div className="text-[10px] font-black tracking-widest text-red-400 uppercase">
                    Connecting Cricfy Zero-Lag Server...
                  </div>
                </div>
              )}

              {/* Playback Error Overlay */}
              {playbackError && !dailymotionEmbed && (
                <div className="absolute inset-0 bg-black/95 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center z-10">
                  <div className="w-10 h-10 rounded-xl bg-red-500/20 text-red-500 flex items-center justify-center mb-2 border border-red-500/30">
                    <AlertCircle size={20} />
                  </div>
                  <div className="text-xs font-bold text-white">Stream Unavailable</div>
                  <p className="text-[11px] text-zinc-400 mt-0.5 max-w-xs">{playbackError}</p>
                  
                  {/* Quick Server Switch */}
                  {currentMatch && currentMatch.servers.length > 1 && (
                    <div className="flex flex-wrap gap-1.5 mt-3 justify-center">
                      {currentMatch.servers.map((srv, idx) => (
                        <button
                          key={srv.id}
                          onClick={() => handleSwitchServer(idx)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                            activeServerIndex === idx 
                              ? 'bg-red-600 text-white border-red-500' 
                              : 'bg-zinc-800 text-zinc-300 border-white/10'
                          }`}
                        >
                          {srv.name}
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    onClick={handleRefreshStream}
                    className="mt-3 px-4 py-1.5 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold transition shadow-md cursor-pointer"
                  >
                    Retry Stream
                  </button>
                </div>
              )}

              {/* Live Badge Overlay */}
              <div className="absolute top-2.5 left-2.5 bg-black/85 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/15 flex items-center gap-1.5 shadow-xl">
                <span className="w-2 h-2 bg-red-600 rounded-full animate-pulse shadow-[0_0_8px_rgba(225,29,72,0.9)]" />
                <span className="text-[9px] font-black tracking-widest text-white">CRICFY LIVE</span>
                <span className="text-zinc-600">|</span>
                <span className="text-[9px] font-bold text-red-400 truncate max-w-[140px] sm:max-w-[220px]">
                  {currentStreamInfo.title}
                </span>
              </div>
            </div>

            {/* Cricfy Multi-Server Switcher Bar */}
            {currentMatch && currentMatch.servers.length > 0 && (
              <div className="max-w-5xl mx-auto w-full bg-[#101018] border border-red-500/25 rounded-xl p-2.5 sm:p-3 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-1.5">
                  <Server size={14} className="text-red-500 shrink-0" />
                  <span className="text-[11px] font-black uppercase tracking-wider text-zinc-300">
                    Cricfy Server Switcher:
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {currentMatch.servers.map((srv, idx) => {
                    const isSelected = activeServerIndex === idx;
                    return (
                      <button
                        key={srv.id}
                        onClick={() => handleSwitchServer(idx)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition cursor-pointer active:scale-95 ${
                          isSelected 
                            ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white border-red-400 shadow-sm' 
                            : 'bg-zinc-900 text-zinc-400 border-white/10 hover:text-white'
                        }`}
                      >
                        <Zap size={10} className={isSelected ? 'text-amber-300 fill-amber-300' : 'text-zinc-500'} />
                        <span>{srv.name}</span>
                        <span className={`text-[8.5px] px-1 py-0.2 rounded ${
                          isSelected ? 'bg-black/40 text-amber-200' : 'bg-zinc-800 text-zinc-400'
                        }`}>
                          {srv.quality}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Stream Info & Controls */}
            <div className="max-w-5xl mx-auto w-full bg-[#101018] border border-white/10 rounded-xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-black text-white">{currentStreamInfo.title}</h2>
                  <span className="px-1.5 py-0.2 rounded bg-red-600/20 text-red-400 border border-red-500/30 text-[9px] font-black uppercase">
                    {currentStreamInfo.badge}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-0.5">{currentStreamInfo.subtitle}</p>
                <div className="flex items-center gap-2 mt-1.5 text-[9.5px] text-zinc-400">
                  <span className="text-amber-400 font-bold flex items-center gap-1">
                    <Activity size={10} /> {dailymotionEmbed ? 'Dailymotion HD' : stats.quality}
                  </span>
                  <span>•</span>
                  <span>{stats.bitrate}</span>
                  <span>•</span>
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <Wifi size={10} /> Zero-Lag Active
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleRefreshStream}
                  className="h-8.5 px-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-300 hover:text-white text-[11px] font-bold transition flex items-center gap-1 cursor-pointer active:scale-95"
                >
                  <RotateCw size={13} /> Reconnect
                </button>
                {!dailymotionEmbed && (
                  <button
                    onClick={handleFullscreen}
                    className="h-8.5 px-3.5 rounded-lg bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-[11px] font-black tracking-wider uppercase shadow-md shadow-red-600/30 flex items-center gap-1 transition cursor-pointer active:scale-95"
                  >
                    <Maximize2 size={13} /> Fullscreen
                  </button>
                )}
              </div>
            </div>

            {/* Quick Channel Surfing Rail */}
            <div className="max-w-5xl mx-auto w-full pt-1">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                  <Layers size={13} className="text-red-500" /> Surf Channels
                </span>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                {allChannels.slice(0, 18).map(ch => (
                  <button
                    key={`quick-${ch.id}`}
                    onClick={() => handlePlayChannel(ch)}
                    className="h-9 px-2.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-white/10 hover:border-red-500/50 flex items-center gap-2 transition cursor-pointer active:scale-95 shrink-0 text-left"
                  >
                    <div className="w-5.5 h-5.5 rounded bg-zinc-800 flex items-center justify-center text-[10px] overflow-hidden shrink-0">
                      {ch.logo && ch.logo.startsWith('http') ? (
                        <img src={ch.logo} alt={ch.name} className="w-full h-full object-cover" />
                      ) : (
                        <span>📺</span>
                      )}
                    </div>
                    <span className="text-[11px] font-bold text-zinc-200 truncate max-w-[110px]">{ch.name}</span>
                  </button>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* ========================================================================= */}
        {/* B. CRICFY TV LIVE MATCHES & CRICKET FIXTURES (HALLMARK)                   */}
        {/* ========================================================================= */}
        <section className="space-y-3">
          <div className="flex items-center justify-between border-b border-red-500/20 pb-2">
            <div className="flex items-center gap-1.5">
              <Trophy size={16} className="text-amber-400" />
              <h2 className="text-xs sm:text-sm font-black tracking-tight text-white uppercase">
                🏏 Cricfy Live Cricket & Matches
              </h2>
            </div>
            <span className="text-[9.5px] font-bold text-red-400 animate-pulse">
              ● {filteredMatches.length} MATCHES LIVE
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredMatches.map(match => (
              <div 
                key={match.id}
                className="bg-gradient-to-br from-[#12121a] via-[#0f0f16] to-[#09090e] border border-red-500/25 hover:border-red-500/60 rounded-2xl p-3.5 sm:p-4 shadow-xl transition-all duration-200 relative overflow-hidden group"
              >
                {/* Red/Amber Accent Header Stripe */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-600 via-rose-500 to-amber-500" />

                <div className="flex items-center justify-between text-xs mb-2.5">
                  <span className="font-black text-amber-400 truncate max-w-[190px] sm:max-w-xs text-[11px]">
                    {match.tournament}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-red-600/20 text-red-400 border border-red-500/40 text-[8.5px] font-black uppercase tracking-wider flex items-center gap-1 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" /> LIVE NOW
                  </span>
                </div>

                {/* Team A vs Team B Live Scoreboard */}
                <div className="bg-black/60 rounded-xl p-2.5 border border-white/5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="text-lg">{match.teamA.flag}</span>
                      <span className="text-xs font-black text-white">{match.teamA.name}</span>
                    </div>
                    <span className="text-xs font-black text-amber-300">{match.teamA.score || 'Yet to Bat'}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="text-lg">{match.teamB.flag}</span>
                      <span className="text-xs font-black text-white">{match.teamB.name}</span>
                    </div>
                    <span className="text-xs font-black text-zinc-300">{match.teamB.score || 'Yet to Bat'}</span>
                  </div>
                </div>

                <div className="mt-2 text-[10px] text-zinc-400 font-medium">
                  {match.statusText}
                </div>

                {/* Server Options & Watch Live Button */}
                <div className="mt-3 pt-2.5 border-t border-white/5 flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap gap-1">
                    {match.servers.map((srv, idx) => (
                      <button
                        key={srv.id}
                        onClick={() => handlePlayMatch(match, idx)}
                        className="px-2 py-0.8 rounded-md bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-white/10 text-[9.5px] font-bold flex items-center gap-1 transition cursor-pointer active:scale-95"
                      >
                        <Zap size={9} className="text-red-400" /> {srv.name}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => handlePlayMatch(match, 0)}
                    className="h-8 px-3 rounded-lg bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-[10.5px] font-black uppercase tracking-wider shadow-md shadow-red-600/30 flex items-center gap-1 transition active:scale-95 cursor-pointer ml-auto"
                  >
                    <Play size={11} className="fill-current" /> Watch Live
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ========================================================================= */}
        {/* C. CRICFY CHANNELS CATALOG                                                */}
        {/* ========================================================================= */}
        <section className="space-y-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-1.5">
              <TrendingUp size={16} className="text-red-500" />
              <h2 className="text-xs sm:text-sm font-black tracking-tight text-white uppercase">
                {activeCategory} ({filteredChannels.length})
              </h2>
            </div>
            <span className="text-[10px] text-zinc-400">144p Zero-Lag Ready</span>
          </div>

          {filteredChannels.length === 0 ? (
            <div className="h-44 flex flex-col items-center justify-center text-center p-4 bg-[#0e0e16] rounded-2xl border border-white/10">
              <Tv2 size={32} className="text-zinc-600 mb-1.5" />
              <div className="text-xs font-bold text-zinc-300">No channels found in this category</div>
              <p className="text-[10px] text-zinc-500 mt-0.5 max-w-xs">Try selecting another category or add your custom M3U playlist.</p>
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="mt-3 h-8 px-3.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold transition cursor-pointer"
              >
                Add Stream
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 xs:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
              {filteredChannels.map(ch => {
                const isCustom = ch.id.startsWith('custom-') || ch.id.startsWith('dailymotion-');
                const isPlaying = currentChannel?.id === ch.id;
                const isFav = favoriteIds.includes(ch.id);

                return (
                  <div
                    key={ch.id}
                    onClick={() => handlePlayChannel(ch)}
                    className={`group bg-[#101018] hover:bg-[#151522] border rounded-xl p-3 flex flex-col justify-between transition-all duration-150 cursor-pointer shadow-md relative overflow-hidden active:scale-95 ${
                      isPlaying 
                        ? 'border-red-500 ring-2 ring-red-500/40 shadow-red-600/20' 
                        : 'border-white/[0.08] hover:border-red-500/40'
                    }`}
                  >
                    {/* Glowing active indicator */}
                    {isPlaying && (
                      <div className="absolute top-0 left-0 right-0 h-1 bg-red-500 animate-pulse" />
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-2.5">
                        <div className="w-11 h-11 rounded-lg bg-zinc-900 border border-white/10 flex items-center justify-center text-base overflow-hidden shadow-inner group-hover:scale-105 transition-transform">
                          {ch.logo && ch.logo.startsWith('http') ? (
                            <img src={ch.logo} alt={ch.name} className="w-full h-full object-cover" />
                          ) : (
                            <span>{ch.logo || '📺'}</span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          {/* Favorite Star */}
                          <button
                            type="button"
                            onClick={(e) => toggleFavorite(ch.id, e)}
                            className="p-1 rounded-md text-zinc-500 hover:text-amber-400 transition"
                            title="Favorite"
                          >
                            <Star size={13} className={isFav ? 'fill-amber-400 text-amber-400' : ''} />
                          </button>

                          <div className={`w-7 h-7 rounded-full flex items-center justify-center transition shadow-xs ${
                            isPlaying 
                              ? 'bg-red-600 text-white' 
                              : 'bg-red-600/15 group-hover:bg-red-600 text-red-500 group-hover:text-white'
                          }`}>
                            <Play size={11} className="fill-current ml-0.5" />
                          </div>
                        </div>
                      </div>

                      <h3 className="text-[11px] font-black text-white group-hover:text-red-400 transition line-clamp-2 leading-snug">
                        {ch.name}
                      </h3>
                    </div>

                    <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-white/[0.06] text-[9px]">
                      <span className="px-1.5 py-0.2 rounded bg-zinc-900 text-zinc-400 font-bold truncate max-w-[70px]">
                        {ch.group}
                      </span>
                      <span className="text-red-400 font-black flex items-center gap-0.5">
                        <Zap size={9} /> {ch.resolution || '144p'}
                      </span>
                    </div>

                    {isCustom && (
                      <button
                        onClick={(e) => handleDeleteCustomChannel(ch.id, e)}
                        className="absolute top-2 right-2 p-1 rounded bg-black/70 text-zinc-400 hover:text-red-400 hover:bg-red-500/20 transition opacity-0 group-hover:opacity-100"
                        title="Remove Stream"
                      >
                        <Trash2 size={11} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

      </main>

      {/* ========================================================================= */}
      {/* 3. ADD STREAM / XTREAM / M3U / DAILYMOTION MODAL                          */}
      {/* ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-[#121218] border border-red-500/30 rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-600 via-rose-500 to-amber-500" />
            
            <button 
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-4 right-4 w-7 h-7 rounded-lg bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center transition cursor-pointer"
            >
              <X size={14} />
            </button>

            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-red-600/20 text-red-500 flex items-center justify-center border border-red-500/30">
                <Video size={18} />
              </div>
              <div>
                <h2 className="text-sm font-black text-white">Add Stream to Cricfy TV</h2>
                <p className="text-[10px] text-zinc-400">Import via Xtream Codes, M3U playlist, or Dailymotion</p>
              </div>
            </div>

            {/* Modal Tabs */}
            <div className="flex border-b border-white/10 gap-1.5 text-xs">
              <button
                onClick={() => setModalTab('xtream')}
                className={`pb-2 px-2.5 font-black text-[11px] border-b-2 transition cursor-pointer ${
                  modalTab === 'xtream' ? 'border-red-500 text-white' : 'border-transparent text-zinc-400 hover:text-white'
                }`}
              >
                Xtream Codes
              </button>
              <button
                onClick={() => setModalTab('m3u_url')}
                className={`pb-2 px-2.5 font-black text-[11px] border-b-2 transition cursor-pointer ${
                  modalTab === 'm3u_url' ? 'border-red-500 text-white' : 'border-transparent text-zinc-400 hover:text-white'
                }`}
              >
                M3U Playlist
              </button>
              <button
                onClick={() => setModalTab('dailymotion')}
                className={`pb-2 px-2.5 font-black text-[11px] border-b-2 transition cursor-pointer ${
                  modalTab === 'dailymotion' ? 'border-red-500 text-white' : 'border-transparent text-zinc-400 hover:text-white'
                }`}
              >
                Dailymotion
              </button>
              <button
                onClick={() => setModalTab('single')}
                className={`pb-2 px-2.5 font-black text-[11px] border-b-2 transition cursor-pointer ${
                  modalTab === 'single' ? 'border-red-500 text-white' : 'border-transparent text-zinc-400 hover:text-white'
                }`}
              >
                Single Link
              </button>
            </div>

            {/* Tab 1: Xtream Codes */}
            {modalTab === 'xtream' && (
              <form onSubmit={handleAddXtream} className="mt-3.5 space-y-2.5">
                <div>
                  <label className="block text-[9px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">Server URL</label>
                  <input 
                    type="url" 
                    value={xtreamServer} 
                    onChange={e => setXtreamServer(e.target.value)} 
                    placeholder="http://server.com:8080" 
                    required 
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-500 font-medium" 
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[9px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">Username</label>
                    <input 
                      type="text" 
                      value={xtreamUser} 
                      onChange={e => setXtreamUser(e.target.value)} 
                      placeholder="User" 
                      required 
                      className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-500 font-medium" 
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">Password</label>
                    <input 
                      type="password" 
                      value={xtreamPass} 
                      onChange={e => setXtreamPass(e.target.value)} 
                      placeholder="Password" 
                      required 
                      className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-500 font-medium" 
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-10 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white rounded-lg font-black text-xs tracking-wider uppercase transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-red-600/30 disabled:opacity-50 mt-1"
                >
                  {isSubmitting ? 'Connecting...' : 'Connect Xtream'}
                </button>
              </form>
            )}

            {/* Tab 2: M3U URL */}
            {modalTab === 'm3u_url' && (
              <form onSubmit={handleAddM3uUrl} className="mt-3.5 space-y-2.5">
                <div>
                  <label className="block text-[9px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">M3U Playlist URL</label>
                  <input 
                    type="url" 
                    value={m3uUrlInput} 
                    onChange={e => setM3uUrlInput(e.target.value)} 
                    placeholder="https://example.com/playlist.m3u" 
                    required 
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-500 font-medium" 
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-10 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white rounded-lg font-black text-xs tracking-wider uppercase transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-red-600/30 disabled:opacity-50 mt-1"
                >
                  {isSubmitting ? 'Importing...' : 'Import M3U'}
                </button>
              </form>
            )}

            {/* Tab 3: Dailymotion */}
            {modalTab === 'dailymotion' && (
              <form onSubmit={handleAddDailymotion} className="mt-3.5 space-y-2.5">
                <div>
                  <label className="block text-[9px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">Dailymotion URL or Video ID</label>
                  <input 
                    type="text" 
                    value={dailymotionInput} 
                    onChange={e => setDailymotionInput(e.target.value)} 
                    placeholder="https://www.dailymotion.com/video/x8o192b or x8o192b" 
                    required 
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-500 font-medium" 
                  />
                </div>
                <div className="p-2.5 bg-zinc-900/80 rounded-lg border border-white/10 text-[10px] text-zinc-400 flex items-center gap-1.5">
                  <Sparkles size={12} className="text-red-400 shrink-0" />
                  <span>Streams live inside Cricfy TV player in HD.</span>
                </div>
                <button
                  type="submit"
                  className="w-full h-10 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-lg font-black text-xs tracking-wider uppercase transition cursor-pointer shadow-md shadow-cyan-600/30 mt-1"
                >
                  Add Dailymotion
                </button>
              </form>
            )}

            {/* Tab 4: Single Link */}
            {modalTab === 'single' && (
              <form onSubmit={handleAddSingleChannel} className="mt-3.5 space-y-2.5">
                <div>
                  <label className="block text-[9px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">Stream Name</label>
                  <input 
                    type="text" 
                    value={singleName} 
                    onChange={e => setSingleName(e.target.value)} 
                    placeholder="e.g. Star Sports 1 HD" 
                    required 
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-500 font-medium" 
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">Stream URL (.m3u8)</label>
                  <input 
                    type="url" 
                    value={singleUrl} 
                    onChange={e => setSingleUrl(e.target.value)} 
                    placeholder="https://.../master.m3u8" 
                    required 
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-500 font-medium" 
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">Category</label>
                  <input 
                    type="text" 
                    value={singleGroup} 
                    onChange={e => setSingleGroup(e.target.value)} 
                    placeholder="Sports, News, Entertainment..." 
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-500 font-medium" 
                  />
                </div>
                <button
                  type="submit"
                  className="w-full h-10 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white rounded-lg font-black text-xs tracking-wider uppercase transition cursor-pointer shadow-md shadow-red-600/30 mt-1"
                >
                  Save & Play
                </button>
              </form>
            )}

            {/* Quick Test Link */}
            <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px] text-zinc-400">
              <span className="font-medium">Quick Test:</span>
              <button 
                type="button" 
                onClick={() => {
                  handlePlayChannel({
                    id: 'sample-rbs',
                    name: 'RBS Live HD Stream',
                    group: 'Sports',
                    logo: '📡',
                    url: RBS_SAMPLE_STREAM
                  });
                  setIsAddModalOpen(false);
                }}
                className="text-red-400 hover:text-red-300 font-bold underline cursor-pointer"
              >
                RBS 144p Zero-Lag Test
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

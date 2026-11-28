import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  ArrowLeft,
  ArrowUpLeft,
  Sparkles, 
  Loader2, 
  Music2, 
  X, 
  ChevronRight, 
  LayoutGrid, 
  List, 
  Flame, 
  Compass,
  History,
  Clock,
  Trash2,
  TrendingUp,
  Filter,
  Play,
  CheckCircle2,
  
  Zap,
  Sliders,
  SlidersHorizontal,
  RefreshCw,
  Video,
  Radio,
  Check,
  Settings,
  Mic,
  MicOff,
  Volume2,
  Shuffle,
  Globe,
  Sun,
  Coffee,
  Heart,
  Disc,
  Layers
} from 'lucide-react';
import { Track } from '../types';
import { TrackCard } from '../components/TrackCard';
import { YouTubeFeedCard } from '../components/YouTubeFeedCard';
import { 
  DEFAULT_TRACKS, 
  YOUTUBE_SEARCH_DATA, 
  YOUTUBE_SEARCH_CATEGORIES, 
  POPULAR_SEARCH_QUERIES 
} from '../data/fallbackTracks';
import { YouTubeVoiceSearchModal } from '../components/YouTubeVoiceSearchModal';
import { YouTubeSearchFilterModal, SearchFilterOptions } from '../components/YouTubeSearchFilterModal';
import { JanmashtamiBanner } from '../components/JanmashtamiEffect';
import { isJanmashtamiActive } from '../utils/janmashtami';
import { getNetworkStatus, setLowNetworkMode, getOptimizedThumbnail } from '../utils/networkOptimizer';
import { RedesignedSearchView } from '../components/RedesignedSearchView';
import type { Channel as GeoTvChannel } from '../geotv/types/tv';
import { ChannelLogoTile } from '../geotv/components/ChannelLogoTile';
import { getCurrentProgramForChannel } from '../geotv/data/channels';

interface SearchViewProps {
  onPlay: (track: Track) => void;
  onDownload: (track: Track) => void;
  currentTrackId?: string;
  favorites: Track[];
  onToggleFavorite: (track: Track) => void;
  onOpenAddToPlaylist?: (track: Track) => void;
  onOpenMetadata?: (track: Track) => void;
  onOpenChannelDetails?: (channelName: string) => void;
  youtubeApiKey?: string;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  geotvChannels?: GeoTvChannel[];
  onSelectLiveChannel?: (channel: GeoTvChannel) => void;
}

const YOUTUBE_FILTER_PILLS = [
  { id: 'all', label: 'All' },
  { id: 'official', label: 'Music' },
  { id: 'live', label: 'Live' },
  { id: 'remix', label: 'Remixes' },
  { id: 'indian', label: 'Bollywood & Regional' }
];

export const SearchView: React.FC<SearchViewProps> = ({
  onPlay,
  onDownload,
  currentTrackId,
  favorites,
  onToggleFavorite,
  onOpenAddToPlaylist,
  onOpenMetadata,
  onOpenChannelDetails,
  youtubeApiKey,
  onShowToast,
  geotvChannels = [],
  onSelectLiveChannel
}) => {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [searchSource, setSearchSource] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'official' | 'live' | 'remix' | 'indian'>('all');

  // Pagination for Unlimited Search Results
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);

  // Saved Search History state from localStorage
  const [searchHistory, setSearchHistory] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('aura_search_history');
      return saved ? JSON.parse(saved) : ['Arijit Singh', 'Lofi Beats', 'Coke Studio', 'Bollywood Trending'];
    } catch {
      return ['Arijit Singh', 'Lofi Beats'];
    }
  });

  // View format toggle state (grid vs list)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => {
    return (localStorage.getItem('aura_view_mode') as 'grid' | 'list') || 'grid';
  });

  // Real-Time YouTube Video Search Page Options State
  const [showOptionPanel, setShowOptionPanel] = useState<boolean>(false);
  const [realtimeSyncEnabled, setRealtimeSyncEnabled] = useState<boolean>(true);
  const [officialOnlyFilter, setOfficialOnlyFilter] = useState<boolean>(true);
  const [searchEngineType, setSearchEngineType] = useState<'v3' | 'hybrid' | 'scrape'>('v3');
  const [apiLatency, setApiLatency] = useState<number>(45);

  const handleToggleViewMode = (mode: 'grid' | 'list') => {
    setViewMode(mode);
    localStorage.setItem('aura_view_mode', mode);
  };
  
  // Real-time autocomplete suggestions from YouTube
  const [autoSuggestions, setAutoSuggestions] = useState<string[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [focusedSuggestionIndex, setFocusedSuggestionIndex] = useState<number>(-1);

  // Voice Search / Voice Command State
  const [showVoiceModal, setShowVoiceModal] = useState<boolean>(false);

  // Android YouTube Search Filter Modal State
  const [showFilterModal, setShowFilterModal] = useState<boolean>(false);

  // Network Optimizer & Low Network Zero-Buffer State
  const [isLowNetworkActive, setIsLowNetworkActive] = useState<boolean>(() => {
    return getNetworkStatus().isLowNetwork;
  });

  useEffect(() => {
    const handleNetChange = () => {
      setIsLowNetworkActive(getNetworkStatus().isLowNetwork);
    };
    window.addEventListener('storage', handleNetChange);
    window.addEventListener('networkModeChanged', handleNetChange);
    return () => {
      window.removeEventListener('storage', handleNetChange);
      window.removeEventListener('networkModeChanged', handleNetChange);
    };
  }, []);

  const [filterOptions, setFilterOptions] = useState<SearchFilterOptions>({
    sortBy: 'relevance',
    type: 'all',
    uploadDate: 'any',
    duration: 'any',
    officialOnly: false,
    liveOnly: false,
    hd4kOnly: false
  });

  const hasActiveCustomFilters = Boolean(
    (filterOptions?.sortBy && filterOptions.sortBy !== 'relevance') || 
    (filterOptions?.type && filterOptions.type !== 'all') || 
    (filterOptions?.uploadDate && filterOptions.uploadDate !== 'any') || 
    (filterOptions?.duration && filterOptions.duration !== 'any') || 
    filterOptions?.officialOnly || 
    filterOptions?.liveOnly || 
    filterOptions?.hd4kOnly
  );

  // Filter and sort search results based on active filters
  const displayedSearchResults = React.useMemo(() => {
    let list = [...searchResults];

    if (filterOptions?.liveOnly) {
      list = list.filter(t => 
        t.views?.toLowerCase().includes('live') || 
        t.views?.toLowerCase().includes('stream') || 
        t.title.toLowerCase().includes('live')
      );
    }
    if (filterOptions?.officialOnly) {
      list = list.filter(t => 
        t.isOfficial || 
        t.views?.toLowerCase().includes('view') || 
        t.views?.toLowerCase().includes('verified')
      );
    }
    if (filterOptions?.hd4kOnly) {
      list = list.filter(t => 
        t.title.toLowerCase().includes('4k') || 
        t.title.toLowerCase().includes('hd') || 
        (t.aiMoodTags && t.aiMoodTags.toLowerCase().includes('4k'))
      );
    }
    if (filterOptions?.sortBy === 'view_count') {
      list.sort((a, b) => {
        const getNum = (str?: string) => {
          if (!str) return 0;
          const match = str.match(/([\d.]+)\s*([KMBkmb])?/);
          if (!match) return 0;
          let val = parseFloat(match[1]);
          const unit = (match[2] || '').toUpperCase();
          if (unit === 'B') val *= 1000000000;
          else if (unit === 'M') val *= 1000000;
          else if (unit === 'K') val *= 1000;
          return val;
        };
        return getNum(b.views) - getNum(a.views);
      });
    }

    return list;
  }, [searchResults, filterOptions]);

  // Curated YouTube Search Data Hub State
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [curatedFilterQuery, setCuratedFilterQuery] = useState<string>('');

  const renderCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case 'Flame': return <Flame size={13} className="text-rose-500" />;
      case 'Music2': return <Music2 size={13} className="text-pink-500" />;
      case 'Heart': return <Heart size={13} className="text-red-400" />;
      case 'Zap': return <Zap size={13} className="text-amber-400" />;
      case 'Disc': return <Disc size={13} className="text-indigo-400" />;
      case 'Coffee': return <Coffee size={13} className="text-emerald-400" />;
      case 'Sun': return <Sun size={13} className="text-yellow-400" />;
      case 'Video': return <Video size={13} className="text-sky-400" />;
      case 'Radio': return <Radio size={13} className="text-orange-400" />;
      case 'Globe': return <Globe size={13} className="text-blue-400" />;
      default: return <Sparkles size={13} className="text-yellow-400" />;
    }
  };

  const curatedYouTubeData = React.useMemo(() => {
    let list = YOUTUBE_SEARCH_DATA;
    if (selectedCategory !== 'all') {
      if (selectedCategory === 'trending') {
        list = list.slice(0, 12);
      } else if (selectedCategory === 'bollywood') {
        list = list.filter(t => t.genre === 'Bollywood' || t.aiMoodTags?.toLowerCase().includes('hindi'));
      } else if (selectedCategory === 'bengali') {
        list = list.filter(t => t.genre === 'Bengali' || t.aiMoodTags?.toLowerCase().includes('bengali'));
      } else if (selectedCategory === 'punjabi') {
        list = list.filter(t => t.genre === 'Punjabi' || t.aiMoodTags?.toLowerCase().includes('punjabi'));
      } else if (selectedCategory === 'south') {
        list = list.filter(t => t.genre === 'South Cinema' || t.aiMoodTags?.toLowerCase().includes('tamil') || t.aiMoodTags?.toLowerCase().includes('telugu') || t.aiMoodTags?.toLowerCase().includes('malayalam'));
      } else if (selectedCategory === 'lofi') {
        list = list.filter(t => t.genre === 'Lo-Fi' || t.aiMoodTags?.toLowerCase().includes('lo-fi') || t.aiMoodTags?.toLowerCase().includes('chill'));
      } else if (selectedCategory === 'devotional') {
        list = list.filter(t => t.genre === 'Devotional' || t.aiMoodTags?.toLowerCase().includes('devotional') || t.aiMoodTags?.toLowerCase().includes('bhajan'));
      } else if (selectedCategory === 'creators') {
        list = list.filter(t => t.genre === 'Entertainment' || t.genre === 'Technology' || t.channel?.toLowerCase().includes('crazy xyz') || t.channel?.toLowerCase().includes('tech'));
      } else if (selectedCategory === 'classics') {
        list = list.filter(t => t.genre === 'Classics' || t.aiMoodTags?.toLowerCase().includes('nostalgia') || t.aiMoodTags?.toLowerCase().includes('90s'));
      } else if (selectedCategory === 'global') {
        list = list.filter(t => t.genre === 'Global' || t.aiMoodTags?.toLowerCase().includes('global'));
      }
    }

    if (curatedFilterQuery.trim()) {
      const q = curatedFilterQuery.toLowerCase().trim();
      list = list.filter(t => 
        t.title.toLowerCase().includes(q) ||
        t.channel.toLowerCase().includes(q) ||
        (t.genre && t.genre.toLowerCase().includes(q)) ||
        (t.aiMoodTags && t.aiMoodTags.toLowerCase().includes(q))
      );
    }
    return list;
  }, [selectedCategory, curatedFilterQuery]);

  const handleShufflePlayCategory = () => {
    if (curatedYouTubeData.length === 0) return;
    const randomIndex = Math.floor(Math.random() * curatedYouTubeData.length);
    const chosenTrack = curatedYouTubeData[randomIndex];
    handlePlayTrack(chosenTrack);
    onShowToast(`🔀 Shuffled & playing "${chosenTrack.title}"`, 'success');
  };

  const handleToggleVoiceSearch = () => {
    setShowVoiceModal(true);
  };

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [hasSubmitted, setHasSubmitted] = useState<boolean>(false);
  const [isInputFocused, setIsInputFocused] = useState<boolean>(false);

  // Save term to search history
  const saveSearchTerm = (term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    setSearchHistory((prev) => {
      const filtered = prev.filter((item) => (item || '').toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, 10);
      localStorage.setItem('aura_search_history', JSON.stringify(updated));
      return updated;
    });
  };

  // Remove single term from search history
  const removeSearchTerm = (termToRemove: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSearchHistory((prev) => {
      const updated = prev.filter((item) => item !== termToRemove);
      localStorage.setItem('aura_search_history', JSON.stringify(updated));
      return updated;
    });
  };

  // Clear entire search history
  const clearSearchHistory = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSearchHistory([]);
    localStorage.removeItem('aura_search_history');
    onShowToast('Search history cleared', 'info');
  };

  useEffect(() => {
    // Initial mount setup
    setSearchResults([]);
  }, []);

  // Recent Video Searches state (store tracks recently searched or played)
  const [recentVideoSearches, setRecentVideoSearches] = useState<Track[]>(() => {
    try {
      const saved = localStorage.getItem('aura_recent_video_searches');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_TRACKS.slice(0, 6);
  });

  const addTrackToRecentVideoSearches = (track: Track) => {
    setRecentVideoSearches((prev) => {
      const filtered = prev.filter((t) => t.id !== track.id);
      const updated = [track, ...filtered].slice(0, 16);
      localStorage.setItem('aura_recent_video_searches', JSON.stringify(updated));
      return updated;
    });
  };

  const removeRecentVideoSearch = (trackId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setRecentVideoSearches((prev) => {
      const updated = prev.filter((t) => t.id !== trackId);
      localStorage.setItem('aura_recent_video_searches', JSON.stringify(updated));
      return updated;
    });
  };

  const clearRecentVideoSearches = () => {
    setRecentVideoSearches([]);
    localStorage.removeItem('aura_recent_video_searches');
  };

  const handlePlayTrack = (track: Track) => {
    addTrackToRecentVideoSearches(track);
    onPlay(track);
  };
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Real-time debounced YouTube autocomplete suggestions
  useEffect(() => {
    if (!query.trim()) {
      setAutoSuggestions([]);
      return;
    }

    // Instant local matches from POPULAR_SEARCH_QUERIES for zero-delay suggestions
    const qLower = query.trim().toLowerCase();
    const localMatches = POPULAR_SEARCH_QUERIES
      .map(p => p.term)
      .filter(term => term.toLowerCase().includes(qLower));

    // Also check curated titles
    const titleMatches = YOUTUBE_SEARCH_DATA
      .map(t => t.title)
      .filter(t => t.toLowerCase().includes(qLower))
      .slice(0, 4);

    const instantMatches = Array.from(new Set([...localMatches, ...titleMatches])).slice(0, 10);
    if (instantMatches.length > 0) {
      setAutoSuggestions(instantMatches);
    }

    const timer = setTimeout(async () => {
      try {
        const acRes = await fetch(`/api/music/autocomplete?q=${encodeURIComponent(query.trim())}`);
        const acData = await acRes.json();
        if (acData.suggestions && Array.isArray(acData.suggestions) && acData.suggestions.length > 0) {
          setAutoSuggestions(Array.from(new Set([...acData.suggestions, ...localMatches])).slice(0, 12));
        }
      } catch (e) {
        // keep instant matches
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [query]);

  // Execute Real-time Search API call with option parameters
  const executeSearch = async (searchTerm: string, filterType = activeFilter, forceFresh = false) => {
    if (!searchTerm.trim()) return;
    saveSearchTerm(searchTerm);
    setCurrentPage(1);
    if (forceFresh) setIsSyncing(true);
    else setLoading(true);

    const startTime = Date.now();

    try {
      // Choose endpoint based on real-time option selection
      const endpoint = (searchEngineType === 'v3' || forceFresh) 
        ? "/api/youtube/fetch-original" 
        : "/api/music/search";

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          query: searchTerm, 
          youtubeApiKey,
          filter: filterType,
          forceFresh: forceFresh || realtimeSyncEnabled,
          isOfficialOnly: officialOnlyFilter,
          page: 1
        })
      });

      const data = await res.json();
      const latency = Date.now() - startTime;
      setApiLatency(latency);

      if (data.source) setSearchSource(data.source);
      
      let tracks = data.tracks || [];

      // Apply client-side official filter if enabled
      if (officialOnlyFilter && tracks.length > 0) {
        const officialTracks = tracks.filter((t: Track) => t.isOfficial || t.views?.toLowerCase().includes('view') || t.views?.toLowerCase().includes('verified') || t.views?.toLowerCase().includes('stream'));
        if (officialTracks.length > 0) {
          tracks = officialTracks;
        }
      }

      if (tracks.length > 0) {
        setSearchResults(tracks);
        if (tracks[0]) {
          addTrackToRecentVideoSearches(tracks[0]);
        }
        if (forceFresh) {
          onShowToast(`⚡ Fetched ${tracks.length} real-time official YouTube videos (${latency}ms)`, 'success');
        }
      } else {
        setSearchResults([]);
      }
    } catch (err) {
      console.error('Real-time YouTube search error:', err);
      setSearchResults([]);
    } finally {
      setLoading(false);
      setIsSyncing(false);
    }
  };

  // Fetch next page of results for unlimited search results
  const handleLoadMore = async () => {
    if (loadingMore) return;
    const effectiveQuery = query.trim() || 'Popular YouTube Music Videos';
    const nextPage = currentPage + 1;
    setLoadingMore(true);

    try {
      const res = await fetch("/api/music/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          query: effectiveQuery, 
          youtubeApiKey,
          filter: activeFilter,
          page: nextPage
        })
      });
      const data = await res.json();
      if (data.tracks && data.tracks.length > 0) {
        setSearchResults((prev) => {
          const existingIds = new Set(prev.map((t) => t.id));
          const newTracks = data.tracks.filter((t: Track) => !existingIds.has(t.id));
          return [...prev, ...newTracks];
        });
        setCurrentPage(nextPage);
        onShowToast(`⚡ Loaded additional search results!`, 'success');
      } else {
        onShowToast('No more video results found', 'info');
      }
    } catch {
      onShowToast('Failed to load more results', 'error');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setHasSubmitted(true);
    setShowDropdown(false);
    setIsInputFocused(false);
    saveSearchTerm(query.trim());
    executeSearch(query.trim(), activeFilter, true);
    inputRef.current?.blur();
  };

  const handleSelectTerm = (selectedText: string) => {
    const trimmed = selectedText.trim();
    if (!trimmed) return;
    setQuery(trimmed);
    setHasSubmitted(true);
    setShowDropdown(false);
    setIsInputFocused(false);
    saveSearchTerm(trimmed);
    executeSearch(trimmed, activeFilter, true);
    inputRef.current?.blur();
  };

  const handleAppendTerm = (selectedText: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setQuery(selectedText);
    setShowDropdown(true);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleBackToDiscovery = () => {
    setQuery('');
    setSearchResults([]);
    setHasSubmitted(false);
    setShowDropdown(false);
    setIsInputFocused(false);
    inputRef.current?.blur();
  };

  const handleClearHistory = () => {
    setSearchHistory([]);
    try {
      localStorage.removeItem('aura_search_history');
    } catch {}
    onShowToast('Search history cleared', 'info');
  };

  const handleRemoveHistoryItem = (termToRemove: string) => {
    const updated = searchHistory.filter(item => item !== termToRemove);
    setSearchHistory(updated);
    try {
      localStorage.setItem('aura_search_history', JSON.stringify(updated));
    } catch {}
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const itemsCount = searchHistory.length + autoSuggestions.length;

    if (e.key === 'ArrowDown' && itemsCount > 0) {
      e.preventDefault();
      setFocusedSuggestionIndex((prev) => (prev < itemsCount - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp' && itemsCount > 0) {
      e.preventDefault();
      setFocusedSuggestionIndex((prev) => (prev > 0 ? prev - 1 : itemsCount - 1));
    } else if (e.key === 'Enter') {
      if (focusedSuggestionIndex >= 0 && focusedSuggestionIndex < itemsCount) {
        e.preventDefault();
        if (focusedSuggestionIndex < searchHistory.length) {
          handleSelectTerm(searchHistory[focusedSuggestionIndex]);
        } else {
          const suggestionIdx = focusedSuggestionIndex - searchHistory.length;
          handleSelectTerm(autoSuggestions[suggestionIdx]);
        }
      }
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
      setIsInputFocused(false);
      inputRef.current?.blur();
    }
  };

  const isSearchingMode = isInputFocused || ((query.trim().length > 0 || showDropdown) && !hasSubmitted);
  const isResultsMode = hasSubmitted && query.trim().length > 0;

  return (
    <div className="space-y-2.5 animate-fade-in pb-44 sm:pb-48 w-full px-0 relative min-h-screen text-[var(--m3-on-surface)]">
      {/* MATERIAL 3 EXPRESSIVE EDGE-TO-EDGE SEARCH BAR SECTION */}
      <div
        ref={searchContainerRef}
        className="sticky top-14 z-30 pt-0 pb-0 bg-transparent transition-all w-full"
      >
        <div className="m3-edge-section border-t-0 px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-2.5 backdrop-blur-xl">
          {/* Tonal Back Navigation Button */}
          <button
            type="button"
            onClick={handleBackToDiscovery}
            className="w-11 h-11 rounded-[18px] bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)] m3-expressive-bounce flex items-center justify-center shrink-0 cursor-pointer text-[var(--m3-on-surface)] hover:bg-[var(--m3-primary-container)] hover:text-[var(--m3-on-primary-container)]"
            title="Back"
            aria-label="Back to search discovery"
          >
            <ArrowLeft size={20} />
          </button>

          {/* M3 Expressive Pill Search Input */}
          <form onSubmit={handleSubmit} className="relative flex-1 min-w-0">
            <div className="relative flex items-center">
              <Search
                size={17}
                className="absolute left-4 text-[var(--m3-on-surface-variant)] pointer-events-none"
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setFocusedSuggestionIndex(-1);
                  setShowDropdown(true);
                }}
                onFocus={() => {
                  setIsInputFocused(true);
                  setShowDropdown(true);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Search YouTube music & videos"
                className="w-full h-11 pl-11 pr-11 focus:outline-none font-medium text-[15px] transition-all bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] rounded-full border border-[var(--m3-outline-variant)] focus:border-[var(--accent-primary)] focus:bg-[var(--m3-surface-container-lowest)] dark:focus:bg-[var(--m3-surface-container-highest)]"
              />

              <div className="absolute right-1.5 flex items-center gap-1">
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setSearchResults([]);
                      setHasSubmitted(false);
                      setShowDropdown(true);
                      inputRef.current?.focus();
                    }}
                    className="w-8 h-8 flex items-center justify-center rounded-full text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-highest)] transition-colors cursor-pointer"
                    title="Clear search"
                    aria-label="Clear search"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>
          </form>

          {/* M3 Tonal Voice Search Squircle Button */}
          <button
            type="button"
            onClick={() => setShowVoiceModal(true)}
            className="w-11 h-11 rounded-[18px] flex items-center justify-center shrink-0 cursor-pointer bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-[var(--accent-border)] m3-expressive-bounce"
            title="Search with your voice"
            aria-label="Voice search"
          >
            <Mic size={20} />
          </button>
        </div>
      </div>

      {/* MATCHING GEOTV ULTRA LIVE INDIAN TV CHANNELS STRIP */}
      {query.trim().length >= 2 && geotvChannels.length > 0 && onSelectLiveChannel && (() => {
        const qLower = query.trim().toLowerCase();
        const matchedChannels = geotvChannels
          .filter(
            (ch) =>
              ch.name.toLowerCase().includes(qLower) ||
              ch.shortName.toLowerCase().includes(qLower) ||
              ch.genre.toLowerCase().includes(qLower) ||
              ch.language.toLowerCase().includes(qLower)
          )
          .slice(0, 12);
        if (matchedChannels.length === 0) return null;
        return (
          <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Radio size={15} className="text-[var(--m3-primary)]" />
                <h2 className="font-display text-sm sm:text-base font-bold text-[var(--m3-on-surface)]">
                  Live TV Channels
                </h2>
              </div>
              <span className="text-xs font-semibold text-[var(--m3-on-surface-variant)] tabular-nums">
                {matchedChannels.length} live matches
              </span>
            </div>
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {matchedChannels.map((ch) => {
                const prog = getCurrentProgramForChannel(ch);
                return (
                  <button
                    key={`search-tv-${ch.id}`}
                    type="button"
                    onClick={() => onSelectLiveChannel(ch)}
                    className="m3-sub-card p-3 rounded-[20px] flex items-center gap-3 min-w-[220px] max-w-[260px] text-left cursor-pointer m3-expressive-bounce shrink-0"
                  >
                    <ChannelLogoTile channel={ch} size="sm" showName={false} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[var(--m3-on-surface)] truncate">
                        {ch.name}
                      </div>
                      <div className="text-[11px] text-[var(--m3-on-surface-variant)] truncate mt-0.5">
                        {prog.title}
                      </div>
                      <div className="text-[10px] font-semibold text-[var(--m3-primary)] mt-1">
                        {ch.language} · {ch.genre}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })()}

      {/* VIEW SWITCHER: Active YouTube Search Results View OR Redesigned Search Suggestions */}
      {isResultsMode ? (
        <div className="space-y-2.5 animate-fade-in">
          {/* SECTION 1: FILTER CHIPS & TOOLBAR */}
          <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-3">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
              <button
                type="button"
                onClick={() => setShowFilterModal(true)}
                className={`min-h-[40px] px-4 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer m3-expressive-bounce whitespace-nowrap ${
                  hasActiveCustomFilters
                    ? 'm3-filled-btn'
                    : 'bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)] hover:border-[var(--m3-outline)]'
                }`}
                title="Filter results"
              >
                <SlidersHorizontal size={14} />
                <span>Filters</span>
                {hasActiveCustomFilters && <Check size={13} className="stroke-[2.75]" />}
              </button>

              {[
                { id: 'all', label: 'All' },
                { id: 'videos', label: 'Videos' },
                { id: 'shorts', label: 'Shorts' },
                { id: 'playlists', label: 'Playlists' },
                { id: 'live', label: 'Live' },
                { id: '4k', label: '4K' },
                { id: 'official', label: 'Official' }
              ].map((chip) => {
                const isSelected =
                  (chip.id === 'all' && !hasActiveCustomFilters && activeFilter === 'all') ||
                  (chip.id === 'live' && filterOptions.liveOnly) ||
                  (chip.id === 'official' && filterOptions.officialOnly) ||
                  (chip.id === '4k' && filterOptions.hd4kOnly) ||
                  (chip.id !== 'all' && activeFilter === chip.id);

                return (
                  <button
                    type="button"
                    key={`yt-chip-${chip.id}`}
                    onClick={() => {
                      if (chip.id === 'live') {
                        setFilterOptions((prev) => ({ ...prev, liveOnly: !prev.liveOnly }));
                      } else if (chip.id === 'official') {
                        setFilterOptions((prev) => ({
                          ...prev,
                          officialOnly: !prev.officialOnly
                        }));
                      } else if (chip.id === '4k') {
                        setFilterOptions((prev) => ({ ...prev, hd4kOnly: !prev.hd4kOnly }));
                      } else if (chip.id === 'all') {
                        setActiveFilter('all');
                        setFilterOptions({
                          sortBy: 'relevance',
                          type: 'all',
                          uploadDate: 'any',
                          duration: 'any',
                          officialOnly: false,
                          liveOnly: false,
                          hd4kOnly: false
                        });
                      } else {
                        setActiveFilter(chip.id as any);
                        executeSearch(query, chip.id as any, true);
                      }
                    }}
                    className={`min-h-[40px] px-4 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer m3-expressive-bounce flex items-center gap-1.5 whitespace-nowrap ${
                      isSelected
                        ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border border-[var(--accent-border)]'
                        : 'bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] border border-[var(--m3-outline-variant)] hover:text-[var(--m3-on-surface)]'
                    }`}
                  >
                    {isSelected && <Check size={13} className="stroke-[2.75]" />}
                    <span>{chip.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Low Network Mode Status Banner */}
          {isLowNetworkActive && (
            <section className="m3-edge-section bg-[var(--m3-tertiary-container)] text-[var(--m3-on-tertiary-container)] px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <Zap size={15} className="fill-current shrink-0" />
                <span className="truncate font-medium">
                  <strong className="font-bold">Zero-Buffer Mode active</strong> · Optimized streams and compressed previews
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLowNetworkMode(false);
                  setIsLowNetworkActive(false);
                  onShowToast('Switched to Standard HD streaming', 'info');
                }}
                className="min-h-[34px] px-3 rounded-full bg-[var(--m3-surface-container-lowest)]/70 dark:bg-black/25 text-xs font-bold shrink-0 ml-2 cursor-pointer m3-expressive-bounce"
              >
                Disable
              </button>
            </section>
          )}

          {/* SECTION 2: SHORTS SHELF */}
          {(activeFilter === 'shorts' || displayedSearchResults.length >= 4) && (
            <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-3.5">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--m3-outline-variant)]">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-8 h-8 rounded-[12px] flex items-center justify-center text-white shadow-xs"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <Play size={13} className="fill-white ml-0.5" />
                  </div>
                  <h3 className="font-display text-base font-extrabold text-[var(--m3-on-surface)] tracking-tight">
                    Shorts
                  </h3>
                </div>
                <span className="text-xs text-[var(--m3-on-surface-variant)] font-medium">
                  Vertical clips
                </span>
              </div>

              <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-0.5">
                {displayedSearchResults.slice(0, 8).map((item, idx) => (
                  <div
                    key={`shorts-${item.id}-${idx}`}
                    onClick={() => handlePlayTrack(item)}
                    className="relative w-36 sm:w-44 aspect-[9/16] rounded-[24px] overflow-hidden bg-[var(--m3-surface-container-highest)] border border-[var(--m3-outline-variant)] shrink-0 cursor-pointer group m3-elevation-1 active:scale-95 transition-all"
                  >
                    <img
                      src={getOptimizedThumbnail(item.id, isLowNetworkActive)}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent flex flex-col justify-end p-3">
                      <h4 className="text-xs font-bold text-white line-clamp-2 leading-snug">
                        {item.title}
                      </h4>
                      <p className="mt-1.5 text-[11px] text-white/80 font-medium tabular-nums truncate">
                        {item.views || '1.4M views'} · Short
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* SECTION 3: SEARCH RESULTS SECTION */}
          <section className="m3-edge-section px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
            <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[var(--m3-outline-variant)]">
              <div className="space-y-0.5 min-w-0">
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--m3-on-surface)] flex items-center gap-2 flex-wrap tracking-tight">
                  <Music2 size={17} className="text-[var(--m3-primary)] shrink-0" />
                  <span>Search results</span>
                  <span className="text-xs font-bold text-[var(--m3-primary)] tabular-nums">
                    · {displayedSearchResults.length}
                  </span>
                </h2>
                <p className="text-xs text-[var(--m3-on-surface-variant)] font-medium truncate">
                  Showing matches for <span className="font-bold text-[var(--m3-on-surface)]">"{query}"</span>
                </p>
              </div>

              <div className="m3-segmented-group shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleViewMode('grid')}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                      : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
                  }`}
                  title="Grid View"
                  aria-label="Grid View"
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleViewMode('list')}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                      : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
                  }`}
                  title="List View"
                  aria-label="List View"
                >
                  <List size={15} />
                </button>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <div
                    key={`skeleton-${i}`}
                    className="m3-sub-card animate-pulse rounded-[24px] h-56 p-3 flex flex-col justify-between"
                  >
                    <div className="w-full h-32 bg-[var(--m3-surface-container-highest)] rounded-[16px] mb-2.5" />
                    <div className="space-y-2 flex-1">
                      <div className="w-3/4 h-3.5 bg-[var(--m3-surface-container-highest)] rounded-full" />
                      <div className="w-1/2 h-3 bg-[var(--m3-surface-container-highest)] rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : displayedSearchResults.length > 0 ? (
              <div className="space-y-5">
                <div
                  className={
                    viewMode === 'grid'
                      ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5'
                      : 'grid grid-cols-1 md:grid-cols-2 gap-4'
                  }
                >
                  {displayedSearchResults.map((track, idx) => (
                    <YouTubeFeedCard
                      key={`search-feed-${track.id || idx}-${idx}`}
                      track={track}
                      onPlay={handlePlayTrack}
                      onDownload={onDownload}
                      isPlayingCurrent={currentTrackId === track.id}
                      isFavorite={favorites.some((f) => f.id === track.id)}
                      onToggleFavorite={onToggleFavorite}
                      onOpenAddToPlaylist={onOpenAddToPlaylist}
                      onOpenMetadata={onOpenMetadata}
                      onOpenChannelDetails={onOpenChannelDetails}
                      onShowToast={onShowToast}
                    />
                  ))}
                </div>

                {/* Expressive M3 Filled Load More Button */}
                <div className="flex flex-col items-center justify-center pt-2 pb-2">
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="m3-filled-btn min-h-[46px] px-7 py-2.5 text-xs flex items-center gap-2.5 disabled:opacity-60 cursor-pointer"
                  >
                    {loadingMore ? (
                      <>
                        <Loader2 size={16} className="animate-spin text-white" />
                        <span>Loading more results...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={15} />
                        <span>Load more results</span>
                        <span className="font-mono text-[11px] opacity-85 tabular-nums">
                          · Page {currentPage}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="m3-sub-card py-8 text-center text-[var(--m3-on-surface-variant)] text-xs font-medium rounded-[24px] p-6">
                  No direct live stream matches found for "{query}". Explore curated picks below instead.
                </div>

                <div className="space-y-3.5">
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <Sparkles size={16} className="text-[var(--m3-primary)]" />
                      <h3 className="font-display text-sm sm:text-base font-extrabold text-[var(--m3-on-surface)]">
                        Popular recommendations
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-[var(--m3-on-surface-variant)] tabular-nums">
                      {YOUTUBE_SEARCH_DATA.slice(0, 8).length} tracks
                    </span>
                  </div>

                  <div
                    className={
                      viewMode === 'grid'
                        ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5'
                        : 'grid grid-cols-1 md:grid-cols-2 gap-4'
                    }
                  >
                    {YOUTUBE_SEARCH_DATA.slice(0, 8).map((track, idx) => (
                      <YouTubeFeedCard
                        key={`fallback-yt-${track.id || idx}-${idx}`}
                        track={track}
                        onPlay={handlePlayTrack}
                        onDownload={onDownload}
                        isPlayingCurrent={currentTrackId === track.id}
                        isFavorite={favorites.some((f) => f.id === track.id)}
                        onToggleFavorite={onToggleFavorite}
                        onOpenAddToPlaylist={onOpenAddToPlaylist}
                        onOpenMetadata={onOpenMetadata}
                        onOpenChannelDetails={onOpenChannelDetails}
                        onShowToast={onShowToast}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      ) : (
        <RedesignedSearchView
          query={query}
          searchHistory={searchHistory}
          autoSuggestions={autoSuggestions}
          onSelectTerm={handleSelectTerm}
          onAppendTerm={handleAppendTerm}
          onOpenVoiceModal={() => setShowVoiceModal(true)}
          onClearHistory={handleClearHistory}
          onRemoveHistoryItem={handleRemoveHistoryItem}
        />
      )}

      {/* YouTube Voice Search Modal */}
      <YouTubeVoiceSearchModal
        isOpen={showVoiceModal}
        onClose={() => setShowVoiceModal(false)}
        onSearchSubmit={(voiceQuery) => {
          setQuery(voiceQuery);
          setShowDropdown(false);
          executeSearch(voiceQuery, activeFilter, true);
        }}
        onShowToast={onShowToast}
      />

      {/* YouTube Search Filter Modal (Android Material 3 Bottom Sheet) */}
      <YouTubeSearchFilterModal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        currentFilters={filterOptions}
        filterOptions={filterOptions}
        onApplyFilters={(newOptions) => {
          setFilterOptions(newOptions);
          onShowToast('Applied YouTube search filters', 'success');
        }}
        onResetFilters={() => {
          setFilterOptions({
            sortBy: 'relevance',
            type: 'all',
            uploadDate: 'any',
            duration: 'any',
            officialOnly: false,
            liveOnly: false,
            hd4kOnly: false
          });
          onShowToast('Filters reset to default', 'info');
        }}
      />
    </div>
  );
};

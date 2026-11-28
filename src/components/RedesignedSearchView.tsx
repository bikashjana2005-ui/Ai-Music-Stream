import React from 'react';
import {
  Search,
  Flame,
  ArrowUpLeft,
  History,
  Sparkles,
  X,
  Trash2,
  TrendingUp,
  Compass,
  Music2,
  Coffee,
  Zap,
  Sun,
  Heart,
  Globe,
  Tv
} from 'lucide-react';

interface RedesignedSearchViewProps {
  query: string;
  searchHistory: string[];
  autoSuggestions: string[];
  onSelectTerm: (term: string) => void;
  onAppendTerm: (term: string, e: React.MouseEvent) => void;
  onOpenVoiceModal: () => void;
  onClearHistory?: () => void;
  onRemoveHistoryItem?: (term: string) => void;
}

interface RecommendationItem {
  icon: 'search' | 'flame';
  term: string;
  subtitle: string;
  category: string;
  accent: string;
  aiKeywords?: string[];
  views?: string;
}

const AI_TRENDING_KEYWORDS = [
  'Arijit Singh Hits',
  'Lo-Fi Beats 24/7',
  'Bollywood Top 50',
  'Coke Studio 2026',
  'Slowed + Reverb',
  'Trending Pop Hits',
  'Coke Studio Bangla',
  'Chill Acoustic',
  'Bass Boosted EDM',
  'Study Motivation'
];

const DISCOVERY_GENRES = [
  {
    id: 'bollywood',
    title: 'Bollywood Hits',
    subtitle: 'Blockbuster tracks & melodies',
    gradient: 'from-rose-600 via-rose-500 to-red-600',
    query: 'Bollywood Top Hits 2026',
    icon: Music2,
    badge: 'Popular'
  },
  {
    id: 'punjabi',
    title: 'Punjabi Beats',
    subtitle: 'Bhangra, Dhol & Pop',
    gradient: 'from-amber-500 via-orange-500 to-red-500',
    query: 'Punjabi Top Hits Karan Aujla Diljit',
    icon: Zap,
    badge: 'Trending'
  },
  {
    id: 'lofi',
    title: 'Desi Lo-Fi & Chill',
    subtitle: 'Midnight relax & study vibes',
    gradient: 'from-indigo-600 via-purple-600 to-pink-600',
    query: 'Desi Lofi Chill Songs Slowed Reverb',
    icon: Coffee,
    badge: '24/7'
  },
  {
    id: 'devotional',
    title: 'Devotional & Bhajans',
    subtitle: 'Krishna, Hanuman & Morning',
    gradient: 'from-amber-600 via-yellow-600 to-orange-500',
    query: 'Hare Krishna Bhajan Hanuman Chalisa',
    icon: Sun,
    badge: 'Peace'
  },
  {
    id: 'bengali',
    title: 'Bengali Melodies',
    subtitle: 'Rabindra, Modern & Coke Studio',
    gradient: 'from-emerald-600 via-teal-600 to-cyan-600',
    query: 'Bengali Songs Coke Studio Bangla',
    icon: Heart,
    badge: 'Regional'
  },
  {
    id: 'global',
    title: 'Global Pop Hits',
    subtitle: 'Billboard Top 100 & Charts',
    gradient: 'from-violet-600 via-fuchsia-600 to-pink-600',
    query: 'Billboard Hot 100 Pop Hits',
    icon: Globe,
    badge: 'Charts'
  }
];

const SCREENSHOT_RECOMMENDATIONS: RecommendationItem[] = [
  {
    icon: 'search',
    term: 'star jalsha',
    subtitle: 'Channel you watch',
    category: 'TV',
    accent: 'from-rose-600 to-amber-500',
    aiKeywords: ['Bengali Serials', 'Star Jalsha Live', 'Drama Episodes'],
    views: '4.8M'
  },
  {
    icon: 'search',
    term: 'sun bangla',
    subtitle: 'Channel you watch',
    category: 'TV',
    accent: 'from-orange-500 to-rose-500',
    aiKeywords: ['Sun Bangla HD', 'Bengali Shows', 'New Episodes'],
    views: '2.1M'
  },
  {
    icon: 'search',
    term: 'saregama music',
    subtitle: 'Channel you watch',
    category: 'Music',
    accent: 'from-indigo-600 to-purple-500',
    aiKeywords: ['Old Bollywood Classics', 'Lata Mangeshkar', 'Retro Hits'],
    views: '12M'
  },
  {
    icon: 'flame',
    term: 'wwe raw',
    subtitle: 'Trending Entertainment',
    category: 'Sports',
    accent: 'from-red-600 to-zinc-800',
    aiKeywords: ['WWE Highlights', 'SmackDown', 'Wrestling 2026'],
    views: '8.4M'
  },
  {
    icon: 'flame',
    term: 'squirmy and grubs',
    subtitle: 'Trending Vlogs',
    category: 'Vlog',
    accent: 'from-teal-500 to-emerald-600',
    aiKeywords: ['Daily Vlogs', 'Couple Channel', 'Storytime'],
    views: '1.2M'
  },
  {
    icon: 'flame',
    term: 'hootie frutti by katseye',
    subtitle: 'Trending Pop Release',
    category: 'Pop',
    accent: 'from-fuchsia-600 to-pink-500',
    aiKeywords: ['Katseye Official', 'Pop Dance', 'Viral Track'],
    views: '3.5M'
  },
  {
    icon: 'flame',
    term: 'wrap me in plastic (slowed down version)',
    subtitle: 'Trending Audio Edit',
    category: 'Lo-Fi',
    accent: 'from-violet-600 to-indigo-600',
    aiKeywords: ['Slowed + Reverb', 'Lofi Aesthetic', 'Nightcore Edit'],
    views: '6.9M'
  },
  {
    icon: 'flame',
    term: 'david by celia',
    subtitle: 'Viral Music Track',
    category: 'Indie',
    accent: 'from-sky-500 to-blue-600',
    aiKeywords: ['Indie Pop', 'Acoustic Sound', 'Chill Vibes'],
    views: '950K'
  },
  {
    icon: 'flame',
    term: 'zelda direct',
    subtitle: 'Trending Gaming',
    category: 'Gaming',
    accent: 'from-emerald-600 to-lime-500',
    aiKeywords: ['Nintendo Switch', 'Zelda Gameplay', 'Trailer 4K'],
    views: '2.8M'
  }
];

export const RedesignedSearchView: React.FC<RedesignedSearchViewProps> = ({
  query,
  searchHistory,
  autoSuggestions,
  onSelectTerm,
  onAppendTerm,
  onClearHistory,
  onRemoveHistoryItem
}) => {
  const isTyping = query.trim().length > 0;

  return (
    <div className="animate-fade-in bg-transparent text-slate-900 dark:text-gray-100 pb-44 sm:pb-48 pt-0 select-none w-full px-0 space-y-2.5">
      {/* SECTION 1: AI RECOMMENDED KEYWORDS */}
      <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--m3-outline-variant)]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
            <Sparkles size={15} className="text-rose-500 shrink-0" />
            <span>AI Recommended Keywords</span>
          </div>
          <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
            Quick Search
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {AI_TRENDING_KEYWORDS.map((kw, i) => (
            <button
              key={`ai-kw-${i}`}
              type="button"
              onClick={() => onSelectTerm(kw)}
              className="m3-sub-card m3-expressive-bounce min-h-[40px] px-3.5 py-1.5 rounded-[16px] text-xs font-semibold text-slate-800 dark:text-zinc-200 transition-all shrink-0 cursor-pointer flex items-center gap-1.5 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-500/40 whitespace-nowrap"
            >
              <Sparkles size={12} className="text-rose-500 shrink-0" />
              <span>{kw}</span>
            </button>
          ))}
        </div>
      </section>

      {isTyping ? (
        /* LIVE AUTOCOMPLETE SUGGESTIONS SECTION */
        <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-3.5 sm:py-4 space-y-1">
          <div className="px-2 pb-2 mb-1 border-b border-[var(--m3-outline-variant)] flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Search Suggestions
            </span>
            <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
              Instant Match
            </span>
          </div>

          <div className="divide-y divide-[var(--m3-outline-variant)]">
            {searchHistory
              .filter((h) => h.toLowerCase().includes(query.toLowerCase()))
              .map((hist, idx) => (
                <div
                  key={`hist-${idx}`}
                  onClick={() => onSelectTerm(hist)}
                  className="flex items-center justify-between px-3 py-2.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.05] rounded-xl cursor-pointer transition-colors group"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <History size={18} className="text-rose-500 shrink-0" strokeWidth={1.75} />
                    <span className="text-[15px] font-medium text-rose-600 dark:text-rose-400 truncate">
                      {hist}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => onAppendTerm(hist, e)}
                    className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors shrink-0 cursor-pointer rounded-xl hover:bg-black/5 dark:hover:bg-white/10"
                    title="Insert into search bar"
                  >
                    <ArrowUpLeft size={18} strokeWidth={1.5} />
                  </button>
                </div>
              ))}

            {autoSuggestions.map((suggestion, idx) => (
              <div
                key={`suggest-${idx}`}
                onClick={() => onSelectTerm(suggestion)}
                className="flex items-center justify-between px-3 py-2.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.05] rounded-xl cursor-pointer transition-colors group"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <Search
                    size={18}
                    className="text-gray-400 dark:text-zinc-500 group-hover:text-rose-500 transition-colors shrink-0"
                    strokeWidth={1.75}
                  />
                  <span className="text-[15px] font-normal text-gray-900 dark:text-gray-100 truncate group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
                    {suggestion}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={(e) => onAppendTerm(suggestion, e)}
                  className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors shrink-0 cursor-pointer rounded-xl hover:bg-black/5 dark:hover:bg-white/10"
                  title="Insert into search bar"
                >
                  <ArrowUpLeft size={18} strokeWidth={1.5} />
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : (
        /* DEFAULT SEARCH DISCOVERY HOMEPAGE SECTIONS */
        <div className="space-y-2.5">
          {/* SECTION 2: RECENT SEARCHES */}
          {searchHistory.length > 0 && (
            <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-[var(--m3-outline-variant)]">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-zinc-200 uppercase tracking-wider">
                  <History size={15} className="text-rose-500" />
                  <span>Recent Searches</span>
                </div>
                {onClearHistory && (
                  <button
                    type="button"
                    onClick={onClearHistory}
                    className="min-h-[36px] px-3 rounded-[14px] m3-sub-card text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:border-rose-500/40 cursor-pointer flex items-center gap-1"
                  >
                    <Trash2 size={12} />
                    <span>Clear all</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                {searchHistory.slice(0, 8).map((term, idx) => (
                  <div
                    key={`recent-chip-${idx}`}
                    className="m3-sub-card m3-expressive-bounce inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-[16px] text-xs font-semibold text-slate-800 dark:text-zinc-200 shrink-0 cursor-pointer group hover:border-rose-500/40"
                    onClick={() => onSelectTerm(term)}
                  >
                    <History
                      size={13}
                      className="text-slate-400 group-hover:text-rose-500 transition-colors shrink-0"
                    />
                    <span className="truncate max-w-[140px]">{term}</span>
                    {onRemoveHistoryItem && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveHistoryItem(term);
                        }}
                        className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/15 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                        title="Remove from history"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* SECTION 3: EXPLORE TOP GENRES & MOODS */}
          <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-3.5">
            <div className="flex items-center justify-between pb-2.5 border-b border-[var(--m3-outline-variant)]">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-zinc-200 uppercase tracking-wider">
                <Compass size={15} className="text-rose-500" />
                <span>Explore Top Genres & Moods</span>
              </div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 tabular-nums">
                {DISCOVERY_GENRES.length} moods
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
              {DISCOVERY_GENRES.map((g) => {
                const IconComponent = g.icon;
                return (
                  <button
                    type="button"
                    key={g.id}
                    onClick={() => onSelectTerm(g.query)}
                    className={`text-left relative overflow-hidden rounded-[22px] border border-white/25 p-3.5 bg-gradient-to-br ${g.gradient} text-white cursor-pointer shadow-md shadow-black/10 m3-expressive-bounce hover:scale-[1.015] select-none group min-h-[96px] flex flex-col justify-between`}
                  >
                    <div className="absolute -bottom-2 -right-2 text-white/15 pointer-events-none group-hover:scale-110 group-hover:text-white/25 transition-all">
                      <IconComponent size={62} />
                    </div>

                    <div className="relative z-10 flex items-center justify-between w-full">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/25 border border-white/20">
                        {g.badge}
                      </span>
                      <IconComponent size={17} className="text-white/90" />
                    </div>

                    <div className="relative z-10 mt-2">
                      <h4 className="text-sm font-bold text-white tracking-tight">
                        {g.title}
                      </h4>
                      <p className="text-[11px] text-white/85 font-normal truncate mt-0.5">
                        {g.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* SECTION 4: TRENDING SEARCHES */}
          <section className="m3-edge-section px-3.5 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-[var(--m3-outline-variant)]">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-zinc-200 uppercase tracking-wider">
                <TrendingUp size={15} className="text-rose-500" />
                <span>Trending Searches</span>
              </div>
              <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                Live Charts
              </span>
            </div>

            <div className="m3-sub-card rounded-[22px] divide-y divide-[var(--m3-outline-variant)] overflow-hidden">
              {SCREENSHOT_RECOMMENDATIONS.map((item, idx) => (
                <div
                  key={`rec-${idx}`}
                  onClick={() => onSelectTerm(item.term)}
                  className="flex items-center justify-between px-3.5 sm:px-4 py-3 hover:bg-black/[0.03] dark:hover:bg-white/[0.05] cursor-pointer transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span
                      className={`w-5 text-center text-xs sm:text-sm font-black tabular-nums shrink-0 ${
                        idx < 3
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-400 dark:text-zinc-500'
                      }`}
                    >
                      {idx + 1}
                    </span>

                    {item.icon === 'search' ? (
                      <Search
                        size={17}
                        className="text-slate-500 dark:text-zinc-400 group-hover:text-rose-500 transition-colors shrink-0"
                        strokeWidth={1.75}
                      />
                    ) : (
                      <Flame size={17} className="shrink-0 text-rose-500" strokeWidth={1.75} />
                    )}

                    <div className="flex flex-col flex-1 min-w-0 pr-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[14px] sm:text-[15px] font-medium text-slate-900 dark:text-zinc-100 truncate group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
                          {item.term}
                        </span>
                        {item.aiKeywords && item.aiKeywords.length > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 shrink-0">
                            <Sparkles size={9} /> AI
                          </span>
                        )}
                      </div>

                      {item.subtitle && (
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                          <span className="truncate">{item.subtitle}</span>
                          {item.views && (
                            <>
                              <span>·</span>
                              <span>{item.views}</span>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div
                      className={`hidden xs:flex items-center gap-1 px-2.5 py-1 rounded-[12px] bg-gradient-to-r ${item.accent} text-white text-[10px] font-bold border border-white/15`}
                    >
                      {item.category === 'TV' ? <Tv size={11} /> : <Music2 size={11} />}
                      <span>{item.category}</span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => onAppendTerm(item.term, e)}
                      className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors shrink-0 cursor-pointer rounded-xl hover:bg-black/5 dark:hover:bg-white/10"
                      title="Insert into search bar"
                    >
                      <ArrowUpLeft size={18} strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

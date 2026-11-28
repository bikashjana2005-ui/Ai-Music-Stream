import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  Settings, 
  User as UserIcon,
  SquarePlay,
  Sun,
  Moon,
  Bell,
  Sparkles,
  Tv,
  Cast,
  Share2
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { TabType, SubscribedChannel, Track } from '../types';
import { AppLogo } from './AppLogo';
import { JanmashtamiHeaderBadge } from './JanmashtamiEffect';
import { LaxmiPujaHeaderBadge } from './LaxmiPujaEffect';
import { isDurgaPujaActive, isLaxmiPujaActive } from '../utils/festivalUtils';
import { motion } from 'motion/react';

interface NavbarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  favoritesCount: number;
  hasYouTubeKey?: boolean;
  subscriptionsCount?: number;
  subscriptions?: SubscribedChannel[];
  selectedChannelFilter?: string | null;
  setSelectedChannelFilter?: (channelName: string | null) => void;
  onOpenSubscriptionsModal?: () => void;
  user?: FirebaseUser | null;
  onOpenAuthModal?: () => void;
  onOpenNotifications?: () => void;
  onOpenCreateModal?: () => void;
  onOpenShareModal?: () => void;
  onOpenWebView?: (url?: string, title?: string) => void;
  onOpenAndroidModal?: () => void;
  onOpenJanmashtamiModal?: () => void;
  onOpenLaxmiPujaModal?: () => void;
  isDataSaverMode?: boolean;
  onToggleDataSaverMode?: (enabled: boolean) => void;
  isOnline?: boolean;
  userName?: string;
  currentTrack?: Track | null;
  onToggleMiniPlayer?: () => void;
  hasLastPlayedVideo?: boolean;
}

const DurgaPujaHeaderBadge: React.FC = () => {
  const [active, setActive] = useState<boolean>(false);

  useEffect(() => {
    setActive(isDurgaPujaActive());
  }, []);

  if (!active) return null;

  return (
    <div 
      className="inline-flex items-center gap-1 sm:gap-1.5 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-gradient-to-r from-red-950/80 via-amber-950/70 to-rose-950/80 border border-amber-400/40 text-amber-300 hover:text-white shadow-xs cursor-pointer select-none transition-all active:scale-95 duration-75 shrink-0"
      title="Durga Puja Sharodotsav"
    >
      <span className="text-[11px] sm:text-xs">🪔</span>
      <span className="text-[10px] sm:text-[11px] font-black tracking-tight bg-gradient-to-r from-amber-200 via-amber-300 to-rose-300 bg-clip-text text-transparent">
        Durga Puja
      </span>
    </div>
  );
};

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  darkMode,
  setDarkMode,
  favoritesCount,
  subscriptionsCount = 0,
  user,
  onOpenAuthModal,
  onOpenNotifications,
  onOpenShareModal,
  onOpenJanmashtamiModal,
  userName,
  onToggleMiniPlayer,
  hasLastPlayedVideo = false,
  onOpenLaxmiPujaModal,
}) => {
  const displayName = user?.displayName || userName || (user?.email ? user.email.split('@')[0] : 'Bikash Jana');
  const initialLetter = (displayName.trim()[0] || 'B').toUpperCase();
  const isLaxmiPuja = isLaxmiPujaActive();

  // Rock-solid stable header visibility without scroll jitter
  const isHeaderVisible = true;
  const [isCasting, setIsCasting] = useState<boolean>(false);

  // Smarter Bottom Navigation Bar: dynamic size morphing based on scrolling direction
  const [isCompactDock, setIsCompactDock] = useState<boolean>(false);
  const [isDockHovered, setIsDockHovered] = useState<boolean>(false);
  const lastScrollYRef = useRef<number>(0);
  const scrollDeltaAccRef = useRef<number>(0);

  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY || document.documentElement.scrollTop;
          const maxScrollY = document.documentElement.scrollHeight - window.innerHeight;

          // 1. Always expand to full size at the top of the page
          if (currentScrollY <= 24) {
            setIsCompactDock(false);
            scrollDeltaAccRef.current = 0;
            lastScrollYRef.current = currentScrollY;
            ticking = false;
            return;
          }

          // 2. Ignore bounce / rubber-banding outside normal scroll bounds
          if (currentScrollY < 0 || (maxScrollY > 0 && currentScrollY >= maxScrollY - 8)) {
            lastScrollYRef.current = currentScrollY;
            ticking = false;
            return;
          }

          const delta = currentScrollY - lastScrollYRef.current;

          // 3. Accumulate directional delta with hysteresis to avoid twitching
          if ((delta > 0 && scrollDeltaAccRef.current < 0) || (delta < 0 && scrollDeltaAccRef.current > 0)) {
            scrollDeltaAccRef.current = 0;
          }
          scrollDeltaAccRef.current += delta;

          // 4. Scrolling Down (> 18px delta) -> Compact / smaller size mode (save screen real estate)
          if (scrollDeltaAccRef.current > 18) {
            setIsCompactDock(true);
            scrollDeltaAccRef.current = 0;
          }
          // 5. Scrolling Up (< -12px delta) -> Expanded / full size mode (instant access to nav)
          else if (scrollDeltaAccRef.current < -12) {
            setIsCompactDock(false);
            scrollDeltaAccRef.current = 0;
          }

          lastScrollYRef.current = currentScrollY;
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // When active tab changes, expand back to full size
  useEffect(() => {
    setIsCompactDock(false);
    lastScrollYRef.current = 0;
    scrollDeltaAccRef.current = 0;
  }, [activeTab]);

  const effectiveCompact = isCompactDock && !isDockHovered;

  // Sync CSS custom variables for surrounding floating UI (MiniPlayer, restore button)
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--bottom-dock-height', '44px');
    root.style.setProperty('--bottom-dock-offset', '60px');
  }, []);

  const handleCastClick = () => {
    setIsCasting(true);
    setTimeout(() => {
      setIsCasting(false);
    }, 2500);
  };

  // Navigation tabs (Subscriptions, Live TV, Search, You, Settings)
  // Navigation tabs (Subscriptions, Live TV, Search, You, Settings)
  const navTabs = [
    { 
      id: 'subscriptions' as TabType, 
      label: 'Subscriptions', 
      icon: SquarePlay, 
      badge: subscriptionsCount > 0 ? (subscriptionsCount > 9 ? '9+' : subscriptionsCount) : null 
    },
    { 
      id: 'tv' as TabType, 
      label: 'Live TV', 
      icon: Tv, 
      badge: 'LIVE' 
    },
    { 
      id: 'search' as TabType, 
      label: 'Search', 
      icon: Search, 
      badge: null 
    },
    { 
      id: 'library' as TabType, 
      label: 'You', 
      icon: UserIcon, 
      isUserTab: true,
      badge: favoritesCount > 0 ? (favoritesCount > 9 ? '9+' : favoritesCount) : null 
    },
    { 
      id: 'settings' as TabType, 
      label: 'Settings', 
      icon: Settings, 
      badge: null 
    },
  ];

  return (
    <>
      {/* ========================================================================= */}
      {/* 1. TOP HEADER BAR: Flush, Non-Overlying Edge-to-Edge Navigation Bar       */}
      {/* ========================================================================= */}
      <div className={`sticky top-0 z-40 w-full ios-glass-header select-none transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] transform-gpu will-change-transform ${
        isLaxmiPuja 
          ? 'border-b border-amber-500/40 dark:border-amber-400/30 shadow-[0_4px_20px_rgba(245,158,11,0.12)]' 
          : ''
      } ${
        isHeaderVisible ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0 pointer-events-none'
      }`}>
        <header className="w-full max-w-7xl mx-auto h-14 px-3 sm:px-6 flex items-center justify-between gap-2">
          <div className="w-full flex items-center justify-between gap-2">
          
          {/* Left: Brand Identity + Festival Badge in one smooth horizontal flex group */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div 
              onClick={() => setActiveTab('subscriptions')}
              className="flex items-center gap-2 cursor-pointer group shrink-0 active:scale-95 transition-transform"
              title="Ai Music Stream"
            >
              <div className="relative">
                <AppLogo size={28} className="transition-transform group-hover:scale-105 shrink-0" glow={true} />
                {isLaxmiPuja && (
                  <span className="absolute -top-1 -right-1 text-[10px] animate-pulse pointer-events-none">✨</span>
                )}
              </div>
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-black text-sm sm:text-lg tracking-tight bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 bg-clip-text text-transparent truncate drop-shadow-xs">
                  Ai Music Stream
                </span>
                <span className="hidden sm:inline-flex items-center px-1.5 py-0.2 rounded-md text-[9px] font-black bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/25 shrink-0">
                  PRO
                </span>
              </div>
            </div>

            {/* Festival Badges cleanly tucked next to brand without covering anything */}
            <div className="hidden xs:flex items-center gap-1.5 shrink-0">
              <LaxmiPujaHeaderBadge onClick={onOpenLaxmiPujaModal} />
              <DurgaPujaHeaderBadge />
              <JanmashtamiHeaderBadge onOpenModal={onOpenJanmashtamiModal} />
            </div>
          </div>

          {/* Right: Quick Action Controls matching YouTube Mobile Header */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Show Last Played Video in Mini Player Button */}
            {onToggleMiniPlayer && hasLastPlayedVideo && (
              <button
                type="button"
                onClick={onToggleMiniPlayer}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl ios-glass-pill ${
                  isLaxmiPuja 
                    ? 'text-amber-400 border border-amber-400/30 shadow-[0_0_8px_rgba(245,158,11,0.2)]' 
                    : 'text-rose-600 dark:text-rose-400'
                } text-xs font-bold transition-all cursor-pointer active:scale-95 shadow-xs`}
                title="Show Last Played Video in Mini Player"
              >
                <Tv size={14} className={`${isLaxmiPuja ? 'text-amber-400' : 'text-rose-500'} animate-pulse shrink-0`} />
                <span className="text-[11px] hidden sm:inline">Mini Player</span>
              </button>
            )}

            {/* YouTube Mobile Cast to TV Button */}
            <button
              type="button"
              onClick={handleCastClick}
              className={`w-9 h-9 rounded-xl ios-glass-button flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                isLaxmiPuja ? 'border border-amber-400/20 hover:border-amber-400/50' : ''
              } ${
                isCasting ? 'text-amber-500 ring-2 ring-amber-500/40 bg-amber-500/10' : 'text-slate-700 dark:text-zinc-200'
              }`}
              title="Cast to TV / Chromecast"
            >
              <Cast size={17} className={isCasting ? 'animate-pulse text-amber-500' : ''} />
            </button>

            {/* Quick Search Button (visible when not on search tab) */}
            {activeTab !== 'search' && (
              <button
                type="button"
                onClick={() => setActiveTab('search')}
                className={`w-9 h-9 rounded-xl ios-glass-button flex items-center justify-center text-slate-700 dark:text-zinc-200 transition-all cursor-pointer active:scale-90 ${
                  isLaxmiPuja ? 'border border-amber-400/20 hover:border-amber-400/50' : ''
                }`}
                title="Search Music & Videos"
              >
                <Search size={17} />
              </button>
            )}

            {/* Notification Bell */}
            {onOpenNotifications && (
              <button
                type="button"
                onClick={onOpenNotifications}
                className={`w-9 h-9 rounded-xl ios-glass-button flex items-center justify-center text-slate-700 dark:text-zinc-200 transition-all cursor-pointer relative active:scale-90 ${
                  isLaxmiPuja ? 'border border-amber-400/20 hover:border-amber-400/50' : ''
                }`}
                title="Notifications"
              >
                <Bell size={17} />
                <span className={`absolute top-2 right-2 w-2 h-2 rounded-xs ${
                  isLaxmiPuja ? 'bg-amber-400' : 'bg-rose-500'
                } ring-2 ring-white dark:ring-zinc-900 animate-pulse`} />
              </button>
            )}

            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className={`w-9 h-9 rounded-xl ios-glass-button flex items-center justify-center text-slate-700 dark:text-zinc-200 transition-all cursor-pointer active:scale-90 ${
                isLaxmiPuja ? 'border border-amber-400/20 hover:border-amber-400/50' : ''
              }`}
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {darkMode ? <Sun size={17} className="text-amber-400" /> : <Moon size={17} />}
            </button>

            {/* Live Deployment & Sharing Modal */}
            {onOpenShareModal && (
              <button
                type="button"
                onClick={onOpenShareModal}
                className={`w-9 h-9 rounded-xl ios-glass-button flex items-center justify-center text-slate-700 dark:text-zinc-200 hover:text-amber-400 transition-all cursor-pointer active:scale-90 ${
                  isLaxmiPuja ? 'border border-amber-400/20 hover:border-amber-400/50' : ''
                }`}
                title="Deployment Status & Live Link"
              >
                <Share2 size={17} />
              </button>
            )}

            {/* User Avatar - Rounded-xl without circle part */}
            <button
              type="button"
              onClick={() => {
                if (onOpenAuthModal && !user) onOpenAuthModal();
                else setActiveTab('library');
              }}
              className={`w-8 h-8 rounded-xl ${
                isLaxmiPuja 
                  ? 'bg-gradient-to-tr from-amber-600 via-yellow-500 to-rose-600 ring-2 ring-amber-300/40 shadow-[0_0_12px_rgba(245,158,11,0.4)]' 
                  : 'bg-gradient-to-tr from-rose-600 via-red-600 to-amber-500 ring-2 ring-white/40 dark:ring-white/20 shadow-md'
              } text-white flex items-center justify-center text-xs font-black cursor-pointer active:scale-90 transition-transform shrink-0`}
              title={user ? `Signed in as ${displayName}` : 'Sign In'}
            >
              {initialLetter}
            </button>
          </div>
        </div>
      </header>
    </div>

      {/* ========================================================================= */}
      {/* 2. ULTRA-SLIM ICON-ONLY FLOATING FIXED CAPSULE BOTTOM NAVIGATION BAR      */}
      {/* ========================================================================= */}
      <div 
        onMouseEnter={() => setIsDockHovered(true)}
        onMouseLeave={() => setIsDockHovered(false)}
        className={`fixed bottom-3.5 sm:bottom-4 left-1/2 -translate-x-1/2 z-50 pointer-events-auto select-none rounded-[9999px] overflow-hidden ios-glass-dock transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] transform-gpu will-change-[transform,width,height,box-shadow] ${
          isLaxmiPuja 
            ? 'border-2 border-amber-400/60 dark:border-amber-400/50 shadow-[0_12px_36px_rgba(245,158,11,0.35)]' 
            : 'ring-2 ring-white/70 dark:ring-white/20 border border-white/80 dark:border-white/10 shadow-[0_12px_36px_rgba(0,0,0,0.22),inset_0_2px_4px_rgba(255,255,255,0.9)] dark:shadow-[0_16px_45px_rgba(0,0,0,0.9),inset_0_1.5px_2px_rgba(255,255,255,0.22)]'
        } w-[260px] xs:w-[285px] sm:w-[315px] max-w-[88vw] h-[44px] sm:h-[48px] p-1 backdrop-blur-3xl`}
      >
        {/* Sacred Festive Golden Light Trim Line on Dock Bar */}
        {isLaxmiPuja && (
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent opacity-90 animate-pulse pointer-events-none rounded-full" />
        )}

        <nav 
          role="tablist"
          aria-label="Bottom Navigation" 
          className="w-full h-full flex items-center justify-between gap-1 rounded-[9999px]"
        >
          {navTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;

            return (
              <button
                key={`bottom-nav-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveTab(tab.id);
                  setIsCompactDock(false);
                }}
                className={`flex-1 h-full rounded-[9999px] flex items-center justify-center relative cursor-pointer group transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-95 ${
                  isActive 
                    ? (isLaxmiPuja 
                        ? 'text-amber-500 dark:text-amber-400' 
                        : 'text-rose-600 dark:text-rose-400') 
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-black/5 dark:hover:bg-white/5'
                }`}
                title={tab.label}
              >
                {/* Active Rounded Tab Pill */}
                {isActive && (
                  <motion.div
                    layoutId="activeBottomTabPill"
                    transition={{ type: "spring", stiffness: 420, damping: 30 }}
                    className={`absolute inset-0.5 rounded-[9999px] ${
                      isLaxmiPuja 
                        ? 'bg-gradient-to-r from-amber-500/25 via-yellow-500/20 to-amber-600/25 border border-amber-400/50 shadow-[0_2px_10px_rgba(245,158,11,0.35)]' 
                        : 'bg-gradient-to-r from-rose-500/15 via-red-500/15 to-amber-500/15 dark:bg-rose-500/25 border border-rose-500/35 dark:border-rose-400/30 shadow-[0_2px_10px_rgba(244,63,94,0.22)]'
                    }`}
                  />
                )}

                {/* Icon Wrapper with Badge */}
                <div className="relative z-10 flex items-center justify-center">
                  {tab.isUserTab ? (
                    <div className={`rounded-full flex items-center justify-center font-black transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] w-6 h-6 text-[10px] ${
                      isActive 
                        ? (isLaxmiPuja 
                            ? 'ring-2 ring-yellow-400 bg-gradient-to-tr from-amber-600 to-yellow-500 text-white shadow-[0_0_8px_rgba(245,158,11,0.5)] scale-105' 
                            : 'ring-2 ring-rose-500 bg-rose-600 text-white shadow-xs scale-105') 
                        : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-black/10 dark:border-white/20'
                    }`}>
                      {initialLetter}
                    </div>
                  ) : Icon ? (
                    <Icon 
                      size={20} 
                      className={`transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isActive 
                          ? (isLaxmiPuja 
                              ? 'text-amber-500 dark:text-amber-400 stroke-[2.4px] scale-110 drop-shadow-[0_0_6px_rgba(245,158,11,0.5)]' 
                              : 'text-rose-600 dark:text-rose-400 stroke-[2.4px] scale-110') 
                          : 'stroke-[1.8px] group-hover:scale-110'
                      }`} 
                    />
                  ) : null}

                  {/* Notification / Count Badge */}
                  {tab.badge !== null && (
                    <span className={`absolute px-1 min-w-[14px] h-3.5 flex items-center justify-center rounded-[9999px] -top-1.5 -right-2.5 ${
                      tab.badge === 'LIVE'
                        ? 'bg-red-600 text-[6.5px] font-black tracking-wider uppercase border border-red-400/50 shadow-xs'
                        : isLaxmiPuja 
                          ? 'bg-gradient-to-r from-amber-600 to-red-600 border-amber-300/40 text-[8px]' 
                          : 'bg-rose-600 border-white dark:border-zinc-900 text-[8px]'
                    } text-white font-black leading-none shadow-xs border`}>
                      {tab.badge}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </nav>
      </div>
    </>
  );
};


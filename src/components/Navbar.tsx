import React, { useState, useEffect } from 'react';
import {
  Search,
  Settings,
  SquarePlay,
  Sun,
  Moon,
  Bell,
  Tv,
  Cast,
  Share2,
  Play,
  RotateCw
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
    <span
      className="text-xs font-semibold text-amber-700 dark:text-amber-300 whitespace-nowrap shrink-0"
      title="Durga Puja Sharodotsav"
    >
      · Durga Puja
    </span>
  );
};

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  darkMode,
  setDarkMode,
  user,
  onOpenAuthModal,
  onOpenNotifications,
  onOpenShareModal,
  onOpenJanmashtamiModal,
  userName,
  onToggleMiniPlayer,
  hasLastPlayedVideo = false,
  onOpenLaxmiPujaModal
}) => {
  const displayName =
    user?.displayName ||
    userName ||
    (user?.email ? user.email.split('@')[0] : 'My Account');
  const initialLetter = (displayName.trim()[0] || 'A').toUpperCase();
  const isLaxmiPuja = isLaxmiPujaActive();
  const [isCasting, setIsCasting] = useState<boolean>(false);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--bottom-dock-height', '54px');
    root.style.setProperty('--bottom-dock-offset', '64px');
  }, []);

  const handleCastClick = () => {
    setIsCasting(true);
    setTimeout(() => {
      setIsCasting(false);
    }, 2200);
  };

  // 4 ultra-slim floating minimal bottom destinations (Live TV first as default landing tab)
  const navTabs = [
    {
      id: 'tv' as TabType,
      label: 'Live TV',
      icon: Tv
    },
    {
      id: 'subscriptions' as TabType,
      label: 'Subscriptions',
      icon: SquarePlay
    },
    {
      id: 'search' as TabType,
      label: 'Search',
      icon: Search
    },
    {
      id: 'library' as TabType,
      label: 'Settings',
      icon: Settings
    }
  ];

  return (
    <>
      {/* ========================================================================= */}
      {/* 1. MATERIAL DESIGN 3 EXPRESSIVE TOP APP BAR                               */}
      {/* ========================================================================= */}
      <div className="fixed top-0 left-0 right-0 z-40 w-full select-none pt-2.5 px-3 sm:px-6 flex justify-center pointer-events-none">
        <header className="liquid-glass-surface pointer-events-auto w-full max-w-4xl h-13 px-4 rounded-full bg-white/85 dark:bg-[#181A20]/85 backdrop-blur-2xl border border-white/80 dark:border-white/[0.12] shadow-[0_8px_26px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.12)] flex items-center justify-between gap-2">
          {/* Left: Brand Lockup */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setActiveTab('tv')}
              className="flex items-center gap-2 cursor-pointer group min-w-0 m3-expressive-bounce text-left"
              title="Ai Music Stream — Live TV"
            >
              <AppLogo
                size={26}
                className="transition-transform group-hover:scale-105 shrink-0"
                glow={false}
              />
              <span className="font-display font-extrabold text-[14px] sm:text-[16px] tracking-tight text-[var(--m3-on-surface)] truncate">
                Ai Music Stream
              </span>
            </button>
          </div>

          {/* Right: Theme Toggle & Reload App */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-9 h-9 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] dark:hover:bg-white/[0.15] text-[var(--m3-on-surface)] flex items-center justify-center cursor-pointer m3-expressive-bounce transition-colors"
              title="Reload Application"
            >
              <RotateCw size={16} />
            </button>

            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="w-9 h-9 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] dark:hover:bg-white/[0.15] text-[var(--m3-on-surface)] flex items-center justify-center cursor-pointer m3-expressive-bounce transition-colors"
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {darkMode ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </header>
      </div>

      {/* ========================================================================= */}
      {/* 2. SLIM FLOATING LIQUID GLASS BOTTOM NAVIGATION BAR                       */}
      {/* ========================================================================= */}
      <div className="fixed bottom-2.5 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none select-none pb-[env(safe-area-inset-bottom,0px)]">
        <nav
          role="tablist"
          aria-label="Primary Navigation"
          className="liquid-glass-surface pointer-events-auto w-full max-w-[232px] sm:max-w-[248px] h-[44px] rounded-full bg-white/78 dark:bg-[#181A20]/78 backdrop-blur-2xl border border-white/80 dark:border-white/[0.12] shadow-[0_8px_26px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.12)] grid grid-cols-4 items-center px-1"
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
                aria-label={tab.label}
                onClick={() => setActiveTab(tab.id)}
                className="relative h-[36px] min-h-[36px] w-full rounded-full flex items-center justify-center cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                title={tab.label}
              >
                {/* Slim Liquid Glass sliding active highlight */}
                {isActive && (
                  <motion.span
                    layoutId="floatingMinimalNavHighlight"
                    transition={{ type: 'spring', stiffness: 480, damping: 35 }}
                    className="absolute inset-0 rounded-full bg-black/[0.06] dark:bg-white/[0.13] shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
                  />
                )}

                <span
                  className={`relative z-10 flex items-center justify-center transition-all duration-150 ${
                    isActive
                      ? 'scale-105'
                      : 'text-[#5F6368] dark:text-[#A1A5AE] opacity-75 group-hover:opacity-100'
                  }`}
                  style={isActive ? { color: 'var(--accent-primary)' } : undefined}
                >
                  <Icon
                    size={18}
                    strokeWidth={isActive ? 2.25 : 1.75}
                  />
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </>
  );
};

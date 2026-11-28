import React, { useState, useEffect } from 'react';
import {
  Search,
  User as UserIcon,
  SquarePlay,
  Sun,
  Moon,
  Bell,
  Tv,
  Cast,
  Share2,
  Play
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
      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[11px] font-bold shrink-0"
      title="Durga Puja Sharodotsav"
    >
      <span>Durga Puja</span>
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
    root.style.setProperty('--bottom-dock-height', '48px');
    root.style.setProperty('--bottom-dock-offset', '66px');
  }, []);

  const handleCastClick = () => {
    setIsCasting(true);
    setTimeout(() => {
      setIsCasting(false);
    }, 2200);
  };

  // 4 balanced bottom destinations (icon-only slim floating M3 Expressive dock)
  const navTabs = [
    {
      id: 'subscriptions' as TabType,
      label: 'Subscriptions',
      icon: SquarePlay,
      badge:
        subscriptionsCount > 0
          ? subscriptionsCount > 9
            ? '9+'
            : subscriptionsCount
          : null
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
      label: 'You & Settings',
      icon: UserIcon,
      isUserTab: true,
      badge:
        favoritesCount > 0
          ? favoritesCount > 9
            ? '9+'
            : favoritesCount
          : null
    }
  ];

  return (
    <>
      {/* ========================================================================= */}
      {/* 1. MATERIAL DESIGN 3 EXPRESSIVE TOP APP BAR                               */}
      {/* ========================================================================= */}
      <div className="sticky top-0 z-40 w-full m3-top-bar select-none">
        <header className="w-full h-14 px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          {/* Left: Expressive Brand Lockup */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('subscriptions')}
              className="flex items-center gap-2.5 cursor-pointer group shrink-0 m3-expressive-bounce text-left"
              title="Ai Music Stream"
            >
              <AppLogo
                size={30}
                className="transition-transform group-hover:scale-105 shrink-0"
                glow={false}
              />
              <span className="font-display font-extrabold text-[17px] sm:text-xl tracking-tight text-[var(--m3-on-surface)] whitespace-nowrap shrink-0">
                Ai Music Stream
              </span>
            </button>

            <div className="hidden sm:flex items-center gap-1.5 shrink-0">
              <LaxmiPujaHeaderBadge onClick={onOpenLaxmiPujaModal} />
              <DurgaPujaHeaderBadge />
              <JanmashtamiHeaderBadge onOpenModal={onOpenJanmashtamiModal} />
            </div>
          </div>

          {/* Right: Material 3 Tonal Action Cluster */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {onToggleMiniPlayer && hasLastPlayedVideo && (
              <button
                type="button"
                onClick={onToggleMiniPlayer}
                className="h-10 px-3.5 rounded-full m3-tonal-btn text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                title="Open Mini Player"
              >
                <Play size={13} className="fill-current shrink-0" />
                <span className="hidden sm:inline">Mini Player</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCastClick}
              className={`w-10 h-10 rounded-[14px] flex items-center justify-center cursor-pointer m3-expressive-bounce border transition-colors ${
                isCasting
                  ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border-[var(--accent-primary)]/40'
                  : 'bg-[var(--m3-surface-container-high)]/75 hover:bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] border-transparent'
              }`}
              title="Cast to TV"
            >
              <Cast size={17} />
            </button>

            {activeTab !== 'search' && (
              <button
                type="button"
                onClick={() => setActiveTab('search')}
                className="w-10 h-10 rounded-[14px] bg-[var(--m3-surface-container-high)]/75 hover:bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] flex items-center justify-center cursor-pointer m3-expressive-bounce"
                title="Search"
              >
                <Search size={17} />
              </button>
            )}

            {onOpenNotifications && (
              <button
                type="button"
                onClick={onOpenNotifications}
                className="w-10 h-10 rounded-[14px] bg-[var(--m3-surface-container-high)]/75 hover:bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] flex items-center justify-center cursor-pointer m3-expressive-bounce"
                title="Notifications"
              >
                <Bell size={17} />
              </button>
            )}

            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="w-10 h-10 rounded-[14px] bg-[var(--m3-surface-container-high)]/75 hover:bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] flex items-center justify-center cursor-pointer m3-expressive-bounce"
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {darkMode ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            {onOpenShareModal && (
              <button
                type="button"
                onClick={onOpenShareModal}
                className="hidden xs:flex w-10 h-10 rounded-[14px] bg-[var(--m3-surface-container-high)]/75 hover:bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] items-center justify-center cursor-pointer m3-expressive-bounce"
                title="Share App"
              >
                <Share2 size={17} />
              </button>
            )}

            {/* Expressive Squircle User Avatar */}
            <button
              type="button"
              onClick={() => {
                if (onOpenAuthModal && !user) onOpenAuthModal();
                else setActiveTab('library');
              }}
              className="w-10 h-10 rounded-[14px] text-white font-display font-extrabold text-sm flex items-center justify-center cursor-pointer m3-expressive-bounce shrink-0 shadow-sm"
              style={{
                background: isLaxmiPuja
                  ? 'linear-gradient(135deg, #d97706, #e11d48)'
                  : 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))'
              }}
              title={user ? `${displayName} — Open You & Settings` : 'Sign In'}
            >
              {initialLetter}
            </button>
          </div>
        </header>
      </div>

      {/* ========================================================================= */}
      {/* 2. MATERIAL DESIGN 3 EXPRESSIVE FLOATING SLIM ICON-ONLY NAVIGATION DOCK   */}
      {/* ========================================================================= */}
      <div className="fixed bottom-3.5 sm:bottom-4 left-1/2 -translate-x-1/2 z-50 pointer-events-auto select-none rounded-full m3-floating-dock w-[236px] xs:w-[254px] sm:w-[276px] max-w-[88vw] h-[48px] sm:h-[52px] p-1.5">
        <nav
          role="tablist"
          aria-label="Primary Navigation"
          className="w-full h-full flex items-center justify-between gap-1 rounded-full"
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
                className={`flex-1 h-full rounded-full flex items-center justify-center relative cursor-pointer group m3-expressive-bounce ${
                  isActive
                    ? 'text-[var(--m3-on-primary-container)]'
                    : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
                }`}
                title={tab.label}
              >
                {/* M3 Expressive Active Indicator Pill */}
                {isActive && (
                  <motion.div
                    layoutId="m3ActiveNavIndicator"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[var(--m3-primary-container)] border border-[var(--accent-primary)]/25"
                  />
                )}

                <div className="relative z-10 flex items-center justify-center">
                  {tab.isUserTab ? (
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-display font-extrabold text-[11px] transition-transform duration-150 ${
                        isActive
                          ? 'text-white scale-105'
                          : 'bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)]'
                      }`}
                      style={
                        isActive
                          ? { backgroundColor: 'var(--accent-primary)' }
                          : undefined
                      }
                    >
                      {initialLetter}
                    </div>
                  ) : Icon ? (
                    <Icon
                      size={20}
                      className={`transition-transform duration-150 ${
                        isActive
                          ? 'stroke-[2.3px] scale-105'
                          : 'stroke-[1.8px] group-hover:scale-105'
                      }`}
                    />
                  ) : null}

                  {tab.badge !== null && (
                    <span
                      className={`absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 flex items-center justify-center rounded-full text-white font-bold leading-none tabular-nums border border-[var(--m3-surface-container-high)] ${
                        tab.badge === 'LIVE'
                          ? 'bg-red-600 text-[7px] tracking-wider uppercase'
                          : 'text-[8.5px]'
                      }`}
                      style={
                        tab.badge !== 'LIVE'
                          ? { backgroundColor: 'var(--accent-primary)' }
                          : undefined
                      }
                    >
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
